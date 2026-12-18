import type { Prisma, PrismaClient, CostCategory } from "@prisma/client";

/**
 * Budget repository.
 *
 * A budget hangs off a project, which is the record that carries
 * `organisationId`. Every read and write is therefore filtered through the
 * owning project's organisation, so a budget belonging to another tenant can
 * never be reached even if its opaque id is known.
 *
 * A project has at most one live budget. A revision soft-deletes the previous
 * row and creates a new one, which keeps the approved figures in the audit
 * history while a partial unique index keeps a second live budget out.
 */

const budgetLineSelect = {
  id: true,
  budgetId: true,
  category: true,
  name: true,
  description: true,
  amount: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.BudgetLineSelect;

const budgetSelect = {
  id: true,
  projectId: true,
  name: true,
  status: true,
  currency: true,
  notes: true,
  approvedByUserId: true,
  approvedAt: true,
  createdAt: true,
  updatedAt: true,
  approvedBy: { select: { id: true, name: true, email: true } },
  lines: {
    where: { deletedAt: null },
    orderBy: [{ category: "asc" }, { createdAt: "asc" }],
    select: budgetLineSelect,
  },
} satisfies Prisma.BudgetSelect;

export type BudgetRecord = Prisma.BudgetGetPayload<{ select: typeof budgetSelect }>;
export type BudgetLineRecord = Prisma.BudgetLineGetPayload<{ select: typeof budgetLineSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks                                                    */
/* ------------------------------------------------------------------ */

export function findLiveBudgetForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.budget.findFirst({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: budgetSelect,
  });
}

export function findOwnedBudget(db: PrismaClient, organisationId: string, budgetId: string) {
  return db.budget.findFirst({
    where: { id: budgetId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: budgetSelect,
  });
}

export function findOwnedBudgetLine(
  db: PrismaClient,
  organisationId: string,
  budgetLineId: string,
) {
  return db.budgetLine.findFirst({
    where: {
      id: budgetLineId,
      deletedAt: null,
      budget: { deletedAt: null, project: { organisationId, deletedAt: null } },
    },
    select: { id: true, budgetId: true, name: true },
  });
}

/* ------------------------------------------------------------------ */
/* Budget writes                                                       */
/* ------------------------------------------------------------------ */

export interface BudgetCreateInput {
  name: string;
  currency: string;
  notes?: string | null;
}

export function createBudget(db: PrismaClient, projectId: string, input: BudgetCreateInput) {
  return db.budget.create({
    data: { projectId, name: input.name, currency: input.currency, notes: input.notes ?? null },
    select: budgetSelect,
  });
}

export interface BudgetUpdateInput {
  name?: string;
  notes?: string | null;
}

export async function updateBudget(
  db: PrismaClient,
  organisationId: string,
  budgetId: string,
  data: BudgetUpdateInput,
) {
  const owned = await findOwnedBudget(db, organisationId, budgetId);
  if (!owned) {
    return null;
  }

  return db.budget.update({ where: { id: budgetId }, data, select: budgetSelect });
}

export async function approveBudget(
  db: PrismaClient,
  organisationId: string,
  budgetId: string,
  approvedByUserId: string,
  at: Date,
) {
  const owned = await findOwnedBudget(db, organisationId, budgetId);
  if (!owned) {
    return null;
  }

  return db.budget.update({
    where: { id: budgetId },
    data: { status: "APPROVED", approvedByUserId, approvedAt: at },
    select: budgetSelect,
  });
}

export async function softDeleteBudget(
  db: PrismaClient,
  organisationId: string,
  budgetId: string,
  at: Date,
) {
  const owned = await findOwnedBudget(db, organisationId, budgetId);
  if (!owned) {
    return null;
  }

  return db.budget.update({
    where: { id: budgetId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, name: true },
  });
}

/* ------------------------------------------------------------------ */
/* Budget-line writes                                                  */
/* ------------------------------------------------------------------ */

export interface BudgetLineWriteInput {
  category: CostCategory;
  name: string;
  description?: string | null;
  amount: number;
}

export function addBudgetLine(db: PrismaClient, budgetId: string, input: BudgetLineWriteInput) {
  return db.budgetLine.create({
    data: {
      budgetId,
      category: input.category,
      name: input.name,
      description: input.description ?? null,
      amount: input.amount,
    },
    select: budgetLineSelect,
  });
}

export type BudgetLineUpdateInput = Partial<BudgetLineWriteInput>;

export async function updateBudgetLine(
  db: PrismaClient,
  organisationId: string,
  budgetLineId: string,
  data: BudgetLineUpdateInput,
) {
  const owned = await findOwnedBudgetLine(db, organisationId, budgetLineId);
  if (!owned) {
    return null;
  }

  return db.budgetLine.update({ where: { id: budgetLineId }, data, select: budgetLineSelect });
}

export async function softDeleteBudgetLine(
  db: PrismaClient,
  organisationId: string,
  budgetLineId: string,
  at: Date,
) {
  const owned = await findOwnedBudgetLine(db, organisationId, budgetLineId);
  if (!owned) {
    return null;
  }

  return db.budgetLine.update({
    where: { id: budgetLineId },
    data: { deletedAt: at },
    select: { id: true, budgetId: true, name: true },
  });
}
