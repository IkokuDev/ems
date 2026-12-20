import type {
  DefectCategory,
  DefectSeverity,
  DefectStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Defect-case repository: the client's after-sales report against an authorised
 * unit (or shared asset), and the two-sided record of putting it right.
 *
 * A defect case hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship, so a client only ever sees
 * the cases raised for or about them.
 */

const defectSelect = {
  id: true,
  projectId: true,
  unitId: true,
  stakeholderId: true,
  warrantyId: true,
  reference: true,
  title: true,
  description: true,
  location: true,
  category: true,
  severity: true,
  status: true,
  raisedByClient: true,
  raisedByUserId: true,
  assignedToUserId: true,
  respondedByUserId: true,
  responseNote: true,
  respondedAt: true,
  resolvedByUserId: true,
  resolutionNote: true,
  resolvedAt: true,
  confirmedByUserId: true,
  confirmedAt: true,
  reopenedAt: true,
  reopenNote: true,
  escalatedAt: true,
  escalationNote: true,
  closedAt: true,
  evidenceDocumentId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
  warranty: { select: { id: true, label: true, kind: true, startDate: true, endDate: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  respondedBy: { select: { id: true, name: true, email: true } },
  resolvedBy: { select: { id: true, name: true, email: true } },
  evidence: { select: { id: true, title: true } },
} satisfies Prisma.DefectCaseSelect;

export type DefectCaseRecord = Prisma.DefectCaseGetPayload<{ select: typeof defectSelect }>;

export interface DefectListFilter {
  status?: DefectStatus;
}

/** Staff view: every live defect case on one project. */
export function listDefectsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: DefectListFilter = {},
) {
  return db.defectCase.findMany({
    where: {
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: defectSelect,
  });
}

/** Portal view: the defect cases tied to a client's own relationship. */
export function listDefectsForPortal(db: PrismaClient, stakeholderId: string, projectId: string) {
  return db.defectCase.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: defectSelect,
  });
}

export function findOwnedDefect(db: PrismaClient, organisationId: string, defectId: string) {
  return db.defectCase.findFirst({
    where: { id: defectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: defectSelect,
  });
}

/** Portal view: one of the client's own cases, or `null`. */
export function findPortalDefect(db: PrismaClient, stakeholderId: string, defectId: string) {
  return db.defectCase.findFirst({
    where: { id: defectId, stakeholderId, deletedAt: null },
    select: defectSelect,
  });
}

export interface DefectCreateInput {
  projectId: string;
  unitId?: string | null;
  stakeholderId?: string | null;
  warrantyId?: string | null;
  reference?: string | null;
  title: string;
  description?: string | null;
  location?: string | null;
  category?: DefectCategory;
  severity?: DefectSeverity;
  status?: DefectStatus;
  raisedByClient?: boolean;
  raisedByUserId?: string | null;
  assignedToUserId?: string | null;
  createdByUserId?: string | null;
}

export function createDefect(db: PrismaClient, input: DefectCreateInput) {
  return db.defectCase.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      warrantyId: input.warrantyId ?? null,
      reference: input.reference ?? null,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      ...(input.category ? { category: input.category } : {}),
      ...(input.severity ? { severity: input.severity } : {}),
      ...(input.status ? { status: input.status } : {}),
      raisedByClient: input.raisedByClient ?? false,
      raisedByUserId: input.raisedByUserId ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: defectSelect,
  });
}

export interface DefectUpdateInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  warrantyId?: string | null;
  reference?: string | null;
  title?: string;
  description?: string | null;
  location?: string | null;
  category?: DefectCategory;
  severity?: DefectSeverity;
}

export async function updateDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  data: DefectUpdateInput,
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({ where: { id: defectId }, data, select: defectSelect });
}

/** Classify a case: its category and severity, the organisation's triage. */
export async function classifyDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  data: { category?: DefectCategory; severity?: DefectSeverity },
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({ where: { id: defectId }, data, select: defectSelect });
}

/** Assign a case, or clear the assignee by passing `null`. */
export async function assignDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  assignedToUserId: string | null,
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: { assignedToUserId },
    select: defectSelect,
  });
}

/** Move a case into its working state and stamp the acknowledgement. */
export async function acknowledgeDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  input: { at: Date },
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: { status: "ACKNOWLEDGED", respondedAt: input.at },
    select: defectSelect,
  });
}

/** Record the organisation's first response to a case. */
export async function respondToDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  input: { responseNote: string; respondedByUserId: string; at: Date },
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "IN_PROGRESS",
      responseNote: input.responseNote,
      respondedByUserId: input.respondedByUserId,
      respondedAt: input.at,
    },
    select: defectSelect,
  });
}

export interface DefectResolveInput {
  resolutionNote: string;
  evidenceDocumentId?: string | null;
  resolvedByUserId: string;
  at: Date;
}

/** Record the organisation's fix and the evidence that supports it. */
export async function resolveDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  input: DefectResolveInput,
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "RESOLVED",
      resolutionNote: input.resolutionNote,
      ...(input.evidenceDocumentId === undefined
        ? {}
        : { evidenceDocumentId: input.evidenceDocumentId }),
      resolvedByUserId: input.resolvedByUserId,
      resolvedAt: input.at,
    },
    select: defectSelect,
  });
}

/** The client confirms the fix. */
export async function confirmDefect(
  db: PrismaClient,
  stakeholderId: string,
  defectId: string,
  input: { confirmedByUserId: string; at: Date },
) {
  const owned = await findPortalDefect(db, stakeholderId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "CONFIRMED",
      confirmedByUserId: input.confirmedByUserId,
      confirmedAt: input.at,
    },
    select: defectSelect,
  });
}

/** The client reopens a case whose fix is not good enough. */
export async function reopenDefect(
  db: PrismaClient,
  stakeholderId: string,
  defectId: string,
  input: { reopenNote: string; at: Date },
) {
  const owned = await findPortalDefect(db, stakeholderId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "REOPENED",
      reopenNote: input.reopenNote,
      reopenedAt: input.at,
    },
    select: defectSelect,
  });
}

/** Staff escalate a case that is not being dealt with well enough. */
export async function escalateOwnedDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  input: { escalationNote: string; at: Date },
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "ESCALATED",
      escalationNote: input.escalationNote,
      escalatedAt: input.at,
    },
    select: defectSelect,
  });
}

/** The client escalates their own case. */
export async function escalateDefect(
  db: PrismaClient,
  stakeholderId: string,
  defectId: string,
  input: { escalationNote: string; at: Date },
) {
  const owned = await findPortalDefect(db, stakeholderId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: {
      status: "ESCALATED",
      escalationNote: input.escalationNote,
      escalatedAt: input.at,
    },
    select: defectSelect,
  });
}

/** Staff close a case the client has confirmed. */
export async function closeDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  input: { at: Date },
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: { status: "CLOSED", closedAt: input.at },
    select: defectSelect,
  });
}

export async function softDeleteDefect(
  db: PrismaClient,
  organisationId: string,
  defectId: string,
  at: Date,
) {
  const owned = await findOwnedDefect(db, organisationId, defectId);
  if (!owned) {
    return null;
  }

  return db.defectCase.update({
    where: { id: defectId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
