import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createCostEntry,
  findLiveBudgetForProject,
  findOwnedCostEntry,
  findOwnedProjectId,
  listCostEntriesForProject,
  recordAuditEvent,
  softDeleteCostEntry,
  updateCostEntry,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  COST_CATEGORIES,
  COST_ENTRY_TYPES,
  assertCostEntryAmount,
  summariseBudgetLines,
  summariseFinancials,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface CostEntryRoutesOptions {
  env: ServerEnv;
}

/**
 * Cost-entry routes.
 *
 * A cost entry records what a project has committed to spend or what it has
 * actually spent. Entries hang off the project exactly as every other project
 * record does, so they are scoped through the owning project's organisation and
 * an entry in another tenant can never be reached even if its opaque id is
 * known.
 *
 * Reads need `finance:read`; every write needs `finance:manage`. Unlike a
 * budget, an entry is never frozen: entries describe activity, and the
 * read endpoint returns the project's financial position — the budget total
 * against the committed and actual costs — alongside the entries themselves.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const costEntryIdSchema = z.object({ costEntryId: z.string().min(1) });

/** A blank string from a form is an absent date, not an invalid one. */
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const costEntryFields = {
  type: z.enum(COST_ENTRY_TYPES),
  category: z.enum(COST_CATEGORIES),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullish(),
  reference: z.string().trim().max(120).nullish(),
  amount: z.coerce.number(),
  incurredOn: optionalDate,
};

const createCostEntrySchema = z.object(costEntryFields);

const updateCostEntrySchema = z.object(costEntryFields).partial();

export const registerCostEntryRoutes: FastifyPluginAsync<CostEntryRoutesOptions> = async (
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

  app.get("/projects/:projectId/cost-entries", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const [budget, costEntries] = await Promise.all([
      findLiveBudgetForProject(prisma, context.organisationId, projectId),
      listCostEntriesForProject(prisma, context.organisationId, projectId),
    ]);

    const budgetTotal = budget
      ? summariseBudgetLines(budget.lines.map((line) => ({ amount: Number(line.amount) }))).total
      : 0;

    const summary = summariseFinancials(
      budgetTotal,
      costEntries.map((entry) => ({ type: entry.type, amount: Number(entry.amount) })),
    );

    return reply.send({ costEntries, summary });
  });

  app.post("/projects/:projectId/cost-entries", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createCostEntrySchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertCostEntryAmount(input.amount);

    const costEntry = await createCostEntry(prisma, projectId, {
      type: input.type,
      category: input.category,
      name: input.name,
      description: input.description ?? null,
      reference: input.reference ?? null,
      amount: input.amount,
      incurredOn: input.incurredOn ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.costEntryCreated,
      entityType: AUDIT_ENTITY_TYPES.costEntry,
      entityId: costEntry.id,
      metadata: { projectId, type: costEntry.type, name: costEntry.name, amount: input.amount },
    });

    return reply.status(201).send({ costEntry });
  });

  app.patch("/cost-entries/:costEntryId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { costEntryId } = costEntryIdSchema.parse(request.params);
    const input = updateCostEntrySchema.parse(request.body);

    const existing = await findOwnedCostEntry(prisma, context.organisationId, costEntryId);
    if (!existing) {
      throw notFound("Cost entry");
    }

    if (input.amount !== undefined) {
      assertCostEntryAmount(input.amount);
    }

    const costEntry = await updateCostEntry(prisma, context.organisationId, costEntryId, input);
    if (!costEntry) {
      throw notFound("Cost entry");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.costEntryUpdated,
      entityType: AUDIT_ENTITY_TYPES.costEntry,
      entityId: costEntryId,
      metadata: { projectId: costEntry.projectId, changed: Object.keys(input) },
    });

    return reply.send({ costEntry });
  });

  app.delete("/cost-entries/:costEntryId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { costEntryId } = costEntryIdSchema.parse(request.params);

    const removed = await softDeleteCostEntry(
      prisma,
      context.organisationId,
      costEntryId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Cost entry");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.costEntryDeleted,
      entityType: AUDIT_ENTITY_TYPES.costEntry,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });
};
