import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  addManagementTransferItem,
  cancelManagementTransfer,
  completeManagementTransfer,
  createManagementTransfer,
  findOwnedManagementTransfer,
  findOwnedProjectId,
  listManagementTransfersForProject,
  recordAuditEvent,
  softDeleteManagementTransfer,
  startManagementTransfer,
  updateManagementTransfer,
  updateManagementTransferItem,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  DomainRuleError,
  MANAGEMENT_TRANSFER_ITEM_STATUSES,
  MANAGEMENT_TRANSFER_STATUSES,
  MANAGEMENT_TRANSFER_TYPES,
  assertManagementTransferCompletable,
  assertManagementTransferDetails,
  assertManagementTransferTransition,
  normaliseOptionalText,
  summariseManagementTransfer,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ManagementTransferRoutesOptions {
  env: ServerEnv;
}

/**
 * Management-transfer routes: the handover of responsibility for an estate's
 * shared assets from one party to the next.
 *
 * A transfer names both parties, an effective date, and a checklist of the
 * steps that must be in place before responsibility moves. A transfer cannot
 * complete while a checklist step is outstanding, and a completed transfer is
 * retained so the chain of responsibility is never lost. It is scoped through
 * its owning project, so another tenant's transfer can never be reached even if
 * its opaque id is known. Reads need `estate:read`; every write needs
 * `estate:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const transferIdSchema = z.object({ transferId: z.string().min(1) });
const transferItemIdSchema = z.object({
  transferId: z.string().min(1),
  itemId: z.string().min(1),
});

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const transferFields = {
  type: z.enum(MANAGEMENT_TRANSFER_TYPES),
  fromPartyName: z.string().trim().min(1).max(200),
  toPartyName: z.string().trim().min(1).max(200),
  effectiveDate: optionalDate,
  notes: optionalText(4000),
};

const createManagementTransferSchema = z.object({
  ...transferFields,
  type: transferFields.type.default("DEVELOPER_TO_ASSOCIATION"),
  items: z.array(z.string().trim().min(1).max(200)).max(50).optional(),
});
const updateManagementTransferSchema = z.object(transferFields).partial();

const completeManagementTransferSchema = z.object({ effectiveDate: optionalDate });
const cancelManagementTransferSchema = z.object({ cancellationReason: optionalText(2000) });
const addTransferItemSchema = z.object({
  label: z.string().trim().min(1).max(200),
  sequence: z.number().int().min(1).optional(),
});
const updateTransferItemSchema = z.object({
  label: z.string().trim().min(1).max(200).optional(),
  status: z.enum(MANAGEMENT_TRANSFER_ITEM_STATUSES).optional(),
  notes: optionalText(2000),
});

const listQuerySchema = z.object({ status: z.enum(MANAGEMENT_TRANSFER_STATUSES).optional() });

export const registerManagementTransferRoutes: FastifyPluginAsync<
  ManagementTransferRoutesOptions
> = async (app, options) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function requireTransfer(organisationId: string, transferId: string) {
    const transfer = await findOwnedManagementTransfer(prisma, organisationId, transferId);
    if (!transfer) {
      throw notFound("Management transfer");
    }
    return transfer;
  }

  app.get("/projects/:projectId/management-transfers", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const { status } = listQuerySchema.parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const transfers = await listManagementTransfersForProject(
      prisma,
      context.organisationId,
      projectId,
      { ...(status ? { status } : {}) },
    );

    const managementTransfers = transfers.map((transfer) => ({
      ...transfer,
      checklist: summariseManagementTransfer(
        transfer.items.map((item) => ({ status: item.status })),
      ),
    }));

    return reply.send({ managementTransfers });
  });

  app.post("/projects/:projectId/management-transfers", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createManagementTransferSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertManagementTransferDetails({
      fromPartyName: input.fromPartyName,
      toPartyName: input.toPartyName,
    });

    const managementTransfer = await createManagementTransfer(prisma, {
      organisationId: context.organisationId,
      projectId,
      type: input.type,
      fromPartyName: input.fromPartyName,
      toPartyName: input.toPartyName,
      effectiveDate: input.effectiveDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
      ...(input.items ? { items: input.items } : {}),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferCreated,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: managementTransfer.id,
      metadata: {
        projectId,
        type: managementTransfer.type,
        fromPartyName: managementTransfer.fromPartyName,
        toPartyName: managementTransfer.toPartyName,
      },
    });

    return reply.status(201).send({ managementTransfer });
  });

  app.patch("/management-transfers/:transferId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);
    const input = updateManagementTransferSchema.parse(request.body);

    const existing = await requireTransfer(context.organisationId, transferId);

    if (input.fromPartyName !== undefined || input.toPartyName !== undefined) {
      assertManagementTransferDetails({
        fromPartyName: input.fromPartyName ?? existing.fromPartyName,
        toPartyName: input.toPartyName ?? existing.toPartyName,
      });
    }

    const managementTransfer = await updateManagementTransfer(
      prisma,
      context.organisationId,
      transferId,
      {
        ...(input.type === undefined ? {} : { type: input.type }),
        ...(input.fromPartyName === undefined ? {} : { fromPartyName: input.fromPartyName }),
        ...(input.toPartyName === undefined ? {} : { toPartyName: input.toPartyName }),
        ...(input.effectiveDate === undefined ? {} : { effectiveDate: input.effectiveDate }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
      },
    );
    if (!managementTransfer) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferUpdated,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: managementTransfer.id,
      metadata: { projectId: managementTransfer.projectId, changed: Object.keys(input) },
    });

    return reply.send({ managementTransfer });
  });

  app.post("/management-transfers/:transferId/start", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);

    const existing = await requireTransfer(context.organisationId, transferId);
    assertManagementTransferTransition(existing.status, "IN_PROGRESS");

    const managementTransfer = await startManagementTransfer(
      prisma,
      context.organisationId,
      transferId,
    );
    if (!managementTransfer) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferUpdated,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: managementTransfer.id,
      metadata: { projectId: managementTransfer.projectId, status: managementTransfer.status },
    });

    return reply.send({ managementTransfer });
  });

  app.post("/management-transfers/:transferId/items", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);
    const input = addTransferItemSchema.parse(request.body);

    await requireTransfer(context.organisationId, transferId);

    const item = await addManagementTransferItem(prisma, context.organisationId, transferId, {
      label: input.label,
      ...(input.sequence === undefined ? {} : { sequence: input.sequence }),
    });
    if (!item) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferItemUpdated,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: transferId,
      metadata: { itemId: item.id, label: item.label, added: true },
    });

    return reply.status(201).send({ item });
  });

  app.patch("/management-transfers/:transferId/items/:itemId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId, itemId } = transferItemIdSchema.parse(request.params);
    const input = updateTransferItemSchema.parse(request.body);

    await requireTransfer(context.organisationId, transferId);

    const item = await updateManagementTransferItem(
      prisma,
      context.organisationId,
      transferId,
      itemId,
      {
        ...(input.label === undefined ? {} : { label: input.label }),
        ...(input.status === undefined ? {} : { status: input.status }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
        at: new Date(),
      },
    );
    if (!item) {
      throw notFound("Checklist step");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferItemUpdated,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: transferId,
      metadata: { itemId: item.id, status: item.status },
    });

    return reply.send({ item });
  });

  app.post("/management-transfers/:transferId/complete", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);
    const input = completeManagementTransferSchema.parse(request.body ?? {});

    const existing = await requireTransfer(context.organisationId, transferId);
    assertManagementTransferTransition(existing.status, "COMPLETED");

    const effectiveDate = input.effectiveDate ?? existing.effectiveDate;
    if (!effectiveDate) {
      throw new DomainRuleError("A management transfer needs an effective date to complete.");
    }
    assertManagementTransferCompletable(existing.items, effectiveDate);

    const managementTransfer = await completeManagementTransfer(
      prisma,
      context.organisationId,
      transferId,
      { effectiveDate, at: new Date() },
    );
    if (!managementTransfer) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferCompleted,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: managementTransfer.id,
      metadata: {
        projectId: managementTransfer.projectId,
        toPartyName: managementTransfer.toPartyName,
        effectiveDate: managementTransfer.effectiveDate?.toISOString() ?? null,
      },
    });

    return reply.send({ managementTransfer });
  });

  app.post("/management-transfers/:transferId/cancel", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);
    const input = cancelManagementTransferSchema.parse(request.body ?? {});

    const existing = await requireTransfer(context.organisationId, transferId);
    assertManagementTransferTransition(existing.status, "CANCELLED");

    const managementTransfer = await cancelManagementTransfer(
      prisma,
      context.organisationId,
      transferId,
      { cancellationReason: input.cancellationReason ?? null, at: new Date() },
    );
    if (!managementTransfer) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferCancelled,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: managementTransfer.id,
      metadata: { projectId: managementTransfer.projectId },
    });

    return reply.send({ managementTransfer });
  });

  app.delete("/management-transfers/:transferId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { transferId } = transferIdSchema.parse(request.params);

    await requireTransfer(context.organisationId, transferId);

    const removed = await softDeleteManagementTransfer(
      prisma,
      context.organisationId,
      transferId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Management transfer");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.managementTransferDeleted,
      entityType: AUDIT_ENTITY_TYPES.managementTransfer,
      entityId: removed.id,
      metadata: {
        projectId: removed.projectId,
        fromPartyName: removed.fromPartyName,
        toPartyName: removed.toPartyName,
      },
    });

    return reply.status(204).send();
  });
};
