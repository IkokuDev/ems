import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeTransactionDocumentStatus,
  createTransactionDocument,
  findOwnedAllocation,
  findOwnedDocumentId,
  findOwnedProjectId,
  findOwnedReservation,
  findOwnedStakeholder,
  findOwnedTransactionDocument,
  listTransactionDocumentsForOrganisation,
  listTransactionDocumentsForProject,
  recordAuditEvent,
  softDeleteTransactionDocument,
  updateTransactionDocument,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  TRANSACTION_DOCUMENT_GROUPS,
  TRANSACTION_DOCUMENT_STATUSES,
  TRANSACTION_DOCUMENT_TYPES,
  assertTransactionDocumentStatusTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface TransactionDocumentRoutesOptions {
  env: ServerEnv;
}

/**
 * Transaction-document routes: the checklist of documents that make up a sale.
 *
 * This is a status record over the existing document register, not a second
 * document store: where bytes exist they live in `Document` and `documentId`
 * points at the row. A row carries `organisationId` directly and may hang off a
 * reservation, an allocation, or neither. Reads need
 * `transaction_document:read`; creating, editing, moving, and removing need
 * `transaction_document:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const transactionDocumentIdSchema = z.object({ transactionDocumentId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const transactionDocumentFields = {
  stakeholderId: z.string().trim().min(1).nullish(),
  lifecycleId: z.string().trim().min(1).nullish(),
  reservationId: z.string().trim().min(1).nullish(),
  allocationId: z.string().trim().min(1).nullish(),
  documentId: z.string().trim().min(1).nullish(),
  type: z.enum(TRANSACTION_DOCUMENT_TYPES).optional(),
  group: z.enum(TRANSACTION_DOCUMENT_GROUPS).optional(),
  clientVisible: z.boolean().optional(),
  dueDate: optionalDate,
  notes: z.string().trim().max(4000).nullish(),
} as const;

const createTransactionDocumentSchema = z.object({
  ...transactionDocumentFields,
  title: z.string().trim().min(2).max(300),
});

const updateTransactionDocumentSchema = z.object({
  ...transactionDocumentFields,
  title: z.string().trim().min(2).max(300).optional(),
});

const changeStatusSchema = z.object({
  status: z.enum(TRANSACTION_DOCUMENT_STATUSES),
  // Carries the rejection or waiver reason for the statuses that need one.
  reason: z.string().trim().max(2000).nullish(),
});

export const registerTransactionDocumentRoutes: FastifyPluginAsync<
  TransactionDocumentRoutesOptions
> = async (app, options) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertStakeholder(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function assertReservation(
    organisationId: string,
    projectId: string,
    reservationId: string,
  ): Promise<void> {
    const reservation = await findOwnedReservation(prisma, organisationId, reservationId);
    if (!reservation || reservation.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That reservation is not on this project.");
    }
  }

  async function assertAllocation(
    organisationId: string,
    projectId: string,
    allocationId: string,
  ): Promise<void> {
    const allocation = await findOwnedAllocation(prisma, organisationId, allocationId);
    if (!allocation || allocation.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That allocation is not on this project.");
    }
  }

  async function assertDocument(organisationId: string, documentId: string): Promise<void> {
    if (!(await findOwnedDocumentId(prisma, organisationId, documentId))) {
      throw new ApiError(422, "invalid_reference", "That document is not in this organisation.");
    }
  }

  async function requireTransactionDocument(organisationId: string, transactionDocumentId: string) {
    const transactionDocument = await findOwnedTransactionDocument(
      prisma,
      organisationId,
      transactionDocumentId,
    );
    if (!transactionDocument) {
      throw notFound("Transaction document");
    }
    return transactionDocument;
  }

  app.get("/transaction-documents", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:read",
    );
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        status: z.enum(TRANSACTION_DOCUMENT_STATUSES).optional(),
        type: z.enum(TRANSACTION_DOCUMENT_TYPES).optional(),
        group: z.enum(TRANSACTION_DOCUMENT_GROUPS).optional(),
        stakeholderId: z.string().trim().min(1).optional(),
        reservationId: z.string().trim().min(1).optional(),
        allocationId: z.string().trim().min(1).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const documents = await listTransactionDocumentsForOrganisation(
      prisma,
      context.organisationId,
      {
        ...(query.projectId ? { projectId: query.projectId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.group ? { group: query.group } : {}),
        ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
        ...(query.reservationId ? { reservationId: query.reservationId } : {}),
        ...(query.allocationId ? { allocationId: query.allocationId } : {}),
      },
    );

    return reply.send({ documents });
  });

  app.get("/projects/:projectId/transaction-documents", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:read",
    );
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const documents = await listTransactionDocumentsForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ documents });
  });

  app.post("/projects/:projectId/transaction-documents", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:manage",
    );
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createTransactionDocumentSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    }
    if (input.reservationId) {
      await assertReservation(context.organisationId, projectId, input.reservationId);
    }
    if (input.allocationId) {
      await assertAllocation(context.organisationId, projectId, input.allocationId);
    }
    if (input.documentId) {
      await assertDocument(context.organisationId, input.documentId);
    }

    const transactionDocument = await createTransactionDocument(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      reservationId: input.reservationId ?? null,
      allocationId: input.allocationId ?? null,
      documentId: input.documentId ?? null,
      ...(input.type ? { type: input.type } : {}),
      ...(input.group ? { group: input.group } : {}),
      title: input.title,
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      dueDate: input.dueDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.transactionDocumentCreated,
      entityType: AUDIT_ENTITY_TYPES.transactionDocument,
      entityId: transactionDocument.id,
      metadata: {
        projectId,
        type: transactionDocument.type,
        status: transactionDocument.status,
      },
    });

    return reply.status(201).send({ transactionDocument });
  });

  app.get("/transaction-documents/:transactionDocumentId", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:read",
    );
    const { transactionDocumentId } = transactionDocumentIdSchema.parse(request.params);

    const transactionDocument = await requireTransactionDocument(
      context.organisationId,
      transactionDocumentId,
    );

    return reply.send({ transactionDocument });
  });

  app.patch("/transaction-documents/:transactionDocumentId", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:manage",
    );
    const { transactionDocumentId } = transactionDocumentIdSchema.parse(request.params);
    const input = updateTransactionDocumentSchema.parse(request.body);

    const existing = await requireTransactionDocument(
      context.organisationId,
      transactionDocumentId,
    );
    const projectId = existing.projectId;

    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    }
    if (input.reservationId) {
      await assertReservation(context.organisationId, projectId, input.reservationId);
    }
    if (input.allocationId) {
      await assertAllocation(context.organisationId, projectId, input.allocationId);
    }
    if (input.documentId) {
      await assertDocument(context.organisationId, input.documentId);
    }

    const transactionDocument = await updateTransactionDocument(
      prisma,
      context.organisationId,
      transactionDocumentId,
      {
        ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
        ...(input.lifecycleId === undefined ? {} : { lifecycleId: input.lifecycleId }),
        ...(input.reservationId === undefined ? {} : { reservationId: input.reservationId }),
        ...(input.allocationId === undefined ? {} : { allocationId: input.allocationId }),
        ...(input.documentId === undefined ? {} : { documentId: input.documentId }),
        ...(input.type === undefined ? {} : { type: input.type }),
        ...(input.group === undefined ? {} : { group: input.group }),
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.clientVisible === undefined ? {} : { clientVisible: input.clientVisible }),
        ...(input.dueDate === undefined ? {} : { dueDate: input.dueDate }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
      },
    );
    if (!transactionDocument) {
      throw notFound("Transaction document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.transactionDocumentUpdated,
      entityType: AUDIT_ENTITY_TYPES.transactionDocument,
      entityId: transactionDocument.id,
      metadata: { projectId, changed: Object.keys(input) },
    });

    return reply.send({ transactionDocument });
  });

  app.post("/transaction-documents/:transactionDocumentId/status", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:manage",
    );
    const { transactionDocumentId } = transactionDocumentIdSchema.parse(request.params);
    const input = changeStatusSchema.parse(request.body);

    const existing = await requireTransactionDocument(
      context.organisationId,
      transactionDocumentId,
    );
    assertTransactionDocumentStatusTransition(existing.status, input.status);

    const transactionDocument = await changeTransactionDocumentStatus(
      prisma,
      context.organisationId,
      transactionDocumentId,
      {
        status: input.status,
        actorUserId: context.userId,
        at: new Date(),
        ...(input.reason === undefined ? {} : { reason: input.reason }),
      },
    );
    if (!transactionDocument) {
      throw notFound("Transaction document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.transactionDocumentStatusChanged,
      entityType: AUDIT_ENTITY_TYPES.transactionDocument,
      entityId: transactionDocument.id,
      metadata: {
        projectId: transactionDocument.projectId,
        from: existing.status,
        to: transactionDocument.status,
      },
    });

    return reply.send({ transactionDocument });
  });

  app.delete("/transaction-documents/:transactionDocumentId", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "transaction_document:manage",
    );
    const { transactionDocumentId } = transactionDocumentIdSchema.parse(request.params);

    await requireTransactionDocument(context.organisationId, transactionDocumentId);

    const removed = await softDeleteTransactionDocument(
      prisma,
      context.organisationId,
      transactionDocumentId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Transaction document");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.transactionDocumentDeleted,
      entityType: AUDIT_ENTITY_TYPES.transactionDocument,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
