import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeClientStage,
  createClientLifecycle,
  createClientStageHistory,
  findClientLifecycleForStakeholder,
  findOwnedClientLifecycle,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listClientLifecyclesForOrganisation,
  listClientLifecyclesForProject,
  listClientStageHistory,
  recordAuditEvent,
  updateClientLifecycle,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_LIFECYCLE_STAGES,
  CLIENT_VISIBILITIES,
  assertClientStageTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ClientLifecycleRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-lifecycle routes: where each client relationship stands and how it got
 * there.
 *
 * The stage lives on the relationship — one per stakeholder — so a person can be
 * a prospect on one project and an owner on another. Every change is validated
 * against the transition graph and recorded in an append-only history. Reads
 * need `client_lifecycle:read`; creating, editing, and moving a stage need
 * `client_lifecycle:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const lifecycleIdSchema = z.object({ lifecycleId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const createLifecycleSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  unitId: z.string().trim().min(1).nullish(),
  summary: z.string().trim().max(2000).nullish(),
  assignedToUserId: z.string().trim().min(1).nullish(),
  nextAction: z.string().trim().max(300).nullish(),
  nextActionDue: optionalDate,
});

const updateLifecycleSchema = z.object({
  unitId: z.string().trim().min(1).nullish(),
  summary: z.string().trim().max(2000).nullish(),
  assignedToUserId: z.string().trim().min(1).nullish(),
  nextAction: z.string().trim().max(300).nullish(),
  nextActionDue: optionalDate,
});

const changeStageSchema = z.object({
  newStage: z.enum(CLIENT_LIFECYCLE_STAGES),
  reason: z.string().trim().max(400).nullish(),
  note: z.string().trim().max(2000).nullish(),
  visibility: z.enum(CLIENT_VISIBILITIES).optional(),
  relatedUnitId: z.string().trim().min(1).nullish(),
  relatedContractRef: z.string().trim().max(200).nullish(),
});

export const registerClientLifecycleRoutes: FastifyPluginAsync<
  ClientLifecycleRoutesOptions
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

  async function assertUnitOnProject(
    organisationId: string,
    projectId: string,
    unitId: string | null | undefined,
  ): Promise<void> {
    if (unitId === null || unitId === undefined) {
      return;
    }
    const owned = await findOwnedUnitProject(prisma, organisationId, unitId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
    }
  }

  async function requireLifecycle(organisationId: string, lifecycleId: string) {
    const lifecycle = await findOwnedClientLifecycle(prisma, organisationId, lifecycleId);
    if (!lifecycle) {
      throw notFound("Client lifecycle");
    }
    return lifecycle;
  }

  app.get("/client-lifecycles", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:read");
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        stage: z.enum(CLIENT_LIFECYCLE_STAGES).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const lifecycles = await listClientLifecyclesForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.stage ? { stage: query.stage } : {}),
    });

    return reply.send({ lifecycles });
  });

  app.get("/projects/:projectId/client-lifecycles", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const lifecycles = await listClientLifecyclesForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ lifecycles });
  });

  app.post("/projects/:projectId/client-lifecycles", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createLifecycleSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);

    const existing = await findClientLifecycleForStakeholder(
      prisma,
      context.organisationId,
      input.stakeholderId,
    );
    if (existing) {
      throw new ApiError(409, "conflict", "This relationship already has a lifecycle.");
    }

    const now = new Date();
    const lifecycle = await createClientLifecycle(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      unitId: input.unitId ?? null,
      currentStage: "LEAD",
      stageChangedAt: now,
      summary: input.summary ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      nextAction: input.nextAction ?? null,
      nextActionDue: input.nextActionDue ?? null,
      createdByUserId: context.userId,
    });

    await createClientStageHistory(prisma, {
      lifecycleId: lifecycle.id,
      previousStage: null,
      newStage: lifecycle.currentStage,
      reason: "Relationship opened",
      visibility: "INTERNAL",
      actorUserId: context.userId,
      changedAt: now,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientLifecycleCreated,
      entityType: AUDIT_ENTITY_TYPES.clientLifecycle,
      entityId: lifecycle.id,
      metadata: { projectId, stakeholderId: input.stakeholderId, stage: lifecycle.currentStage },
    });

    return reply.status(201).send({ lifecycle });
  });

  app.get("/client-lifecycles/:lifecycleId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:read");
    const { lifecycleId } = lifecycleIdSchema.parse(request.params);

    const lifecycle = await requireLifecycle(context.organisationId, lifecycleId);
    const history = await listClientStageHistory(prisma, lifecycleId);

    return reply.send({ lifecycle, history });
  });

  app.patch("/client-lifecycles/:lifecycleId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:manage");
    const { lifecycleId } = lifecycleIdSchema.parse(request.params);
    const input = updateLifecycleSchema.parse(request.body);

    const existing = await requireLifecycle(context.organisationId, lifecycleId);
    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);

    const lifecycle = await updateClientLifecycle(prisma, context.organisationId, lifecycleId, {
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.summary === undefined ? {} : { summary: input.summary }),
      ...(input.assignedToUserId === undefined ? {} : { assignedToUserId: input.assignedToUserId }),
      ...(input.nextAction === undefined ? {} : { nextAction: input.nextAction }),
      ...(input.nextActionDue === undefined ? {} : { nextActionDue: input.nextActionDue }),
    });
    if (!lifecycle) {
      throw notFound("Client lifecycle");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientLifecycleUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientLifecycle,
      entityId: lifecycle.id,
      metadata: { projectId: lifecycle.projectId, changed: Object.keys(input) },
    });

    return reply.send({ lifecycle });
  });

  app.post("/client-lifecycles/:lifecycleId/stage", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_lifecycle:manage");
    const { lifecycleId } = lifecycleIdSchema.parse(request.params);
    const input = changeStageSchema.parse(request.body);

    const existing = await requireLifecycle(context.organisationId, lifecycleId);
    assertClientStageTransition(existing.currentStage, input.newStage);
    await assertUnitOnProject(context.organisationId, existing.projectId, input.relatedUnitId);

    const result = await changeClientStage(prisma, context.organisationId, lifecycleId, {
      newStage: input.newStage,
      reason: input.reason ?? null,
      note: input.note ?? null,
      visibility: input.visibility ?? "INTERNAL",
      relatedUnitId: input.relatedUnitId ?? null,
      relatedContractRef: input.relatedContractRef ?? null,
      actorUserId: context.userId,
      at: new Date(),
    });
    if (!result) {
      throw notFound("Client lifecycle");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientStageChanged,
      entityType: AUDIT_ENTITY_TYPES.clientLifecycle,
      entityId: result.lifecycle.id,
      metadata: {
        projectId: result.lifecycle.projectId,
        from: result.history.previousStage,
        to: result.history.newStage,
        visibility: result.history.visibility,
      },
    });

    return reply.send({ lifecycle: result.lifecycle, history: result.history });
  });
};
