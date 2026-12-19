import type { Prisma, PrismaClient, DocumentCategory } from "@prisma/client";

/**
 * Document repository: the project document register, its versions, and the
 * approval decisions recorded against them.
 *
 * A document carries `organisationId` directly and `projectId`, so the whole
 * register is readable in one scoped query and every read and write is filtered
 * by the owning organisation — a document belonging to another tenant can never
 * be reached even if its opaque id is known.
 *
 * The stored object key is internal: the staff register select exposes it so an
 * operator can trace a version, but the portal projection deliberately omits it
 * and download is served through a signed URL issued per request.
 */

const documentVersionSelect = {
  id: true,
  documentId: true,
  version: true,
  objectKey: true,
  filename: true,
  contentType: true,
  sizeBytes: true,
  notes: true,
  uploadedByUserId: true,
  createdAt: true,
  uploadedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.DocumentVersionSelect;

export type DocumentVersionRecord = Prisma.DocumentVersionGetPayload<{
  select: typeof documentVersionSelect;
}>;

const documentApprovalSelect = {
  id: true,
  documentId: true,
  documentVersionId: true,
  decision: true,
  note: true,
  decidedByUserId: true,
  decidedAt: true,
  createdAt: true,
  decidedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ApprovalSelect;

export type DocumentApprovalRecord = Prisma.ApprovalGetPayload<{
  select: typeof documentApprovalSelect;
}>;

const documentSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  projectPhaseId: true,
  unitId: true,
  taskId: true,
  stakeholderId: true,
  title: true,
  category: true,
  description: true,
  status: true,
  approvalStatus: true,
  expiresOn: true,
  sharedWithClient: true,
  sharedAt: true,
  uploadedByUserId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true, currency: true } },
  projectPhase: { select: { id: true, name: true } },
  unit: { select: { id: true, name: true } },
  task: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  createdBy: { select: { id: true, name: true, email: true } },
  versions: {
    where: { deletedAt: null },
    orderBy: { version: "desc" },
    select: documentVersionSelect,
  },
  approvals: { orderBy: { decidedAt: "desc" }, select: documentApprovalSelect },
} satisfies Prisma.DocumentSelect;

export type DocumentRecord = Prisma.DocumentGetPayload<{ select: typeof documentSelect }>;

/**
 * What a client may see of a document: its metadata and version history, but
 * never the stored object key, which is only ever exchanged for a signed URL
 * through the portal download route.
 */
const documentPortalSelect = {
  id: true,
  projectId: true,
  title: true,
  category: true,
  description: true,
  status: true,
  approvalStatus: true,
  expiresOn: true,
  sharedWithClient: true,
  sharedAt: true,
  createdAt: true,
  updatedAt: true,
  versions: {
    where: { deletedAt: null },
    orderBy: { version: "desc" },
    select: {
      id: true,
      version: true,
      filename: true,
      contentType: true,
      sizeBytes: true,
      notes: true,
      createdAt: true,
    },
  },
} satisfies Prisma.DocumentSelect;

export type PortalDocumentRecord = Prisma.DocumentGetPayload<{
  select: typeof documentPortalSelect;
}>;

/* ------------------------------------------------------------------ */
/* Ownership checks                                                    */
/* ------------------------------------------------------------------ */

