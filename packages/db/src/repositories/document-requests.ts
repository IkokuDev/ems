import type { DocumentCategory, DocumentRequestStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Document request repository: the files an organisation asks a client to
 * provide. The request tracks what is needed and its review; once supplied, the
 * bytes live in the existing document register and are linked by `documentId`.
 * A request carries `organisationId` directly, so staff reads are scoped in one
 * query and the portal reads only the caller's own requests.
 */

const documentRequestSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  lifecycleId: true,
  documentId: true,
  title: true,
  description: true,
  category: true,
  status: true,
  dueDate: true,
  requestedByUserId: true,
  respondedByUserId: true,
  respondedAt: true,
  reviewNote: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  document: { select: { id: true, title: true, category: true, status: true } },
} satisfies Prisma.DocumentRequestSelect;

export type DocumentRequestRecord = Prisma.DocumentRequestGetPayload<{
  select: typeof documentRequestSelect;
}>;

export function listDocumentRequestsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.documentRequest.findMany({
    where: { organisationId, projectId, deletedAt: null },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: documentRequestSelect,
  });
}

export function listDocumentRequestsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.documentRequest.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: documentRequestSelect,
  });
}

/** Portal view: a client's own document requests, cancelled ones removed. */
export function listDocumentRequestsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.documentRequest.findMany({
    where: { stakeholderId, projectId, deletedAt: null, status: { not: "CANCELLED" } },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: documentRequestSelect,
  });
}

export function findOwnedDocumentRequest(
  db: PrismaClient,
  organisationId: string,
  requestId: string,
) {
  return db.documentRequest.findFirst({
    where: { id: requestId, organisationId, deletedAt: null },
    select: documentRequestSelect,
  });
}

/** Portal view: a single of the client's own requests, or `null`. */
export function findPortalDocumentRequest(
  db: PrismaClient,
  stakeholderId: string,
  requestId: string,
) {
  return db.documentRequest.findFirst({
    where: { id: requestId, stakeholderId, deletedAt: null },
    select: documentRequestSelect,
  });
}

export interface DocumentRequestCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId?: string | null;
  documentId?: string | null;
  title: string;
  description?: string | null;
  category?: DocumentCategory | null;
  status?: DocumentRequestStatus;
  dueDate?: Date | null;
  requestedByUserId?: string | null;
}

export function createDocumentRequest(db: PrismaClient, input: DocumentRequestCreateInput) {
  return db.documentRequest.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      documentId: input.documentId ?? null,
      title: input.title,
      description: input.description ?? null,
      category: input.category ?? null,
      ...(input.status ? { status: input.status } : {}),
      dueDate: input.dueDate ?? null,
      requestedByUserId: input.requestedByUserId ?? null,
    },
    select: documentRequestSelect,
  });
}

export interface DocumentRequestUpdateInput {
  title?: string;
  description?: string | null;
  category?: DocumentCategory | null;
  dueDate?: Date | null;
  lifecycleId?: string | null;
}

export async function updateDocumentRequest(
  db: PrismaClient,
  organisationId: string,
  requestId: string,
  data: DocumentRequestUpdateInput,
) {
  const owned = await findOwnedDocumentRequest(db, organisationId, requestId);
  if (!owned) {
    return null;
  }

  return db.documentRequest.update({
    where: { id: requestId },
    data,
    select: documentRequestSelect,
  });
}

export async function setDocumentRequestStatus(
  db: PrismaClient,
  requestId: string,
  data: Prisma.DocumentRequestUncheckedUpdateInput,
) {
  return db.documentRequest.update({
    where: { id: requestId },
    data,
    select: documentRequestSelect,
  });
}

export async function softDeleteDocumentRequest(
  db: PrismaClient,
  organisationId: string,
  requestId: string,
  at: Date,
) {
  const owned = await findOwnedDocumentRequest(db, organisationId, requestId);
  if (!owned) {
    return null;
  }

  return db.documentRequest.update({
    where: { id: requestId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
