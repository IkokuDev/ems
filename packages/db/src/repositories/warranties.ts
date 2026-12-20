import type { Prisma, PrismaClient, WarrantyKind } from "@prisma/client";

/**
 * Warranty-period repository: the defects-liability or warranty cover recorded
 * against a unit (or a whole project), the reference a defect case is reported
 * against.
 *
 * A period hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship.
 */

const warrantySelect = {
  id: true,
  projectId: true,
  unitId: true,
  stakeholderId: true,
  label: true,
  kind: true,
  startDate: true,
  endDate: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
} satisfies Prisma.WarrantyPeriodSelect;

export type WarrantyPeriodRecord = Prisma.WarrantyPeriodGetPayload<{
  select: typeof warrantySelect;
}>;

/** Staff view: every live warranty period on one project. */
export function listWarrantiesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.warrantyPeriod.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    select: warrantySelect,
  });
}

/** Portal view: the warranty periods tied to a client's own relationship. */
export function listWarrantiesForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.warrantyPeriod.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ startDate: "asc" }, { createdAt: "asc" }],
    select: warrantySelect,
  });
}

export function findOwnedWarranty(db: PrismaClient, organisationId: string, warrantyId: string) {
  return db.warrantyPeriod.findFirst({
    where: { id: warrantyId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: warrantySelect,
  });
}

export interface WarrantyCreateInput {
  projectId: string;
  unitId?: string | null;
  stakeholderId?: string | null;
  label: string;
  kind?: WarrantyKind;
  startDate?: Date | null;
  endDate?: Date | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createWarranty(db: PrismaClient, input: WarrantyCreateInput) {
  return db.warrantyPeriod.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      ...(input.kind ? { kind: input.kind } : {}),
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: warrantySelect,
  });
}

export interface WarrantyUpdateInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  label?: string;
  kind?: WarrantyKind;
  startDate?: Date | null;
  endDate?: Date | null;
  notes?: string | null;
}

export async function updateWarranty(
  db: PrismaClient,
  organisationId: string,
  warrantyId: string,
  data: WarrantyUpdateInput,
) {
  const owned = await findOwnedWarranty(db, organisationId, warrantyId);
  if (!owned) {
    return null;
  }

  return db.warrantyPeriod.update({
    where: { id: warrantyId },
    data,
    select: warrantySelect,
  });
}

export async function softDeleteWarranty(
  db: PrismaClient,
  organisationId: string,
  warrantyId: string,
  at: Date,
) {
  const owned = await findOwnedWarranty(db, organisationId, warrantyId);
  if (!owned) {
    return null;
  }

  return db.warrantyPeriod.update({
    where: { id: warrantyId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, label: true },
  });
}
