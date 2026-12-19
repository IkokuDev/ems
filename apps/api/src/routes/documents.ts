import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createApproval,
  createDocument,
  createDocumentVersion,
  findOwnedDocument,
  findOwnedDocumentVersion,
  findOwnedPhase,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedTaskProject,
  findOwnedUnitProject,
  listDocumentsForOrganisation,
  listDocumentsForProject,
  recordAuditEvent,
  setDocumentApprovalStatus,
  setDocumentShared,
  softDeleteDocument,
  updateDocument,
} from "@ems/db";
import {
  APPROVAL_DECISIONS,
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  assertDocumentApprovable,
  assertDocumentEditable,
  assertDocumentShareable,
  nextVersionNumber,
  summariseDocumentRegister,
} from "@ems/domain";
import type { DocumentApprovalStatus, DocumentStatus } from "@ems/domain";
import {
  StorageValidationError,
  buildObjectKey,
  createPresignedDownload,
  createPresignedUpload,
} from "@ems/storage";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { createStorageHandle, requireStorage } from "../storage";

export interface DocumentRoutesOptions {
  env: ServerEnv;
}

/**
 * Document routes: the project document register, its versions, and the
 * approval and sharing decisions taken against them.
 *
 * A document carries its own `organisationId`, so every read and write is
 * scoped to the caller's organisation and another tenant's document is
 * indistinguishable from "not found". Reads need `document:read`; registering,
 * editing, and uploading a version need `document:upload`; recording a decision,
 * sharing, and removing need `document:manage`.
 *
 * Files live in a private bucket. The browser only ever receives a short-lived
 * presigned URL: uploads are a bounded PUT, downloads a bounded GET. The stored
 * object key never leaves the server. Until the bucket is provisioned, the
 * register still works and only the two URL-issuing routes report storage as
 * unavailable.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const documentIdSchema = z.object({ documentId: z.string().min(1) });
const documentVersionIdSchema = z.object({
  documentId: z.string().min(1),
  versionId: z.string().min(1),
});

const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const documentFields = {
  projectPhaseId: optionalId,
  unitId: optionalId,
  taskId: optionalId,
  stakeholderId: optionalId,
  title: z.string().trim().min(2).max(200),
  category: z.enum(DOCUMENT_CATEGORIES),
  description: z.string().trim().max(2000).nullish(),
  expiresOn: optionalDate,
};

const createDocumentSchema = z.object(documentFields);
const updateDocumentSchema = z
  .object({ ...documentFields, status: z.enum(DOCUMENT_STATUSES) })
  .partial();
const listDocumentsQuerySchema = z.object({
  projectId: z.string().min(1).optional(),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
});
const createVersionSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  contentType: z.string().trim().min(3).max(200),
  sizeBytes: z.coerce.number().int().positive(),
  notes: z.string().trim().max(1000).nullish(),
});
const decisionSchema = z.object({
  decision: z.enum(APPROVAL_DECISIONS),
  note: z.string().trim().max(1000).nullish(),
  documentVersionId: z.string().trim().min(1).nullish(),
});
const shareSchema = z.object({ shared: z.boolean() });

export const registerDocumentRoutes: FastifyPluginAsync<DocumentRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;
  const storage = createStorageHandle(env);

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /**
   * Every optional link must name a record on the same project, so a document
   * cannot be attached to another project's phase, unit, task, or stakeholder.
   */
  async function assertLinks(
    organisationId: string,
    projectId: string,
    links: {
      projectPhaseId?: string | null;
      unitId?: string | null;
      taskId?: string | null;
      stakeholderId?: string | null;
    },
  ): Promise<void> {
    if (links.projectPhaseId) {
      const phase = await findOwnedPhase(prisma, organisationId, links.projectPhaseId);
      if (!phase || phase.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "That phase is not on this project.");
      }
    }

    if (links.unitId) {
      const unit = await findOwnedUnitProject(prisma, organisationId, links.unitId);
      if (!unit || unit.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
      }
    }

    if (links.taskId) {
      const task = await findOwnedTaskProject(prisma, organisationId, links.taskId);
      if (!task || task.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "That task is not on this project.");
      }
    }

    if (links.stakeholderId) {
      const stakeholder = await findOwnedStakeholder(prisma, organisationId, links.stakeholderId);
      if (!stakeholder || stakeholder.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
      }
    }
  }

  /** Load a document the caller may reach, or 404. */
  async function requireDocument(organisationId: string, documentId: string) {
    const document = await findOwnedDocument(prisma, organisationId, documentId);
    if (!document) {
      throw notFound("Document");
    }
    return document;
  }

  /** Roll the register up into the counts and flags the screen shows. */
  function summarise(
    documents: readonly {
      status: DocumentStatus;
      approvalStatus: DocumentApprovalStatus;
      sharedWithClient: boolean;
      expiresOn: Date | null;
    }[],
  ) {
    return summariseDocumentRegister(
      documents.map((document) => ({
        status: document.status,
        approvalStatus: document.approvalStatus,
        sharedWithClient: document.sharedWithClient,
        expiresOn: document.expiresOn ? document.expiresOn.toISOString().slice(0, 10) : null,
      })),
      new Date(),
    );
  }

  app.get("/documents", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:read");
    const query = listDocumentsQuerySchema.parse(request.query);

    const documents = await listDocumentsForOrganisation(prisma, context.organisationId, query);

    return reply.send({ documents, summary: summarise(documents) });
  });

  app.get("/projects/:projectId/documents", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const documents = await listDocumentsForProject(prisma, context.organisationId, projectId);

    return reply.send({ documents, summary: summarise(documents) });
  });

  app.post("/projects/:projectId/documents", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:upload");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createDocumentSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertLinks(context.organisationId, projectId, input);

    const document = await createDocument(prisma, {
      organisationId: context.organisationId,
      projectId,
      projectPhaseId: input.projectPhaseId ?? null,
      unitId: input.unitId ?? null,
      taskId: input.taskId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      title: input.title,
      category: input.category,
      description: input.description ?? null,
      expiresOn: input.expiresOn ?? null,
      uploadedByUserId: context.userId,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentCreated,
      entityType: AUDIT_ENTITY_TYPES.document,
      entityId: document.id,
      metadata: { projectId, title: document.title, category: document.category },
    });

    return reply.status(201).send({ document });
  });

  app.patch("/documents/:documentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:upload");
    const { documentId } = documentIdSchema.parse(request.params);
    const input = updateDocumentSchema.parse(request.body);

    const existing = await requireDocument(context.organisationId, documentId);
    assertDocumentEditable(existing.status);
    await assertLinks(context.organisationId, existing.projectId, input);

    const document = await updateDocument(prisma, context.organisationId, documentId, {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.category === undefined ? {} : { category: input.category }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.expiresOn === undefined ? {} : { expiresOn: input.expiresOn }),
      ...(input.projectPhaseId === undefined ? {} : { projectPhaseId: input.projectPhaseId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.taskId === undefined ? {} : { taskId: input.taskId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
    });
    if (!document) {
      throw notFound("Document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentUpdated,
      entityType: AUDIT_ENTITY_TYPES.document,
      entityId: document.id,
      metadata: { projectId: document.projectId, changed: Object.keys(input) },
    });

    return reply.send({ document });
  });

  app.post("/documents/:documentId/versions", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:upload");
    const { documentId } = documentIdSchema.parse(request.params);
    const input = createVersionSchema.parse(request.body);

    const handle = requireStorage(storage);
    const existing = await requireDocument(context.organisationId, documentId);
    assertDocumentEditable(existing.status);

    const version = nextVersionNumber(existing.versions.map((item) => item.version));
    const objectKey = buildObjectKey({
      organisationId: context.organisationId,
      scope: "documents",
      filename: input.filename,
      id: `${documentId}-v${version}`,
    });

    let upload;
    try {
      upload = await createPresignedUpload(handle.client, handle.bucket, {
        key: objectKey,
        contentType: input.contentType,
        contentLength: input.sizeBytes,
      });
    } catch (error) {
      if (error instanceof StorageValidationError) {
        throw new ApiError(400, "invalid_upload", error.message);
      }
      throw error;
    }

    const record = await createDocumentVersion(prisma, documentId, version, {
      objectKey,
      filename: input.filename,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      notes: input.notes ?? null,
      uploadedByUserId: context.userId,
    });

    // A document with its first file is active; a later version leaves the status alone.
    if (existing.status === "DRAFT") {
      await updateDocument(prisma, context.organisationId, documentId, { status: "ACTIVE" });
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentVersionAdded,
      entityType: AUDIT_ENTITY_TYPES.documentVersion,
      entityId: record.id,
      metadata: { projectId: existing.projectId, documentId, version },
    });

    return reply.status(201).send({
      version: record,
      upload: {
        url: upload.url,
        expiresIn: upload.expiresIn,
        method: "PUT",
        contentType: input.contentType,
      },
    });
  });

  app.get("/documents/:documentId/versions/:versionId/download", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:read");
    const { documentId, versionId } = documentVersionIdSchema.parse(request.params);

    const handle = requireStorage(storage);
    const version = await findOwnedDocumentVersion(
      prisma,
      context.organisationId,
      documentId,
      versionId,
    );
    if (!version) {
      throw notFound("Document version");
    }

    const url = await createPresignedDownload(handle.client, handle.bucket, version.objectKey);

    return reply.send({
      url,
      expiresIn: 300,
      filename: version.filename,
      contentType: version.contentType,
    });
  });

  app.post("/documents/:documentId/decision", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:manage");
    const { documentId } = documentIdSchema.parse(request.params);
    const input = decisionSchema.parse(request.body);

    const existing = await requireDocument(context.organisationId, documentId);
    assertDocumentApprovable({
      versionCount: existing.versions.length,
      approvalStatus: existing.approvalStatus,
    });

    // A decision is about a version; default to the newest one that has a file.
    const targetVersionId = input.documentVersionId ?? existing.versions[0]?.id ?? null;

    const approval = await createApproval(prisma, {
      documentId,
      documentVersionId: targetVersionId,
      decision: input.decision,
      note: input.note ?? null,
      decidedByUserId: context.userId,
    });

    await setDocumentApprovalStatus(
      prisma,
      context.organisationId,
      documentId,
      input.decision === "APPROVED" ? "APPROVED" : "REJECTED",
    );

    const document = await requireDocument(context.organisationId, documentId);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action:
        input.decision === "APPROVED"
          ? AUDIT_ACTIONS.documentApproved
          : AUDIT_ACTIONS.documentRejected,
      entityType: AUDIT_ENTITY_TYPES.approval,
      entityId: approval.id,
      metadata: { projectId: document.projectId, documentId, decision: input.decision },
    });

    return reply.send({ document });
  });

  app.post("/documents/:documentId/share", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:manage");
    const { documentId } = documentIdSchema.parse(request.params);
    const { shared } = shareSchema.parse(request.body);

    const existing = await requireDocument(context.organisationId, documentId);

    // A document is issued to the client only once approved; withdrawing is always allowed.
    if (shared) {
      assertDocumentShareable({
        status: existing.status,
        approvalStatus: existing.approvalStatus,
      });
    }

    const document = await setDocumentShared(
      prisma,
      context.organisationId,
      documentId,
      shared,
      new Date(),
    );
    if (!document) {
      throw notFound("Document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: shared ? AUDIT_ACTIONS.documentShared : AUDIT_ACTIONS.documentUnshared,
      entityType: AUDIT_ENTITY_TYPES.document,
      entityId: document.id,
      metadata: { projectId: document.projectId, title: document.title },
    });

    return reply.send({ document });
  });

  app.delete("/documents/:documentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document:manage");
    const { documentId } = documentIdSchema.parse(request.params);

    await requireDocument(context.organisationId, documentId);

    const removed = await softDeleteDocument(
      prisma,
      context.organisationId,
      documentId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentDeleted,
      entityType: AUDIT_ENTITY_TYPES.document,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
