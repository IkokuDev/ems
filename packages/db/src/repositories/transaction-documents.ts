import type {
  Prisma,
  PrismaClient,
  TransactionDocumentGroup,
  TransactionDocumentStatus,
  TransactionDocumentType,
} from "@prisma/client";

/**
 * Transaction document repository: the checklist of documents that make up a
 * sale.
 *
 * This is a status record over the existing document register, not a second
 * document store: where bytes exist they live in `Document` and `documentId`
 * points at the row. A checklist row carries `organisationId` directly, so staff
 * reads are scoped in one query, and it may hang off a reservation, an
 * allocation, or neither. The portal reads only the rows marked client-visible.
 */

const transactionDocumentSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  lifecycleId: true,
  reservationId: true,
  allocationId: true,
  documentId: true,
  type: true,
  group: true,
  title: true,
  status: true,
  clientVisible: true,
  dueDate: true,
  requestedAt: true,
  requestedByUserId: true,
  receivedAt: true,
  reviewedAt: true,
  reviewedByUserId: true,
  approvedAt: true,
  approvedByUserId: true,
  acknowledgedAt: true,
  acknowledgedByUserId: true,
  rejectedReason: true,
  waivedReason: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  reservation: { select: { id: true, status: true } },
  allocation: { select: { id: true, status: true } },
  document: { select: { id: true, title: true, status: true } },
} satisfies Prisma.TransactionDocumentSelect;

export type TransactionDocumentRecord = Prisma.TransactionDocumentGetPayload<{
  select: typeof transactionDocumentSelect;
}>;

export interface TransactionDocumentListFilter {
  projectId?: string;
  status?: TransactionDocumentStatus;
  type?: TransactionDocumentType;
  group?: TransactionDocumentGroup;
  stakeholderId?: string;
  reservationId?: string;
  allocationId?: string;
}

export function listTransactionDocumentsForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: TransactionDocumentListFilter = {},
) {
  return db.transactionDocument.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.group ? { group: filter.group } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
      ...(filter.reservationId ? { reservationId: filter.reservationId } : {}),
      ...(filter.allocationId ? { allocationId: filter.allocationId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: transactionDocumentSelect,
  });
}

export function listTransactionDocumentsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: TransactionDocumentListFilter = {},
) {
  return db.transactionDocument.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.group ? { group: filter.group } : {}),
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
      ...(filter.reservationId ? { reservationId: filter.reservationId } : {}),
      ...(filter.allocationId ? { allocationId: filter.allocationId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: transactionDocumentSelect,
  });
}

export function listTransactionDocumentsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.transactionDocument.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: transactionDocumentSelect,
  });
}

/** Portal view: a client's own checklist rows that have been made visible. */
export function listTransactionDocumentsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.transactionDocument.findMany({
    where: { stakeholderId, projectId, deletedAt: null, clientVisible: true },
    orderBy: [{ createdAt: "desc" }],
    select: transactionDocumentSelect,
  });
}

export function findOwnedTransactionDocument(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
) {
  return db.transactionDocument.findFirst({
    where: { id: documentId, organisationId, deletedAt: null },
    select: transactionDocumentSelect,
  });
}

export interface TransactionDocumentCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId?: string | null;
  lifecycleId?: string | null;
  reservationId?: string | null;
  allocationId?: string | null;
  documentId?: string | null;
  type?: TransactionDocumentType;
  group?: TransactionDocumentGroup;
  title: string;
  status?: TransactionDocumentStatus;
  clientVisible?: boolean;
  dueDate?: Date | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createTransactionDocument(db: PrismaClient, input: TransactionDocumentCreateInput) {
  return db.transactionDocument.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      reservationId: input.reservationId ?? null,
      allocationId: input.allocationId ?? null,
      documentId: input.documentId ?? null,
      ...(input.type ? { type: input.type } : {}),
      ...(input.group ? { group: input.group } : {}),
      title: input.title,
      ...(input.status ? { status: input.status } : {}),
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      dueDate: input.dueDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: transactionDocumentSelect,
  });
}

export interface TransactionDocumentUpdateInput {
  stakeholderId?: string | null;
  lifecycleId?: string | null;
  reservationId?: string | null;
  allocationId?: string | null;
  documentId?: string | null;
  type?: TransactionDocumentType;
  group?: TransactionDocumentGroup;
  title?: string;
  clientVisible?: boolean;
  dueDate?: Date | null;
  notes?: string | null;
}

export async function updateTransactionDocument(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  data: TransactionDocumentUpdateInput,
) {
  const owned = await findOwnedTransactionDocument(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.transactionDocument.update({
    where: { id: documentId },
    data,
    select: transactionDocumentSelect,
  });
}

/**
 * Move a checklist row along its review, stamping the matching actor and
 * timestamp so the trail is complete.
 */
export function changeTransactionDocumentStatus(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  input: {
    status: TransactionDocumentStatus;
    actorUserId?: string | null;
    at: Date;
    reason?: string | null;
  },
) {
  const data: Prisma.TransactionDocumentUncheckedUpdateInput = { status: input.status };
  const actorUserId = input.actorUserId ?? null;

  switch (input.status) {
    case "REQUESTED":
      data.requestedAt = input.at;
      data.requestedByUserId = actorUserId;
      break;
    case "RECEIVED":
      data.receivedAt = input.at;
      break;
    case "UNDER_REVIEW":
      data.reviewedAt = input.at;
      data.reviewedByUserId = actorUserId;
      break;
    case "APPROVED":
      data.approvedAt = input.at;
      data.approvedByUserId = actorUserId;
      break;
    case "REJECTED":
      data.rejectedReason = input.reason ?? null;
      break;
    case "WAIVED":
      data.waivedReason = input.reason ?? null;
      break;
    default:
      break;
  }

  return setTransactionDocumentStatus(db, organisationId, documentId, data);
}

async function setTransactionDocumentStatus(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  data: Prisma.TransactionDocumentUncheckedUpdateInput,
) {
  const owned = await findOwnedTransactionDocument(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.transactionDocument.update({
    where: { id: documentId },
    data,
    select: transactionDocumentSelect,
  });
}

export async function softDeleteTransactionDocument(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  at: Date,
) {
  const owned = await findOwnedTransactionDocument(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.transactionDocument.update({
    where: { id: documentId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}

/** Portal view: a single checklist row of the client's own that was shared. */
export function findPortalTransactionDocument(
  db: PrismaClient,
  stakeholderId: string,
  documentId: string,
) {
  return db.transactionDocument.findFirst({
    where: { id: documentId, stakeholderId, deletedAt: null, clientVisible: true },
    select: transactionDocumentSelect,
  });
}

/** Record a client's acknowledgement of an approved, shared checklist row. */
export async function acknowledgeTransactionDocument(
  db: PrismaClient,
  stakeholderId: string,
  documentId: string,
  input: { byUserId: string; at: Date },
) {
  const owned = await findPortalTransactionDocument(db, stakeholderId, documentId);
  if (!owned) {
    return null;
  }

  return db.transactionDocument.update({
    where: { id: documentId },
    data: { acknowledgedAt: input.at, acknowledgedByUserId: input.byUserId },
    select: transactionDocumentSelect,
  });
}