export function findOwnedDocumentId(db: PrismaClient, organisationId: string, documentId: string) {
  return db.document
    .findFirst({
      where: { id: documentId, organisationId, deletedAt: null },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedDocument(db: PrismaClient, organisationId: string, documentId: string) {
  return db.document.findFirst({
    where: { id: documentId, organisationId, deletedAt: null },
    select: documentSelect,
  });
}

/** A single version of a document the caller may reach, with its stored key. */
export function findOwnedDocumentVersion(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  versionId: string,
) {
  return db.documentVersion.findFirst({
    where: {
      id: versionId,
      documentId,
      deletedAt: null,
      document: { organisationId, deletedAt: null },
    },
    select: { id: true, objectKey: true, filename: true, contentType: true },
  });
}

/**
 * A version of a document the client may download: reached only through a
 * shared, unarchived document on the project. The stored key never reaches the
 * browser — it is exchanged for a short-lived signed URL by the route.
 */
export function findPortalDocumentVersionForDownload(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  documentId: string,
  versionId: string,
) {
  return db.documentVersion.findFirst({
    where: {
      id: versionId,
      documentId,
      deletedAt: null,
      document: {
        organisationId,
        projectId,
        deletedAt: null,
        sharedWithClient: true,
        status: { not: "ARCHIVED" },
      },
    },
    select: { id: true, objectKey: true, filename: true, contentType: true },
  });
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export interface DocumentListFilter {
  projectId?: string;
  category?: DocumentCategory;
}

/** Every live document across the organisation, most recently created first. */
export function listDocumentsForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: DocumentListFilter = {},
) {
  return db.document.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.category ? { category: filter.category } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: documentSelect,
  });
}

/** The live documents on one project. */
export function listDocumentsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.document.findMany({
    where: { organisationId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: documentSelect,
  });
}

/**
 * The documents a client may see on a project: only those the organisation has
 * explicitly shared, and never an archived one. The same rule the register
 * screen applies, so the portal and the interface agree on what is shared.
 */
export function listDocumentsForPortal(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.document.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      sharedWithClient: true,
      status: { not: "ARCHIVED" },
    },
    orderBy: [{ createdAt: "desc" }],
    select: documentPortalSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export interface DocumentCreateInput {
  organisationId: string;
  projectId: string;
  projectPhaseId?: string | null;
  unitId?: string | null;
  taskId?: string | null;
  stakeholderId?: string | null;
  title: string;
  category: DocumentCategory;
  description?: string | null;
  expiresOn?: Date | null;
  uploadedByUserId?: string | null;
  createdByUserId?: string | null;
}

export function createDocument(db: PrismaClient, input: DocumentCreateInput) {
  return db.document.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      projectPhaseId: input.projectPhaseId ?? null,
      unitId: input.unitId ?? null,
      taskId: input.taskId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      title: input.title,
      category: input.category,
      description: input.description ?? null,
      expiresOn: input.expiresOn ?? null,
      uploadedByUserId: input.uploadedByUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: documentSelect,
  });
}

export interface DocumentUpdateInput {
  title?: string;
  category?: DocumentCategory;
  description?: string | null;
  status?: "DRAFT" | "ACTIVE" | "SUPERSEDED" | "ARCHIVED";
  expiresOn?: Date | null;
  projectPhaseId?: string | null;
  unitId?: string | null;
  taskId?: string | null;
  stakeholderId?: string | null;
}

export async function updateDocument(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  data: DocumentUpdateInput,
) {
  const owned = await findOwnedDocumentId(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.document.update({ where: { id: documentId }, data, select: documentSelect });
}

export interface DocumentVersionInput {
  objectKey: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  notes?: string | null;
  uploadedByUserId?: string | null;
}

export function createDocumentVersion(
  db: PrismaClient,
  documentId: string,
  version: number,
  input: DocumentVersionInput,
) {
  return db.documentVersion.create({
    data: {
      documentId,
      version,
      objectKey: input.objectKey,
      filename: input.filename,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      notes: input.notes ?? null,
      uploadedByUserId: input.uploadedByUserId ?? null,
    },
    select: documentVersionSelect,
  });
}

export interface ApprovalCreateInput {
  documentId: string;
  documentVersionId?: string | null;
  decision: "APPROVED" | "REJECTED";
  note?: string | null;
  decidedByUserId?: string | null;
}

export function createApproval(db: PrismaClient, input: ApprovalCreateInput) {
  return db.approval.create({
    data: {
      documentId: input.documentId,
      documentVersionId: input.documentVersionId ?? null,
      decision: input.decision,
      note: input.note ?? null,
      decidedByUserId: input.decidedByUserId ?? null,
    },
    select: documentApprovalSelect,
  });
}

/** Move a document's approval state after a decision has been recorded. */
export async function setDocumentApprovalStatus(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  approvalStatus: "NOT_REQUIRED" | "PENDING" | "APPROVED" | "REJECTED",
) {
  const owned = await findOwnedDocumentId(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.document.update({
    where: { id: documentId },
    data: { approvalStatus },
    select: documentSelect,
  });
}

/**
 * Mark a document as shared with the client, or withdraw it. Sharing records
 * the moment it was issued; withdrawing clears the stamp so the record reflects
 * that the client can no longer see it.
 */
export async function setDocumentShared(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  shared: boolean,
  at: Date,
) {
  const owned = await findOwnedDocumentId(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.document.update({
    where: { id: documentId },
    data: { sharedWithClient: shared, sharedAt: shared ? at : null },
    select: documentSelect,
  });
}

export async function softDeleteDocument(
  db: PrismaClient,
  organisationId: string,
  documentId: string,
  at: Date,
) {
  const owned = await findOwnedDocumentId(db, organisationId, documentId);
  if (!owned) {
    return null;
  }

  return db.document.update({
    where: { id: documentId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
