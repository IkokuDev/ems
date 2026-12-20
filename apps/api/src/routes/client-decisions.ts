import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  approveClientDecision,
  createClientDecision,
  findOwnedClientDecision,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedVariation,
  listClientDecisionsForProject,
  publishClientDecision,
  recordAuditEvent,
  softDeleteClientDecision,
  updateClientDecision,
  withdrawClientDecision,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_DECISION_STATUSES,
  CLIENT_DECISION_TYPES,
  CLIENT_VISIBILITIES,
  assertClientDecisionEditable,
  assertClientDecisionPublishable,
  assertClientDecisionWithdrawable,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { notifyStakeholderUser } from "../notify";

export interface ClientDecisionRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-decision routes: a choice the client is asked to make.
 *
 * A decision is drafted and reviewed internally, then made available; only a
 * CLIENT-marked decision that has been made available appears in the portal. A
 * client variation links to the existing `Variation`, so an approved variation
 * keeps using the established variation rules. Reads need `client_decision:read`;
 * drafting and managing need `client_decision:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const decisionIdSchema = z.object({ decisionId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const decisionFields = {
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().max(4000).nullish(),
  type: z.enum(CLIENT_DECISION_TYPES).optional(),
  variationId: z.string().trim().min(1).nullish(),
  costImpact: z.coerce.number().nullish(),
  scheduleImpactDays: z.coerce.number().int().nullish(),
  expiresAt: optionalDate,
};

const createDecisionSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  lifecycleId: z.string().trim().min(1).nullish(),
  ...decisionFields,
});

const updateDecisionSchema = z.object(decisionFields).partial();

export const registerClientDecisionRoutes: FastifyPluginAsync<ClientDecisionRoutesOptions> = async (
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

  async function assertVariationOnProject(
    organisationId: string,
    projectId: string,
    variationId: string | null | undefined,
  ): Promise<void> {
    if (variationId === null || variationId === undefined) {
      return;
    }
    const variation = await findOwnedVariation(prisma, organisationId, variationId);
    if (!variation || variation.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The variation does not belong to this project.",
      );
    }
  }

  async function requireDecision(organisationId: string, decisionId: string) {
    const decision = await findOwnedClientDecision(prisma, organisationId, decisionId);
    if (!decision) {
      throw notFound("Client decision");
    }
    return decision;
  }

  app.get("/projects/:projectId/client-decisions", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const query = z
      .object({
        stakeholderId: z.string().trim().min(1).optional(),
        status: z.enum(CLIENT_DECISION_STATUSES).optional(),
      })
      .parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const decisions = await listClientDecisionsForProject(
      prisma,
      context.organisationId,
      projectId,
      {
        ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
        ...(query.status ? { status: query.status } : {}),
      },
    );

    return reply.send({ decisions });
  });

  app.post("/projects/:projectId/client-decisions", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createDecisionSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    await assertVariationOnProject(context.organisationId, projectId, input.variationId);

    const decision = await createClientDecision(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      variationId: input.variationId ?? null,
      title: input.title,
      description: input.description ?? null,
      type: input.type,
      status: "DRAFT",
      visibility: "INTERNAL",
      costImpact: input.costImpact ?? null,
      scheduleImpactDays: input.scheduleImpactDays ?? null,
      expiresAt: input.expiresAt ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionCreated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId, type: decision.type },
    });

    return reply.status(201).send({ decision });
  });

  app.patch("/client-decisions/:decisionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { decisionId } = decisionIdSchema.parse(request.params);
    const input = updateDecisionSchema.parse(request.body);

    const existing = await requireDecision(context.organisationId, decisionId);
    assertClientDecisionEditable(existing.status);
    await assertVariationOnProject(context.organisationId, existing.projectId, input.variationId);

    const decision = await updateClientDecision(prisma, context.organisationId, decisionId, {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.type === undefined ? {} : { type: input.type }),
      ...(input.variationId === undefined ? {} : { variationId: input.variationId }),
      ...(input.costImpact === undefined ? {} : { costImpact: input.costImpact }),
      ...(input.scheduleImpactDays === undefined
        ? {}
        : { scheduleImpactDays: input.scheduleImpactDays }),
      ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
    });
    if (!decision) {
      throw notFound("Client decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId: decision.projectId, changed: Object.keys(input) },
    });

    return reply.send({ decision });
  });

  app.post("/client-decisions/:decisionId/publish", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { decisionId } = decisionIdSchema.parse(request.params);
    const input = z
      .object({ visibility: z.enum(CLIENT_VISIBILITIES).optional() })
      .parse(request.body ?? {});

    const existing = await requireDecision(context.organisationId, decisionId);
    assertClientDecisionPublishable(existing.status);

    const decision = await publishClientDecision(prisma, context.organisationId, decisionId, {
      at: new Date(),
      visibility: input.visibility ?? "CLIENT",
    });
    if (!decision) {
      throw notFound("Client decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId: decision.projectId, status: decision.status },
    });

    await notifyStakeholderUser({
      organisationId: context.organisationId,
      stakeholderId: decision.stakeholderId,
      projectId: decision.projectId,
      lifecycleId: decision.lifecycleId,
      type: "DECISION_REQUESTED",
      title: `Decision needed: ${decision.title}`,
      body: decision.description ?? null,
    });

    return reply.send({ decision });
  });

  app.post("/client-decisions/:decisionId/withdraw", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { decisionId } = decisionIdSchema.parse(request.params);

    const existing = await requireDecision(context.organisationId, decisionId);
    assertClientDecisionWithdrawable(existing.status);

    const decision = await withdrawClientDecision(prisma, context.organisationId, decisionId);
    if (!decision) {
      throw notFound("Client decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId: decision.projectId, status: decision.status },
    });

    return reply.send({ decision });
  });

  app.post("/client-decisions/:decisionId/approve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { decisionId } = decisionIdSchema.parse(request.params);

    await requireDecision(context.organisationId, decisionId);

    const decision = await approveClientDecision(prisma, context.organisationId, decisionId, {
      byUserId: context.userId,
      at: new Date(),
    });
    if (!decision) {
      throw notFound("Client decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId: decision.projectId, status: decision.status },
    });

    return reply.send({ decision });
  });

  app.delete("/client-decisions/:decisionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client_decision:manage");
    const { decisionId } = decisionIdSchema.parse(request.params);

    await requireDecision(context.organisationId, decisionId);

    const removed = await softDeleteClientDecision(
      prisma,
      context.organisationId,
      decisionId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Client decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
