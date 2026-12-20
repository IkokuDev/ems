import type {
  ManagementTransferItemStatus,
  ManagementTransferStatus,
  ManagementTransferType,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Management-transfer repository: the handover of responsibility for an estate's
 * shared assets from one party to the next. It names both parties, an effective
 * date, and a checklist of the steps that must be in place before responsibility
 * moves.
 *
 * A completed transfer is retained — never deleted — so the chain of
 * responsibility is preserved. It carries `organisationId` directly and hangs
 * off a project, so every staff read and write is filtered through both.
 */

const transferItemSelect = {
  id: true,
  transferId: true,
  label: true,
  status: true,
  notes: true,
  sequence: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ManagementTransferItemSelect;

const managementTransferSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  type: true,
  status: true,
  fromPartyName: true,
  toPartyName: true,
  effectiveDate: true,
  notes: true,
  completedAt: true,
  cancelledAt: true,
  cancellationReason: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  items: { select: transferItemSelect, orderBy: { sequence: "asc" } },
} satisfies Prisma.ManagementTransferSelect;

export type ManagementTransferItemRecord = Prisma.ManagementTransferItemGetPayload<{
  select: typeof transferItemSelect;
}>;

export type ManagementTransferRecord = Prisma.ManagementTransferGetPayload<{
  select: typeof managementTransferSelect;
}>;

export interface ManagementTransferListFilter {
  status?: ManagementTransferStatus;
}

/** Staff view: every live management transfer on one project. */
export function listManagementTransfersForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ManagementTransferListFilter = {},
) {
  return db.managementTransfer.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: managementTransferSelect,
  });
}

export function findOwnedManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
) {
  return db.managementTransfer.findFirst({
    where: {
      id: transferId,
      deletedAt: null,
      organisationId,
      project: { organisationId, deletedAt: null },
    },
    select: managementTransferSelect,
  });
}

export interface ManagementTransferCreateInput {
  organisationId: string;
  projectId: string;
  type?: ManagementTransferType;
  fromPartyName: string;
  toPartyName: string;
  effectiveDate?: Date | null;
  notes?: string | null;
  createdByUserId?: string | null;
  /** The starting checklist; each label becomes a pending step in order. */
  items?: readonly string[];
}

export function createManagementTransfer(db: PrismaClient, input: ManagementTransferCreateInput) {
  return db.managementTransfer.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      ...(input.type ? { type: input.type } : {}),
      fromPartyName: input.fromPartyName,
      toPartyName: input.toPartyName,
      effectiveDate: input.effectiveDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
      ...(input.items && input.items.length > 0
        ? {
            items: {
              create: input.items.map((label, index) => ({
                label,
                sequence: index + 1,
              })),
            },
          }
        : {}),
    },
    select: managementTransferSelect,
  });
}

export interface ManagementTransferUpdateInput {
  type?: ManagementTransferType;
  fromPartyName?: string;
  toPartyName?: string;
  effectiveDate?: Date | null;
  notes?: string | null;
}

export async function updateManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  data: ManagementTransferUpdateInput,
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransfer.update({
    where: { id: transferId },
    data,
    select: managementTransferSelect,
  });
}

/** Move a drafted transfer into progress. */
export async function startManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransfer.update({
    where: { id: transferId },
    data: { status: "IN_PROGRESS" },
    select: managementTransferSelect,
  });
}

/** Append a step to a transfer's checklist. */
export async function addManagementTransferItem(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  input: { label: string; sequence?: number },
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransferItem.create({
    data: {
      transferId,
      label: input.label,
      sequence: input.sequence ?? owned.items.length + 1,
    },
    select: transferItemSelect,
  });
}

/** Update one checklist step — its label, status, or notes. */
export async function updateManagementTransferItem(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  itemId: string,
  input: {
    label?: string;
    status?: ManagementTransferItemStatus;
    notes?: string | null;
    at: Date;
  },
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  const item = owned.items.find((entry) => entry.id === itemId);
  if (!item) {
    return null;
  }

  return db.managementTransferItem.update({
    where: { id: itemId },
    data: {
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
      ...(input.status === "COMPLETE" ? { completedAt: input.at } : {}),
    },
    select: transferItemSelect,
  });
}

/**
 * Complete a transfer. The caller must have settled every checklist step and
 * recorded an effective date first — the domain rule enforced before this call.
 */
export async function completeManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  input: { effectiveDate: Date; at: Date },
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransfer.update({
    where: { id: transferId },
    data: {
      status: "COMPLETED",
      effectiveDate: input.effectiveDate,
      completedAt: input.at,
    },
    select: managementTransferSelect,
  });
}

/** Cancel a transfer that will not go ahead. */
export async function cancelManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  input: { cancellationReason?: string | null; at: Date },
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransfer.update({
    where: { id: transferId },
    data: {
      status: "CANCELLED",
      cancellationReason: input.cancellationReason ?? null,
      cancelledAt: input.at,
    },
    select: managementTransferSelect,
  });
}

export async function softDeleteManagementTransfer(
  db: PrismaClient,
  organisationId: string,
  transferId: string,
  at: Date,
) {
  const owned = await findOwnedManagementTransfer(db, organisationId, transferId);
  if (!owned) {
    return null;
  }

  return db.managementTransfer.update({
    where: { id: transferId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, fromPartyName: true, toPartyName: true },
  });
}
