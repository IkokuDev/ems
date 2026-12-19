import type { Prisma, PrismaClient, CostCategory, CostEntryType } from "@prisma/client";

/**
 * Cost-entry repository.
 *
 * A cost entry hangs off a project, the record that carries `organisationId`.
 * Every read and write is therefore filtered through the owning project's
 * organisation, so an entry belonging to another tenant can never be reached
 * even if its opaque id is known.
 *
 * Entries record activity — what has been committed and what has been spent —
 * rather than the target, so they are independent of the budget and are never
 * frozen by a budget's approval.
 */

const costEntrySelect = {
  id: true,
  projectId: true,
  type: true,
  category: true,
  name: true,
  description: true,
  reference: true,
  amount: true,
  incurredOn: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.CostEntrySelect;

export type CostEntryRecord = Prisma.CostEntryGetPayload<{ select: typeof costEntrySelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks and reads                                          */
/* ------------------------------------------------------------------ */

/** The live entries for a project, most recently incurred first. */
export function listCostEntriesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.costEntry.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ incurredOn: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    select: costEntrySelect,
  });
}

export function findOwnedCostEntry(db: PrismaClient, organisationId: string, costEntryId: string) {
  return db.costEntry.findFirst({
    where: { id: costEntryId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: costEntrySelect,
  });
}

/* ------------------------------------------------------------------ */
/* Cost-entry writes                                                   */
/* ------------------------------------------------------------------ */

export interface CostEntryCreateInput {
  type: CostEntryType;
  category: CostCategory;
  name: string;
  description?: string | null;
  reference?: string | null;
  amount: number;
  incurredOn?: Date | null;
  createdByUserId?: string | null;
}

export function createCostEntry(db: PrismaClient, projectId: string, input: CostEntryCreateInput) {
  return db.costEntry.create({
    data: {
      projectId,
      type: input.type,
      category: input.category,
      name: input.name,
      description: input.description ?? null,
      reference: input.reference ?? null,
      amount: input.amount,
      incurredOn: input.incurredOn ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: costEntrySelect,
  });
}

export type CostEntryUpdateInput = Partial<Omit<CostEntryCreateInput, "createdByUserId">>;

export async function updateCostEntry(
  db: PrismaClient,
  organisationId: string,
  costEntryId: string,
  data: CostEntryUpdateInput,
) {
  const owned = await findOwnedCostEntry(db, organisationId, costEntryId);
  if (!owned) {
    return null;
  }

  return db.costEntry.update({ where: { id: costEntryId }, data, select: costEntrySelect });
}

export async function softDeleteCostEntry(
  db: PrismaClient,
  organisationId: string,
  costEntryId: string,
  at: Date,
) {
  const owned = await findOwnedCostEntry(db, organisationId, costEntryId);
  if (!owned) {
    return null;
  }

  return db.costEntry.update({
    where: { id: costEntryId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, name: true },
  });
}
