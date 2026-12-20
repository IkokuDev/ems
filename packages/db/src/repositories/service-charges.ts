import type { Prisma, PrismaClient, ServiceChargeStatus } from "@prisma/client";

/**
 * Service-charge repository: the placeholder read model that will carry estate
 * service charges once billing exists. It records the period, the amount, the
 * currency, and a due date; it deliberately does not compute charges, apply
 * interest, or reconcile payments.
 *
 * A statement carries `organisationId` directly and hangs off a project, so
 * every staff read and write is filtered through both. The portal reads the
 * same rows through the caller's own stakeholder relationship.
 */

const serviceChargeSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  unitId: true,
  stakeholderId: true,
  periodLabel: true,
  amount: true,
  currency: true,
  dueDate: true,
  status: true,
  issuedAt: true,
  paidAt: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
} satisfies Prisma.ServiceChargeStatementSelect;

export type ServiceChargeRecord = Prisma.ServiceChargeStatementGetPayload<{
  select: typeof serviceChargeSelect;
}>;

export interface ServiceChargeListFilter {
  status?: ServiceChargeStatus;
}

/** Staff view: every live statement on one project. */
export function listServiceChargesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ServiceChargeListFilter = {},
) {
  return db.serviceChargeStatement.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: serviceChargeSelect,
  });
}

/** Portal view: the statements tied to a client's own relationship. */
export function listServiceChargesForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.serviceChargeStatement.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: serviceChargeSelect,
  });
}

export function findOwnedServiceCharge(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
) {
  return db.serviceChargeStatement.findFirst({
    where: {
      id: serviceChargeId,
      deletedAt: null,
      organisationId,
      project: { organisationId, deletedAt: null },
    },
    select: serviceChargeSelect,
  });
}

export interface ServiceChargeCreateInput {
  organisationId: string;
  projectId: string;
  unitId?: string | null;
  stakeholderId?: string | null;
  periodLabel: string;
  amount?: number | string | null;
  currency?: string;
  dueDate?: Date | null;
  status?: ServiceChargeStatus;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createServiceCharge(db: PrismaClient, input: ServiceChargeCreateInput) {
  return db.serviceChargeStatement.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      periodLabel: input.periodLabel,
      ...(input.amount === undefined || input.amount === null ? {} : { amount: input.amount }),
      ...(input.currency ? { currency: input.currency } : {}),
      dueDate: input.dueDate ?? null,
      ...(input.status ? { status: input.status } : {}),
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: serviceChargeSelect,
  });
}

export interface ServiceChargeUpdateInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  periodLabel?: string;
  amount?: number | string | null;
  currency?: string;
  dueDate?: Date | null;
  notes?: string | null;
}

export async function updateServiceCharge(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
  data: ServiceChargeUpdateInput,
) {
  const owned = await findOwnedServiceCharge(db, organisationId, serviceChargeId);
  if (!owned) {
    return null;
  }

  return db.serviceChargeStatement.update({
    where: { id: serviceChargeId },
    data,
    select: serviceChargeSelect,
  });
}

/** Issue a drafted statement to the resident. */
export async function issueServiceCharge(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
  input: { at: Date },
) {
  const owned = await findOwnedServiceCharge(db, organisationId, serviceChargeId);
  if (!owned) {
    return null;
  }

  return db.serviceChargeStatement.update({
    where: { id: serviceChargeId },
    data: { status: "ISSUED", issuedAt: input.at },
    select: serviceChargeSelect,
  });
}

/** Mark an issued statement paid. */
export async function markServiceChargePaid(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
  input: { at: Date },
) {
  const owned = await findOwnedServiceCharge(db, organisationId, serviceChargeId);
  if (!owned) {
    return null;
  }

  return db.serviceChargeStatement.update({
    where: { id: serviceChargeId },
    data: { status: "PAID", paidAt: input.at },
    select: serviceChargeSelect,
  });
}

/** Void a statement that should not be charged. */
export async function voidServiceCharge(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
) {
  const owned = await findOwnedServiceCharge(db, organisationId, serviceChargeId);
  if (!owned) {
    return null;
  }

  return db.serviceChargeStatement.update({
    where: { id: serviceChargeId },
    data: { status: "VOID", issuedAt: null, paidAt: null },
    select: serviceChargeSelect,
  });
}

export async function softDeleteServiceCharge(
  db: PrismaClient,
  organisationId: string,
  serviceChargeId: string,
  at: Date,
) {
  const owned = await findOwnedServiceCharge(db, organisationId, serviceChargeId);
  if (!owned) {
    return null;
  }

  return db.serviceChargeStatement.update({
    where: { id: serviceChargeId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, periodLabel: true },
  });
}
