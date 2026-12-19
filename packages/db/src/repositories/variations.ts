import type { Prisma, PrismaClient, VariationStatus, VariationType } from "@prisma/client";

/**
 * Variation (change-order) repository.
 *
 * A variation hangs off a project, the record that carries `organisationId`.
 * Every read and write is therefore filtered through the owning project's
 * organisation, so a variation belonging to another tenant can never be reached
 * even if its opaque id is known.
 *
 * A variation moves from draft, to submitted, to a decision. The commercial
 * effect is read from the approved rows, so the repository stores the workflow
 * and the summary is derived where it is needed.
 */

const variationSelect = {
  id: true,
  projectId: true,
  reference: true,
  title: true,
  description: true,
  type: true,
  amount: true,
  status: true,
  reason: true,
  submittedAt: true,
  decidedAt: true,
  decidedByUserId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { id: true, name: true, email: true } },
  decidedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.VariationSelect;

export type VariationRecord = Prisma.VariationGetPayload<{ select: typeof variationSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks and reads                                          */
/* ------------------------------------------------------------------ */

/** The live variations for a project, most recently raised first. */
export function listVariationsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.variation.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ createdAt: "desc" }],
    select: variationSelect,
  });
}

export function findOwnedVariation(db: PrismaClient, organisationId: string, variationId: string) {
  return db.variation.findFirst({
    where: { id: variationId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: variationSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export interface VariationCreateInput {
  reference?: string | null;
  title: string;
  description?: string | null;
  type: VariationType;
  amount: number;
  reason?: string | null;
  createdByUserId?: string | null;
}

export function createVariation(db: PrismaClient, projectId: string, input: VariationCreateInput) {
  return db.variation.create({
    data: {
      projectId,
      reference: input.reference ?? null,
      title: input.title,
      description: input.description ?? null,
      type: input.type,
      amount: input.amount,
      reason: input.reason ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: variationSelect,
  });
}

export interface VariationUpdateInput {
  reference?: string | null;
  title?: string;
  description?: string | null;
  type?: VariationType;
  amount?: number;
  reason?: string | null;
}

export async function updateVariation(
  db: PrismaClient,
  organisationId: string,
  variationId: string,
  data: VariationUpdateInput,
) {
  const owned = await findOwnedVariation(db, organisationId, variationId);
  if (!owned) {
    return null;
  }

  return db.variation.update({ where: { id: variationId }, data, select: variationSelect });
}

/** Move a draft to submitted, stamping the moment it went for a decision. */
export async function submitVariation(
  db: PrismaClient,
  organisationId: string,
  variationId: string,
  at: Date,
) {
  const owned = await findOwnedVariation(db, organisationId, variationId);
  if (!owned) {
    return null;
  }

  return db.variation.update({
    where: { id: variationId },
    data: { status: "SUBMITTED", submittedAt: at },
    select: variationSelect,
  });
}

/** Record a decision — approved or rejected — against a submitted variation. */
export async function decideVariation(
  db: PrismaClient,
  organisationId: string,
  variationId: string,
  status: Extract<VariationStatus, "APPROVED" | "REJECTED">,
  decidedByUserId: string,
  at: Date,
) {
  const owned = await findOwnedVariation(db, organisationId, variationId);
  if (!owned) {
    return null;
  }

  return db.variation.update({
    where: { id: variationId },
    data: { status, decidedByUserId, decidedAt: at },
    select: variationSelect,
  });
}

export async function softDeleteVariation(
  db: PrismaClient,
  organisationId: string,
  variationId: string,
  at: Date,
) {
  const owned = await findOwnedVariation(db, organisationId, variationId);
  if (!owned) {
    return null;
  }

  return db.variation.update({
    where: { id: variationId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
