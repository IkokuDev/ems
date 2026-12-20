import type { Prisma, PrismaClient, SnagStatus } from "@prisma/client";

/**
 * Snag repository: the defects an inspection leaves behind, and the two-sided
 * record of putting them right.
 *
 * A snag hangs off a project, so every staff read and write is filtered through
 * the owning project's organisation. The portal reads the same rows through the
 * caller's own stakeholder relationship, so a client only ever sees the snags
 * raised for or about them.
 */

const snagSelect = {
  id: true,
  projectId: true,
  inspectionId: true,
  unitId: true,
  stakeholderId: true,
  sequence: true,
  title: true,
  description: true,
  location: true,
  status: true,
  raisedByClient: true,
  raisedByUserId: true,
  assignedToUserId: true,
  resolvedByUserId: true,
  resolutionNote: true,
  resolvedAt: true,
  confirmedByUserId: true,
  confirmedAt: true,
  reopenedAt: true,
  reopenNote: true,
  evidenceDocumentId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  resolvedBy: { select: { id: true, name: true, email: true } },
  evidence: { select: { id: true, title: true } },
} satisfies Prisma.SnagSelect;

export type SnagRecord = Prisma.SnagGetPayload<{ select: typeof snagSelect }>;

export interface SnagListFilter {
  status?: SnagStatus;
}

/** Staff view: every live snag on one project. */
export function listSnagsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: SnagListFilter = {},
) {
  return db.snag.findMany({
    where: {
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
    select: snagSelect,
  });
}

/** Portal view: the snags tied to a client's own relationship. */
export function listSnagsForPortal(db: PrismaClient, stakeholderId: string, projectId: string) {
  return db.snag.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
    select: snagSelect,
  });
}

export function findOwnedSnag(db: PrismaClient, organisationId: string, snagId: string) {
  return db.snag.findFirst({
    where: { id: snagId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: snagSelect,
  });
}

/** Portal view: one of the client's own snags, or `null`. */
export function findPortalSnag(db: PrismaClient, stakeholderId: string, snagId: string) {
  return db.snag.findFirst({
    where: { id: snagId, stakeholderId, deletedAt: null },
    select: snagSelect,
  });
}

export interface SnagCreateInput {
  projectId: string;
  inspectionId?: string | null;
  unitId?: string | null;
  stakeholderId?: string | null;
  sequence?: number;
  title: string;
  description?: string | null;
  location?: string | null;
  status?: SnagStatus;
  raisedByClient?: boolean;
  raisedByUserId?: string | null;
  assignedToUserId?: string | null;
  createdByUserId?: string | null;
}

export function createSnag(db: PrismaClient, input: SnagCreateInput) {
  return db.snag.create({
    data: {
      projectId: input.projectId,
      inspectionId: input.inspectionId ?? null,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      sequence: input.sequence ?? 1,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      ...(input.status ? { status: input.status } : {}),
      raisedByClient: input.raisedByClient ?? false,
      raisedByUserId: input.raisedByUserId ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: snagSelect,
  });
}

export interface SnagUpdateInput {
  inspectionId?: string | null;
  unitId?: string | null;
  stakeholderId?: string | null;
  sequence?: number;
  title?: string;
  description?: string | null;
  location?: string | null;
}

export async function updateSnag(
  db: PrismaClient,
  organisationId: string,
  snagId: string,
  data: SnagUpdateInput,
) {
  const owned = await findOwnedSnag(db, organisationId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({ where: { id: snagId }, data, select: snagSelect });
}

/** Assign a snag, or clear the assignee by passing `null`. */
export async function assignSnag(
  db: PrismaClient,
  organisationId: string,
  snagId: string,
  assignedToUserId: string | null,
) {
  const owned = await findOwnedSnag(db, organisationId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({
    where: { id: snagId },
    data: { assignedToUserId },
    select: snagSelect,
  });
}

export interface SnagResolveInput {
  resolutionNote: string;
  evidenceDocumentId?: string | null;
  resolvedByUserId: string;
  at: Date;
}

/** Record the organisation's fix and the evidence that supports it. */
export async function resolveSnag(
  db: PrismaClient,
  organisationId: string,
  snagId: string,
  input: SnagResolveInput,
) {
  const owned = await findOwnedSnag(db, organisationId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({
    where: { id: snagId },
    data: {
      status: "RESOLVED",
      resolutionNote: input.resolutionNote,
      ...(input.evidenceDocumentId === undefined
        ? {}
        : { evidenceDocumentId: input.evidenceDocumentId }),
      resolvedByUserId: input.resolvedByUserId,
      resolvedAt: input.at,
    },
    select: snagSelect,
  });
}

/** The client confirms the fix. */
export async function confirmSnag(
  db: PrismaClient,
  stakeholderId: string,
  snagId: string,
  input: { confirmedByUserId: string; at: Date },
) {
  const owned = await findPortalSnag(db, stakeholderId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({
    where: { id: snagId },
    data: {
      status: "CONFIRMED",
      confirmedByUserId: input.confirmedByUserId,
      confirmedAt: input.at,
    },
    select: snagSelect,
  });
}

/** The client reopens a snag whose fix is not good enough. */
export async function reopenSnag(
  db: PrismaClient,
  stakeholderId: string,
  snagId: string,
  input: { reopenNote: string; at: Date },
) {
  const owned = await findPortalSnag(db, stakeholderId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({
    where: { id: snagId },
    data: {
      status: "REOPENED",
      reopenNote: input.reopenNote,
      reopenedAt: input.at,
    },
    select: snagSelect,
  });
}

export async function softDeleteSnag(
  db: PrismaClient,
  organisationId: string,
  snagId: string,
  at: Date,
) {
  const owned = await findOwnedSnag(db, organisationId, snagId);
  if (!owned) {
    return null;
  }

  return db.snag.update({
    where: { id: snagId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
