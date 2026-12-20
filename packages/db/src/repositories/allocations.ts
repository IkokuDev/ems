import type { AllocationStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Allocation repository: the organisation's formal assignment of a unit or plot
 * to a client, issued with an allocation letter.
 *
 * An allocation carries `organisationId` directly, so staff reads are scoped in
 * one query. It records whether it followed a reservation (`reservationId`) or
 * was made directly, which keeps allocation visibly distinct from reservation.
 * The portal reads only the caller's own allocations that are marked
 * client-visible and are no longer drafts.
 */

const allocationSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  enquiryId: true,
  stakeholderId: true,
  lifecycleId: true,
  unitId: true,
  reservationId: true,
  allocationLetterDocumentId: true,
  allocatedOn: true,
  status: true,
  clientVisible: true,
  notes: true,
  issuedAt: true,
  issuedByUserId: true,
  acceptedAt: true,
  acceptedByUserId: true,
  cancelledAt: true,
  cancelledByUserId: true,
  cancellationReason: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  unit: { select: { id: true, name: true, unitType: true } },
  reservation: { select: { id: true, status: true } },
} satisfies Prisma.AllocationSelect;

export type AllocationRecord = Prisma.AllocationGetPayload<{ select: typeof allocationSelect }>;

export interface AllocationListFilter {
  projectId?: string;
  status?: AllocationStatus;
  unitId?: string;
  stakeholderId?: string;
}

export function listAllocationsForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: AllocationListFilter = {},
) {
  return db.allocation.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.unitId ? { unitId: filter.unitId } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: allocationSelect,
  });
}

export function listAllocationsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: AllocationListFilter = {},
) {
  return db.allocation.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.unitId ? { unitId: filter.unitId } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: allocationSelect,
  });
}

export function listAllocationsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.allocation.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: allocationSelect,
  });
}

/** Portal view: a client's own allocations that have been made visible. */
export function listAllocationsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.allocation.findMany({
    where: {
      stakeholderId,
      projectId,
      deletedAt: null,
      clientVisible: true,
      status: { not: "DRAFT" },
    },
    orderBy: [{ createdAt: "desc" }],
    select: allocationSelect,
  });
}

export function findOwnedAllocation(
  db: PrismaClient,
  organisationId: string,
  allocationId: string,
) {
  return db.allocation.findFirst({
    where: { id: allocationId, organisationId, deletedAt: null },
    select: allocationSelect,
  });
}

export interface AllocationCreateInput {
  organisationId: string;
  projectId: string;
  enquiryId?: string | null;
  stakeholderId: string;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationId?: string | null;
  allocationLetterDocumentId?: string | null;
  allocatedOn?: Date | null;
  status?: AllocationStatus;
  clientVisible?: boolean;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createAllocation(db: PrismaClient, input: AllocationCreateInput) {
  return db.allocation.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      enquiryId: input.enquiryId ?? null,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      reservationId: input.reservationId ?? null,
      allocationLetterDocumentId: input.allocationLetterDocumentId ?? null,
      allocatedOn: input.allocatedOn ?? null,
      ...(input.status ? { status: input.status } : {}),
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: allocationSelect,
  });
}

export interface AllocationUpdateInput {
  stakeholderId?: string;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationId?: string | null;
  allocationLetterDocumentId?: string | null;
  allocatedOn?: Date | null;
  clientVisible?: boolean;
  notes?: string | null;
}

export async function updateAllocation(
  db: PrismaClient,
  organisationId: string,
  allocationId: string,
  data: AllocationUpdateInput,
) {
  const owned = await findOwnedAllocation(db, organisationId, allocationId);
  if (!owned) {
    return null;
  }

  return db.allocation.update({
    where: { id: allocationId },
    data,
    select: allocationSelect,
  });
}

/**
 * Issue, accept, or cancel an allocation, stamping the matching actor and
 * timestamp so the trail is complete.
 */
export function changeAllocationStatus(
  db: PrismaClient,
  organisationId: string,
  allocationId: string,
  input: {
    status: AllocationStatus;
    actorUserId?: string | null;
    at: Date;
    cancellationReason?: string | null;
  },
) {
  const data: Prisma.AllocationUncheckedUpdateInput = { status: input.status };
  const actorUserId = input.actorUserId ?? null;

  if (input.status === "ISSUED") {
    data.issuedAt = input.at;
    data.issuedByUserId = actorUserId;
  } else if (input.status === "ACCEPTED") {
    data.acceptedAt = input.at;
    data.acceptedByUserId = actorUserId;
  } else if (input.status === "CANCELLED") {
    data.cancelledAt = input.at;
    data.cancelledByUserId = actorUserId;
    data.cancellationReason = input.cancellationReason ?? null;
  }

  return setAllocationStatus(db, organisationId, allocationId, data);
}

async function setAllocationStatus(
  db: PrismaClient,
  organisationId: string,
  allocationId: string,
  data: Prisma.AllocationUncheckedUpdateInput,
) {
  const owned = await findOwnedAllocation(db, organisationId, allocationId);
  if (!owned) {
    return null;
  }

  return db.allocation.update({
    where: { id: allocationId },
    data,
    select: allocationSelect,
  });
}

export async function softDeleteAllocation(
  db: PrismaClient,
  organisationId: string,
  allocationId: string,
  at: Date,
) {
  const owned = await findOwnedAllocation(db, organisationId, allocationId);
  if (!owned) {
    return null;
  }

  return db.allocation.update({
    where: { id: allocationId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, unitId: true },
  });
}
