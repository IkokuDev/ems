import type { Prisma, PrismaClient, RefundStatus, ReservationStatus } from "@prisma/client";

/**
 * Reservation repository: a time-limited hold on a unit or plot, ahead of an
 * allocation.
 *
 * A reservation carries `organisationId` directly, so staff reads are scoped in
 * one query. It is deliberately not ownership: it has an amount, an agreed
 * price, an expiry, a cancellation reason, and a refund trail, all kept distinct
 * from allocation, contract, payment, and handover. `listActiveReservationsForUnit`
 * backs the rule that two active reservations never point at the same unit
 * unless an authorised override is recorded. The portal reads only the caller's
 * own reservations that are marked client-visible and are no longer drafts.
 */

const reservationSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  enquiryId: true,
  stakeholderId: true,
  lifecycleId: true,
  unitId: true,
  reservationDate: true,
  expiresAt: true,
  reservationAmount: true,
  approvedPrice: true,
  currency: true,
  paymentPlan: true,
  finishSpecification: true,
  status: true,
  clientVisible: true,
  cancellationReason: true,
  refundStatus: true,
  overrideNote: true,
  overrideByUserId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  unit: { select: { id: true, name: true, unitType: true } },
  overrideBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ReservationSelect;

export type ReservationRecord = Prisma.ReservationGetPayload<{ select: typeof reservationSelect }>;

export interface ReservationListFilter {
  projectId?: string;
  status?: ReservationStatus;
  unitId?: string;
  stakeholderId?: string;
}

export function listReservationsForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: ReservationListFilter = {},
) {
  return db.reservation.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.unitId ? { unitId: filter.unitId } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: reservationSelect,
  });
}

export function listReservationsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ReservationListFilter = {},
) {
  return db.reservation.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.unitId ? { unitId: filter.unitId } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: reservationSelect,
  });
}

export function listReservationsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.reservation.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: reservationSelect,
  });
}

/**
 * The active reservations on one unit. Used to prevent a second active hold on
 * the same unit unless an authorised override is recorded.
 */
export function listActiveReservationsForUnit(
  db: PrismaClient,
  organisationId: string,
  unitId: string,
) {
  return db.reservation.findMany({
    where: { organisationId, unitId, status: "ACTIVE", deletedAt: null },
    select: { id: true, unitId: true, status: true },
  });
}

/** Portal view: a client's own reservations that have been made visible. */
export function listReservationsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.reservation.findMany({
    where: {
      stakeholderId,
      projectId,
      deletedAt: null,
      clientVisible: true,
      status: { not: "DRAFT" },
    },
    orderBy: [{ createdAt: "desc" }],
    select: reservationSelect,
  });
}

export function findOwnedReservation(
  db: PrismaClient,
  organisationId: string,
  reservationId: string,
) {
  return db.reservation.findFirst({
    where: { id: reservationId, organisationId, deletedAt: null },
    select: reservationSelect,
  });
}

export interface ReservationCreateInput {
  organisationId: string;
  projectId: string;
  enquiryId?: string | null;
  stakeholderId: string;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationDate?: Date | null;
  expiresAt?: Date | null;
  reservationAmount?: Prisma.Decimal | number | string | null;
  approvedPrice?: Prisma.Decimal | number | string | null;
  currency?: string;
  paymentPlan?: string | null;
  finishSpecification?: string | null;
  status?: ReservationStatus;
  clientVisible?: boolean;
  cancellationReason?: string | null;
  refundStatus?: RefundStatus;
  overrideNote?: string | null;
  overrideByUserId?: string | null;
  createdByUserId?: string | null;
}

export function createReservation(db: PrismaClient, input: ReservationCreateInput) {
  return db.reservation.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      enquiryId: input.enquiryId ?? null,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      reservationDate: input.reservationDate ?? null,
      expiresAt: input.expiresAt ?? null,
      reservationAmount: input.reservationAmount ?? null,
      approvedPrice: input.approvedPrice ?? null,
      ...(input.currency ? { currency: input.currency } : {}),
      paymentPlan: input.paymentPlan ?? null,
      finishSpecification: input.finishSpecification ?? null,
      ...(input.status ? { status: input.status } : {}),
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      cancellationReason: input.cancellationReason ?? null,
      ...(input.refundStatus ? { refundStatus: input.refundStatus } : {}),
      overrideNote: input.overrideNote ?? null,
      overrideByUserId: input.overrideByUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: reservationSelect,
  });
}

export interface ReservationUpdateInput {
  stakeholderId?: string;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationDate?: Date | null;
  expiresAt?: Date | null;
  reservationAmount?: Prisma.Decimal | number | string | null;
  approvedPrice?: Prisma.Decimal | number | string | null;
  paymentPlan?: string | null;
  finishSpecification?: string | null;
  clientVisible?: boolean;
  cancellationReason?: string | null;
  refundStatus?: RefundStatus;
  overrideNote?: string | null;
  overrideByUserId?: string | null;
}

export async function updateReservation(
  db: PrismaClient,
  organisationId: string,
  reservationId: string,
  data: ReservationUpdateInput,
) {
  const owned = await findOwnedReservation(db, organisationId, reservationId);
  if (!owned) {
    return null;
  }

  return db.reservation.update({
    where: { id: reservationId },
    data,
    select: reservationSelect,
  });
}

/** Activate, expire, cancel, or convert a reservation. */
export function changeReservationStatus(
  db: PrismaClient,
  organisationId: string,
  reservationId: string,
  input: {
    status: ReservationStatus;
    cancellationReason?: string | null;
    refundStatus?: RefundStatus;
  },
) {
  return setReservationStatus(db, organisationId, reservationId, {
    status: input.status,
    ...(input.cancellationReason !== undefined
      ? { cancellationReason: input.cancellationReason }
      : {}),
    ...(input.refundStatus ? { refundStatus: input.refundStatus } : {}),
  });
}

async function setReservationStatus(
  db: PrismaClient,
  organisationId: string,
  reservationId: string,
  data: Prisma.ReservationUncheckedUpdateInput,
) {
  const owned = await findOwnedReservation(db, organisationId, reservationId);
  if (!owned) {
    return null;
  }

  return db.reservation.update({
    where: { id: reservationId },
    data,
    select: reservationSelect,
  });
}

export async function softDeleteReservation(
  db: PrismaClient,
  organisationId: string,
  reservationId: string,
  at: Date,
) {
  const owned = await findOwnedReservation(db, organisationId, reservationId);
  if (!owned) {
    return null;
  }

  return db.reservation.update({
    where: { id: reservationId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, unitId: true },
  });
}
