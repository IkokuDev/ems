import type { EstateAssetCategory, EstateAssetStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Estate-asset repository: the register of shared, communal estate assets — the
 * road, the gate house, the borehole, the perimeter fence, the communal
 * generator — that no single household owns.
 *
 * A shared asset is told apart from a private unit by having no `unitId`. It is
 * held in common, so responsibility for it can pass to a residents' association
 * or a managing agent at management transfer. It hangs off a project, so every
 * staff read and write is filtered through the owning project's organisation.
 */

const estateAssetSelect = {
  id: true,
  projectId: true,
  buildingId: true,
  unitId: true,
  name: true,
  category: true,
  status: true,
  location: true,
  quantity: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  building: { select: { id: true, name: true } },
  unit: { select: { id: true, name: true } },
} satisfies Prisma.EstateAssetSelect;

export type EstateAssetRecord = Prisma.EstateAssetGetPayload<{ select: typeof estateAssetSelect }>;

export interface EstateAssetListFilter {
  status?: EstateAssetStatus;
}

/** Staff view: every live shared estate asset on one project. */
export function listEstateAssetsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: EstateAssetListFilter = {},
) {
  return db.estateAsset.findMany({
    where: {
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: estateAssetSelect,
  });
}

export function findOwnedEstateAsset(
  db: PrismaClient,
  organisationId: string,
  estateAssetId: string,
) {
  return db.estateAsset.findFirst({
    where: { id: estateAssetId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: estateAssetSelect,
  });
}

/** Portal view: the shared estate assets on a project — never a private unit's. */
export function listEstateAssetsForPortal(db: PrismaClient, projectId: string) {
  return db.estateAsset.findMany({
    where: { projectId, unitId: null, deletedAt: null },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: estateAssetSelect,
  });
}

export interface EstateAssetCreateInput {
  projectId: string;
  buildingId?: string | null;
  unitId?: string | null;
  name: string;
  category?: EstateAssetCategory;
  status?: EstateAssetStatus;
  location?: string | null;
  quantity?: number;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createEstateAsset(db: PrismaClient, input: EstateAssetCreateInput) {
  return db.estateAsset.create({
    data: {
      projectId: input.projectId,
      buildingId: input.buildingId ?? null,
      unitId: input.unitId ?? null,
      name: input.name,
      ...(input.category ? { category: input.category } : {}),
      ...(input.status ? { status: input.status } : {}),
      location: input.location ?? null,
      ...(input.quantity === undefined ? {} : { quantity: input.quantity }),
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: estateAssetSelect,
  });
}

export interface EstateAssetUpdateInput {
  buildingId?: string | null;
  unitId?: string | null;
  name?: string;
  category?: EstateAssetCategory;
  status?: EstateAssetStatus;
  location?: string | null;
  quantity?: number;
  notes?: string | null;
}

export async function updateEstateAsset(
  db: PrismaClient,
  organisationId: string,
  estateAssetId: string,
  data: EstateAssetUpdateInput,
) {
  const owned = await findOwnedEstateAsset(db, organisationId, estateAssetId);
  if (!owned) {
    return null;
  }

  return db.estateAsset.update({
    where: { id: estateAssetId },
    data,
    select: estateAssetSelect,
  });
}

export async function softDeleteEstateAsset(
  db: PrismaClient,
  organisationId: string,
  estateAssetId: string,
  at: Date,
) {
  const owned = await findOwnedEstateAsset(db, organisationId, estateAssetId);
  if (!owned) {
    return null;
  }

  return db.estateAsset.update({
    where: { id: estateAssetId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, name: true },
  });
}
