import type { InspectionStatus, InspectionType, Prisma, PrismaClient } from "@prisma/client";

/**
 * Inspection repository.
 *
 * An inspection hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship.
 */

const inspectionSelect = {
  id: true,
  projectId: true,
  unitId: true,
  stakeholderId: true,
  inspectionType: true,
  status: true,
  scheduledFor: true,
  completedAt: true,
  inspectorUserId: true,
  inspectorName: true,
  findings: true,
  openSnags: true,
  clientConfirmedAt: true,
  clientConfirmedByUserId: true,
  clientRequestedReinspectionAt: true,
  reinspectionOfId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
  inspector: { select: { id: true, name: true, email: true } },
} satisfies Prisma.InspectionSelect;

export type InspectionRecord = Prisma.InspectionGetPayload<{ select: typeof inspectionSelect }>;

export function listInspectionsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.inspection.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    select: inspectionSelect,
  });
}

/** Portal view: the inspections tied to a client's own relationship. */
export function listInspectionsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.inspection.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    select: inspectionSelect,
  });
}

export function findOwnedInspection(
  db: PrismaClient,
  organisationId: string,
  inspectionId: string,
) {
  return db.inspection.findFirst({
    where: { id: inspectionId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: inspectionSelect,
  });
}

export interface InspectionCreateInput {
  projectId: string;
  unitId?: string | null;
  stakeholderId?: string | null;
  inspectionType: InspectionType;
  status: InspectionStatus;
  scheduledFor?: Date | null;
  completedAt?: Date | null;
  inspectorUserId?: string | null;
  inspectorName?: string | null;
  findings?: string | null;
  openSnags: number;
}

export function createInspection(db: PrismaClient, input: InspectionCreateInput) {
  return db.inspection.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      inspectionType: input.inspectionType,
      status: input.status,
      scheduledFor: input.scheduledFor ?? null,
      completedAt: input.completedAt ?? null,
      inspectorUserId: input.inspectorUserId ?? null,
      inspectorName: input.inspectorName ?? null,
      findings: input.findings ?? null,
      openSnags: input.openSnags,
    },
    select: inspectionSelect,
  });
}

export interface InspectionUpdateInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  inspectionType?: InspectionType;
  status?: InspectionStatus;
  scheduledFor?: Date | null;
  completedAt?: Date | null;
  inspectorUserId?: string | null;
  inspectorName?: string | null;
  findings?: string | null;
  openSnags?: number;
}

export async function updateInspection(
  db: PrismaClient,
  organisationId: string,
  inspectionId: string,
  data: InspectionUpdateInput,
) {
  const owned = await findOwnedInspection(db, organisationId, inspectionId);
  if (!owned) {
    return null;
  }

  return db.inspection.update({ where: { id: inspectionId }, data, select: inspectionSelect });
}

export async function softDeleteInspection(
  db: PrismaClient,
  organisationId: string,
  inspectionId: string,
  at: Date,
) {
  const owned = await findOwnedInspection(db, organisationId, inspectionId);
  if (!owned) {
    return null;
  }

  return db.inspection.update({
    where: { id: inspectionId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, inspectionType: true },
  });
}

/* ------------------------------------------------------------------ */
/* Portal participation                                                */
/* ------------------------------------------------------------------ */

/** Portal view: one of the client's own inspections, or `null`. */
export function findPortalInspection(
  db: PrismaClient,
  stakeholderId: string,
  inspectionId: string,
) {
  return db.inspection.findFirst({
    where: { id: inspectionId, stakeholderId, deletedAt: null },
    select: inspectionSelect,
  });
}

/** The client confirms the appointment. */
export async function confirmPortalInspection(
  db: PrismaClient,
  stakeholderId: string,
  inspectionId: string,
  input: { confirmedByUserId: string; at: Date },
) {
  const owned = await findPortalInspection(db, stakeholderId, inspectionId);
  if (!owned) {
    return null;
  }

  return db.inspection.update({
    where: { id: inspectionId },
    data: { clientConfirmedAt: input.at, clientConfirmedByUserId: input.confirmedByUserId },
    select: inspectionSelect,
  });
}

/** The client asks for the inspection to be carried out again. */
export async function requestPortalReinspection(
  db: PrismaClient,
  stakeholderId: string,
  inspectionId: string,
  input: { at: Date },
) {
  const owned = await findPortalInspection(db, stakeholderId, inspectionId);
  if (!owned) {
    return null;
  }

  return db.inspection.update({
    where: { id: inspectionId },
    data: { clientRequestedReinspectionAt: input.at },
    select: inspectionSelect,
  });
}

/** Schedule a fresh inspection that repeats an earlier one. */
export function createReinspection(
  db: PrismaClient,
  input: InspectionCreateInput & { reinspectionOfId: string },
) {
  return db.inspection.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      inspectionType: input.inspectionType,
      status: input.status,
      scheduledFor: input.scheduledFor ?? null,
      completedAt: input.completedAt ?? null,
      inspectorUserId: input.inspectorUserId ?? null,
      inspectorName: input.inspectorName ?? null,
      findings: input.findings ?? null,
      openSnags: input.openSnags,
      reinspectionOfId: input.reinspectionOfId,
    },
    select: inspectionSelect,
  });
}
