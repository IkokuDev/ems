import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createHandoverItem,
  findOwnedHandoverItem,
  findOwnedProjectId,
  findOwnedStakeholder,
  listHandoverItemsForProject,
  recordAuditEvent,
  softDeleteHandoverItem,
  updateHandoverItem,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  HANDOVER_STATUSES,
  assertHandoverLabel,
  summariseHandover,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface HandoverRoutesOptions {
  env: ServerEnv;
}

/**
 * Handover routes: the ordered checklist a project takes its client through.
 *
 * A handover item is scoped through its owning project, so another tenant's
 * item can never be reached even if its opaque id is known. Reads need
 * `client:read`; every write needs `client:manage`. The read endpoint returns
 * the checklist together with its roll-up, so the portal and the interface
 * never disagree on how far a handover has progressed.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const handoverItemIdSchema = z.object({ handoverItemId: z.string().min(1) });

const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const handoverItemFields = {
  stakeholderId: optionalId,
  label: z.string().trim().min(1).max(200),
  owner: z.string().trim().max(160).nullish(),
  status: z.enum(HANDOVER_STATUSES),
  sequence: z.coerce.number().int().min(0).max(100000),
  completedAt: optionalDate,
};

const createHandoverItemSchema = z.object({
  ...handoverItemFields,
  sequence: handoverItemFields.sequence.default(1),
});
const updateHandoverItemSchema = z.object(handoverItemFields).partial();

export const registerHandoverRoutes: FastifyPluginAsync<HandoverRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** A step may only be tied to a stakeholder on the same project. */
  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string | null | undefined,
  ): Promise<void> {
    if (stakeholderId === null || stakeholderId === undefined) {
      return;
    }

    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  /** Load a handover item the caller may reach, or 404. */
  async function requireHandoverItem(organisationId: string, handoverItemId: string) {
    const item = await findOwnedHandoverItem(prisma, organisationId, handoverItemId);
    if (!item) {
      throw notFound("Handover item");
    }
    return item;
  }

  app.get("/projects/:projectId/handover", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const items = await listHandoverItemsForProject(prisma, context.organisationId, projectId);
    const summary = summariseHandover(items.map((item) => ({ status: item.status })));

    return reply.send({ items, summary });
  });

  app.post("/projects/:projectId/handover", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createHandoverItemSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertHandoverLabel(input.label);

    const item = await createHandoverItem(prisma, {
      projectId,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      owner: input.owner ?? null,
      status: input.status,
      sequence: input.sequence,
      completedAt: input.completedAt ?? null,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverItemCreated,
      entityType: AUDIT_ENTITY_TYPES.handoverItem,
      entityId: item.id,
      metadata: { projectId, label: item.label, status: item.status },
    });

    return reply.status(201).send({ item });
  });

  app.patch("/handover-items/:handoverItemId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { handoverItemId } = handoverItemIdSchema.parse(request.params);
    const input = updateHandoverItemSchema.parse(request.body);

    const existing = await requireHandoverItem(context.organisationId, handoverItemId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );

    if (input.label !== undefined) {
      assertHandoverLabel(input.label);
    }

    const item = await updateHandoverItem(prisma, context.organisationId, handoverItemId, {
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(input.owner === undefined ? {} : { owner: input.owner }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.sequence === undefined ? {} : { sequence: input.sequence }),
      ...(input.completedAt === undefined ? {} : { completedAt: input.completedAt }),
    });

    if (!item) {
      throw notFound("Handover item");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverItemUpdated,
      entityType: AUDIT_ENTITY_TYPES.handoverItem,
      entityId: item.id,
      metadata: { projectId: item.projectId, changed: Object.keys(input) },
    });

    return reply.send({ item });
  });

  app.delete("/handover-items/:handoverItemId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { handoverItemId } = handoverItemIdSchema.parse(request.params);

    await requireHandoverItem(context.organisationId, handoverItemId);

    const removed = await softDeleteHandoverItem(
      prisma,
      context.organisationId,
      handoverItemId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Handover item");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverItemDeleted,
      entityType: AUDIT_ENTITY_TYPES.handoverItem,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, label: removed.label },
    });

    return reply.status(204).send();
  });
};
