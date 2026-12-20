import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createDocumentRequest,
  findOwnedDocumentRequest,
  findOwnedProjectId,
  findOwnedStakeholder,
  listDocumentRequestsForProject,
  recordAuditEvent,
  setDocumentRequestStatus,
  softDeleteDocumentRequest,
  updateDocumentRequest,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  DOCUMENT_CATEGORIES,
  assertDocumentRequestTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { notifyStakeholderUser } from "../notify";

export interface DocumentRequestRoutesOptions {
  env: ServerEnv;
}

/**
 * Document-request routes: the files an organisation asks a client to provide.
 *
 * The request tracks what is needed and its review; the client supplies the file
 * through the portal, and the bytes live in the existing document register. Reads
 * need `document_request:read`; raising and reviewing need
 * `document_request:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const requestIdSchema = z.object({ requestId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const createRequestSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  lifecycleId: z.string().trim().min(1).nullish(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(2000).nullish(),
  category: z.enum(DOCUMENT_CATEGORIES).nullish(),
  dueDate: optionalDate,
});

const updateRequestSchema = z.object({
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(2000).nullish(),
  category: z.enum(DOCUMENT_CATEGORIES).nullish(),
  dueDate: optionalDate,
});

const reviewRequestSchema = z.object({
  status: z.enum(["UNDER_REVIEW", "ACCEPTED", "REJECTED", "CANCELLED"]),
  reviewNote: z.string().trim().max(2000).nullish(),
});

export const registerDocumentRequestRoutes: FastifyPluginAsync<
  DocumentRequestRoutesOptions
> = async (app, options) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function requireRequest(organisationId: string, requestId: string) {
    const request = await findOwnedDocumentRequest(prisma, organisationId, requestId);
    if (!request) {
      throw notFound("Document request");
    }
    return request;
  }

  app.get("/projects/:projectId/document-requests", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document_request:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const requests = await listDocumentRequestsForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ requests });
  });

  app.post("/projects/:projectId/document-requests", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document_request:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createRequestSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);

    const documentRequest = await createDocumentRequest(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? null,
      status: "REQUESTED",
      dueDate: input.dueDate ?? null,
      requestedByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentRequestCreated,
      entityType: AUDIT_ENTITY_TYPES.documentRequest,
      entityId: documentRequest.id,
      metadata: { projectId, status: documentRequest.status },
    });

    await notifyStakeholderUser({
      organisationId: context.organisationId,
      stakeholderId: documentRequest.stakeholderId,
      projectId,
      lifecycleId: documentRequest.lifecycleId,
      type: "DOCUMENT_REQUESTED",
      title: `Document requested: ${documentRequest.title}`,
      body: documentRequest.description ?? null,
    });

    return reply.status(201).send({ request: documentRequest });
  });

  app.patch("/document-requests/:requestId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document_request:manage");
    const { requestId } = requestIdSchema.parse(request.params);
    const input = updateRequestSchema.parse(request.body);

    await requireRequest(context.organisationId, requestId);

    const documentRequest = await updateDocumentRequest(prisma, context.organisationId, requestId, {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.category === undefined ? {} : { category: input.category }),
      ...(input.dueDate === undefined ? {} : { dueDate: input.dueDate }),
    });
    if (!documentRequest) {
      throw notFound("Document request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentRequestUpdated,
      entityType: AUDIT_ENTITY_TYPES.documentRequest,
      entityId: documentRequest.id,
      metadata: { projectId: documentRequest.projectId, changed: Object.keys(input) },
    });

    return reply.send({ request: documentRequest });
  });

  app.post("/document-requests/:requestId/review", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document_request:manage");
    const { requestId } = requestIdSchema.parse(request.params);
    const input = reviewRequestSchema.parse(request.body);

    const existing = await requireRequest(context.organisationId, requestId);
    assertDocumentRequestTransition(existing.status, input.status);

    const documentRequest = await setDocumentRequestStatus(prisma, requestId, {
      status: input.status,
      ...(input.reviewNote === undefined ? {} : { reviewNote: input.reviewNote }),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentRequestReviewed,
      entityType: AUDIT_ENTITY_TYPES.documentRequest,
      entityId: documentRequest.id,
      metadata: { projectId: documentRequest.projectId, status: documentRequest.status },
    });

    return reply.send({ request: documentRequest });
  });

  app.delete("/document-requests/:requestId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "document_request:manage");
    const { requestId } = requestIdSchema.parse(request.params);

    await requireRequest(context.organisationId, requestId);

    const removed = await softDeleteDocumentRequest(
      prisma,
      context.organisationId,
      requestId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Document request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.documentRequestUpdated,
      entityType: AUDIT_ENTITY_TYPES.documentRequest,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
