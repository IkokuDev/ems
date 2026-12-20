import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  completeClientAction,
  createClientAction,
  findOwnedClientAction,
  findOwnedProjectId,
  findOwnedStakeholder,
  listClientActionsForProject,
  recordAuditEvent,
  setClientActionStatus,
  softDeleteClientAction,
  updateClientAction,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_ACTION_STATUSES,
  CLIENT_ACTION_TYPES,
  CLIENT_VISIBILITIES,
  assertClientActionCancellable,
  assertClientActionCompletable,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { notifyStakeholderUser } from "../notify";

export interface ClientActionRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-action routes: the work a client is asked to do.
 *
 * An action names what is needed and, optionally, the record it concerns, so a
 * client sees what to do and why, and staff see what is still outstanding. Reads
 * need `client_action:read`; creating, editing, completing, and cancelling need
 * `client_action:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const actionIdSchema = z.object({ actionId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const createActionSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  lifecycleId: z.string().trim().min(1).nullish(),
  type: z.enum(CLIENT_ACTION_TYPES).optional(),
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(4000).nullish(),
  dueDate: optionalDate,
  visibility: z.enum(CLIENT_VISIBILITIES).optional(),
  relatedEntityType: z.string().trim().max(60).nullish(),
  relatedEntityId: z.string().trim().max(60).nullish(),
});

const updateActionSchema = z.object({
  type: z.enum(CLIENT_ACTION_TYPES).optional(),
  title: z.string().trim().min(3).max(200).optional(),
  description: z.string().trim().max(4000).nullish(),
  dueDate: optionalDate,
  visibility: z.enum(CLIENT_VISIBILITIES).optional(),
  relatedEntityType: z.string().trim().max(60).nullish(),
  relatedEntityId: z.string().trim().max(60).nullish(),
});

const statusActionSchema = z.object({ status: z.enum(CLIENT_ACTION_STATUSES) });

export const registerClientActionRoutes: FastifyPluginAsync<ClientActionRoutesOptions> = async (
  app,
  options,
) => {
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

  async function requireAction(organisationId: string, actionId: string) {
    const action = await findOwnedClientAction(prisma, organisationId, actionId);
    if (!action) {
      throw notFound("Client action");
    }
    return action;
  }

  app.get("/projects/:projectId/client-actions", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const query = z
      .object({
        stakeholderId: z.string().trim().min(1).optional(),
        status: z.enum(CLIENT_ACTION_STATUSES).optional(),
      })
      .parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const actions = await listClientActionsForProject(prisma, context.organisationId, projectId, {
      ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
      ...(query.status ? { status: query.status } : {}),
    });

    return reply.send({ actions });
  });

  app.post("/projects/:projectId/client-actions", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createActionSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);

    const action = await createClientAction(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      type: input.type,
      title: input.title,
      description: input.description ?? null,
      dueDate: input.dueDate ?? null,
      visibility: input.visibility ?? "CLIENT",
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionCreated,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: action.id,
      metadata: { projectId, type: action.type, visibility: action.visibility },
    });

    if (action.visibility === "CLIENT") {
      await notifyStakeholderUser({
        organisationId: context.organisationId,
        stakeholderId: action.stakeholderId,
        projectId,
        lifecycleId: action.lifecycleId,
        actionId: action.id,
        type: "ACTION_ASSIGNED",
        title: `Action: ${action.title}`,
        body: action.description ?? null,
      });
    }

    return reply.status(201).send({ action });
  });

  app.patch("/client-actions/:actionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:manage");
    const { actionId } = actionIdSchema.parse(request.params);
    const input = updateActionSchema.parse(request.body);

    await requireAction(context.organisationId, actionId);

    const action = await updateClientAction(prisma, context.organisationId, actionId, {
      ...(input.type === undefined ? {} : { type: input.type }),
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.dueDate === undefined ? {} : { dueDate: input.dueDate }),
      ...(input.visibility === undefined ? {} : { visibility: input.visibility }),
      ...(input.relatedEntityType === undefined
        ? {}
        : { relatedEntityType: input.relatedEntityType }),
      ...(input.relatedEntityId === undefined ? {} : { relatedEntityId: input.relatedEntityId }),
    });
    if (!action) {
      throw notFound("Client action");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: action.id,
      metadata: { projectId: action.projectId, changed: Object.keys(input) },
    });

    return reply.send({ action });
  });

  app.post("/client-actions/:actionId/complete", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:manage");
    const { actionId } = actionIdSchema.parse(request.params);

    const existing = await requireAction(context.organisationId, actionId);
    assertClientActionCompletable(existing.status);

    const action = await completeClientAction(prisma, context.organisationId, actionId, {
      at: new Date(),
      byUserId: context.userId,
    });
    if (!action) {
      throw notFound("Client action");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionCompleted,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: action.id,
      metadata: { projectId: action.projectId },
    });

    return reply.send({ action });
  });

  app.post("/client-actions/:actionId/status", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:manage");
    const { actionId } = actionIdSchema.parse(request.params);
    const { status } = statusActionSchema.parse(request.body);

    const existing = await requireAction(context.organisationId, actionId);
    if (status === "CANCELLED") {
      assertClientActionCancellable(existing.status);
    }

    const action = await setClientActionStatus(prisma, context.organisationId, actionId, {
      status,
      at: new Date(),
      byUserId: context.userId,
    });
    if (!action) {
      throw notFound("Client action");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: action.id,
      metadata: { projectId: action.projectId, status: action.status },
    });

    return reply.send({ action });
  });

  app.delete("/client-actions/:actionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_action:manage");
    const { actionId } = actionIdSchema.parse(request.params);

    await requireAction(context.organisationId, actionId);

    const removed = await softDeleteClientAction(
      prisma,
      context.organisationId,
      actionId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Client action");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
