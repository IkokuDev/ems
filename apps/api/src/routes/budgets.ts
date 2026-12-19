import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  addBudgetLine,
  approveBudget,
  createBudget,
  findLiveBudgetForProject,
  findOwnedBudget,
  findOwnedBudgetLine,
  findOwnedProjectId,
  recordAuditEvent,
  softDeleteBudget,
  softDeleteBudgetLine,
  updateBudget,
  updateBudgetLine,
} from "@ems/db";
import type { BudgetRecord } from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  COST_CATEGORIES,
  DomainRuleError,
  assertBudgetApprovable,
  assertBudgetEditable,
  assertBudgetLineAmount,
  summariseBudgetLines,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface BudgetRoutesOptions {
  env: ServerEnv;
}

/**
 * Budget routes.
 *
 * A budget is a project's approved commercial target, broken into category
 * lines. It is scoped through the owning project's organisation exactly as
 * every other project record is, so a budget in another tenant can never be
 * reached even if its opaque id is known.
 *
 * Reads need `finance:read`; every write needs `finance:manage`. Only a draft
 * may be changed or approved — an approved budget is frozen, and a revision is
 * a new budget — which keeps an agreed figure from being quietly rewritten.
 * A project has at most one live budget, enforced by a partial unique index.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const budgetIdSchema = z.object({ budgetId: z.string().min(1) });
const budgetLineIdSchema = z.object({ budgetLineId: z.string().min(1) });

const createBudgetSchema = z.object({
  name: z.string().trim().min(2).max(160),
  currency: z.string().trim().min(1).max(8).optional(),
  notes: z.string().trim().max(2000).nullish(),
});

const updateBudgetSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  notes: z.string().trim().max(2000).nullish(),
});

const budgetLineFields = {
  category: z.enum(COST_CATEGORIES),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullish(),
  amount: z.coerce.number(),
};

const createBudgetLineSchema = z.object(budgetLineFields);

const updateBudgetLineSchema = z.object(budgetLineFields).partial();

/** The budget total, rounded to the two decimal places money is stored with. */
function summarise(budget: BudgetRecord) {
  return summariseBudgetLines(budget.lines.map((line) => ({ amount: Number(line.amount) })));
}

export const registerBudgetRoutes: FastifyPluginAsync<BudgetRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** Load a budget the caller may reach and confirm it is still editable. */
  async function requireEditableBudget(organisationId: string, budgetId: string) {
    const budget = await findOwnedBudget(prisma, organisationId, budgetId);
    if (!budget) {
      throw notFound("Budget");
    }
    assertBudgetEditable(budget.status);
    return budget;
  }

  app.get("/projects/:projectId/budget", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const budget = await findLiveBudgetForProject(prisma, context.organisationId, projectId);

    return reply.send({ budget, summary: budget ? summarise(budget) : null });
  });

  app.post("/projects/:projectId/budget", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createBudgetSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    if (await findLiveBudgetForProject(prisma, context.organisationId, projectId)) {
      throw new DomainRuleError(
        "This project already has a budget. Delete it before recording a revision.",
      );
    }

    const budget = await createBudget(prisma, projectId, {
      name: input.name,
      currency: (input.currency ?? "NGN").toUpperCase(),
      notes: input.notes ?? null,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetCreated,
      entityType: AUDIT_ENTITY_TYPES.budget,
      entityId: budget.id,
      metadata: { projectId, name: budget.name, currency: budget.currency },
    });

    return reply.status(201).send({ budget, summary: summarise(budget) });
  });

  app.patch("/budgets/:budgetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetId } = budgetIdSchema.parse(request.params);
    const input = updateBudgetSchema.parse(request.body);

    await requireEditableBudget(context.organisationId, budgetId);

    const budget = await updateBudget(prisma, context.organisationId, budgetId, {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });

    if (!budget) {
      throw notFound("Budget");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetUpdated,
      entityType: AUDIT_ENTITY_TYPES.budget,
      entityId: budgetId,
      metadata: { projectId: budget.projectId, changed: Object.keys(input) },
    });

    return reply.send({ budget, summary: summarise(budget) });
  });

  app.post("/budgets/:budgetId/approve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetId } = budgetIdSchema.parse(request.params);

    const existing = await findOwnedBudget(prisma, context.organisationId, budgetId);
    if (!existing) {
      throw notFound("Budget");
    }
    assertBudgetApprovable(existing.status);

    const budget = await approveBudget(
      prisma,
      context.organisationId,
      budgetId,
      context.userId,
      new Date(),
    );
    if (!budget) {
      throw notFound("Budget");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetApproved,
      entityType: AUDIT_ENTITY_TYPES.budget,
      entityId: budgetId,
      metadata: { projectId: budget.projectId, total: summarise(budget).total },
    });

    return reply.send({ budget, summary: summarise(budget) });
  });

  app.delete("/budgets/:budgetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetId } = budgetIdSchema.parse(request.params);

    const removed = await softDeleteBudget(prisma, context.organisationId, budgetId, new Date());
    if (!removed) {
      throw notFound("Budget");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetDeleted,
      entityType: AUDIT_ENTITY_TYPES.budget,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  app.post("/budgets/:budgetId/lines", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetId } = budgetIdSchema.parse(request.params);
    const input = createBudgetLineSchema.parse(request.body);

    await requireEditableBudget(context.organisationId, budgetId);
    assertBudgetLineAmount(input.amount);

    const budgetLine = await addBudgetLine(prisma, budgetId, {
      category: input.category,
      name: input.name,
      description: input.description ?? null,
      amount: input.amount,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetLineAdded,
      entityType: AUDIT_ENTITY_TYPES.budgetLine,
      entityId: budgetLine.id,
      metadata: { budgetId, name: budgetLine.name, amount: input.amount },
    });

    return reply.status(201).send({ budgetLine });
  });

  app.patch("/budget-lines/:budgetLineId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetLineId } = budgetLineIdSchema.parse(request.params);
    const input = updateBudgetLineSchema.parse(request.body);

    const existing = await findOwnedBudgetLine(prisma, context.organisationId, budgetLineId);
    if (!existing) {
      throw notFound("Budget line");
    }
    await requireEditableBudget(context.organisationId, existing.budgetId);

    if (input.amount !== undefined) {
      assertBudgetLineAmount(input.amount);
    }

    const budgetLine = await updateBudgetLine(prisma, context.organisationId, budgetLineId, input);
    if (!budgetLine) {
      throw notFound("Budget line");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetLineUpdated,
      entityType: AUDIT_ENTITY_TYPES.budgetLine,
      entityId: budgetLineId,
      metadata: { budgetId: existing.budgetId, changed: Object.keys(input) },
    });

    return reply.send({ budgetLine });
  });

  app.delete("/budget-lines/:budgetLineId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { budgetLineId } = budgetLineIdSchema.parse(request.params);

    const existing = await findOwnedBudgetLine(prisma, context.organisationId, budgetLineId);
    if (!existing) {
      throw notFound("Budget line");
    }
    await requireEditableBudget(context.organisationId, existing.budgetId);

    const removed = await softDeleteBudgetLine(
      prisma,
      context.organisationId,
      budgetLineId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Budget line");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.budgetLineRemoved,
      entityType: AUDIT_ENTITY_TYPES.budgetLine,
      entityId: removed.id,
      metadata: { budgetId: removed.budgetId, name: removed.name },
    });

    return reply.status(204).send();
  });
};
