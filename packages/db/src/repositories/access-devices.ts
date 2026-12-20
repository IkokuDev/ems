import type { AccessDeviceKind, Prisma, PrismaClient } from "@prisma/client";

/**
 * Access-device repository: the keys, fobs, cards, and codes issued to a client
 * on handover, and the record of their return.
 *
 * A device hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship, so a client only ever sees
 * the devices issued to them.
 */

const accessDeviceSelect = {
  id: true,
  projectId: true,
  unitId: true,
  stakeholderId: true,
  label: true,
  kind: true,
  reference: true,
  issuedAt: true,
  issuedByUserId: true,
  returnedAt: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
  issuedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.AccessDeviceRecordSelect;

export type AccessDeviceRecordRecord = Prisma.AccessDeviceRecordGetPayload<{
  select: typeof accessDeviceSelect;
}>;

/** Staff view: every live device on one project. */
export function listAccessDevicesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.accessDeviceRecord.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ createdAt: "asc" }],
    select: accessDeviceSelect,
  });
}

/** Portal view: the devices tied to a client's own relationship. */
export function listAccessDevicesForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.accessDeviceRecord.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "asc" }],
    select: accessDeviceSelect,
  });
}

export function findOwnedAccessDevice(
  db: PrismaClient,
  organisationId: string,
  accessDeviceId: string,
) {
  return db.accessDeviceRecord.findFirst({
    where: { id: accessDeviceId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: accessDeviceSelect,
  });
}

export interface AccessDeviceCreateInput {
  projectId: string;
  unitId?: string | null;
  stakeholderId?: string | null;
  label: string;
  kind?: AccessDeviceKind;
  reference?: string | null;
  issuedAt?: Date | null;
  issuedByUserId?: string | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createAccessDevice(db: PrismaClient, input: AccessDeviceCreateInput) {
  return db.accessDeviceRecord.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      ...(input.kind ? { kind: input.kind } : {}),
      reference: input.reference ?? null,
      issuedAt: input.issuedAt ?? null,
      issuedByUserId: input.issuedByUserId ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: accessDeviceSelect,
  });
}

export interface AccessDeviceUpdateInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  label?: string;
  kind?: AccessDeviceKind;
  reference?: string | null;
  notes?: string | null;
}

export async function updateAccessDevice(
  db: PrismaClient,
  organisationId: string,
  accessDeviceId: string,
  data: AccessDeviceUpdateInput,
) {
  const owned = await findOwnedAccessDevice(db, organisationId, accessDeviceId);
  if (!owned) {
    return null;
  }

  return db.accessDeviceRecord.update({
    where: { id: accessDeviceId },
    data,
    select: accessDeviceSelect,
  });
}

/** Stamp the issue of a device and who handed it over. */
export async function issueAccessDevice(
  db: PrismaClient,
  organisationId: string,
  accessDeviceId: string,
  input: { issuedByUserId: string; at: Date },
) {
  const owned = await findOwnedAccessDevice(db, organisationId, accessDeviceId);
  if (!owned) {
    return null;
  }

  return db.accessDeviceRecord.update({
    where: { id: accessDeviceId },
    data: { issuedAt: input.at, issuedByUserId: input.issuedByUserId },
    select: accessDeviceSelect,
  });
}

/** Stamp the return of a device. */
export async function returnAccessDevice(
  db: PrismaClient,
  organisationId: string,
  accessDeviceId: string,
  input: { at: Date },
) {
  const owned = await findOwnedAccessDevice(db, organisationId, accessDeviceId);
  if (!owned) {
    return null;
  }

  return db.accessDeviceRecord.update({
    where: { id: accessDeviceId },
    data: { returnedAt: input.at },
    select: accessDeviceSelect,
  });
}

export async function softDeleteAccessDevice(
  db: PrismaClient,
  organisationId: string,
  accessDeviceId: string,
  at: Date,
) {
  const owned = await findOwnedAccessDevice(db, organisationId, accessDeviceId);
  if (!owned) {
    return null;
  }

  return db.accessDeviceRecord.update({
    where: { id: accessDeviceId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, label: true },
  });
}
