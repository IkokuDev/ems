import type {
  AssetCategory,
  AssetStatus,
  BuildingStatus,
  PhaseStatus,
  Prisma,
  PrismaClient,
  UnitStatus,
  UnitType,
} from "@prisma/client";

/**
 * Delivery-structure repository.
 *
 * Phases, buildings, units, and assets all hang off a project, which is the
 * record that carries `organisationId`. Every read and write is therefore
 * filtered through the owning project's organisation, so a record belonging to
 * another tenant can never be reached even if its opaque id is known.
 */

const activeCount = { where: { deletedAt: null } } as const;

const phaseSelect = {
  id: true,
  projectId: true,
  name: true,
  code: true,
  description: true,
  sequence: true,
  status: true,
  startDate: true,
  targetCompletionDate: true,
  actualCompletionDate: true,
  createdAt: true,
  updatedAt: true,
  _count: { select: { buildings: activeCount } },
} satisfies Prisma.ProjectPhaseSelect;

const buildingSelect = {
  id: true,
  projectId: true,
  projectPhaseId: true,
  name: true,
  code: true,
  description: true,
  floors: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  phase: { select: { id: true, name: true } },
  _count: { select: { units: activeCount } },
} satisfies Prisma.BuildingSelect;

const unitSelect = {
  id: true,
  buildingId: true,
  name: true,
  unitType: true,
  status: true,
  bedrooms: true,
  bathrooms: true,
  floorArea: true,
  priceAmount: true,
  currency: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  building: { select: { id: true, name: true, projectId: true } },
} satisfies Prisma.UnitSelect;

const assetSelect = {
  id: true,
  projectId: true,
  buildingId: true,
  unitId: true,
  name: true,
  category: true,
  status: true,
  serialNumber: true,
  quantity: true,
  valueAmount: true,
  currency: true,
  acquiredOn: true,
  notes: true,
  createdAt: true,
  updatedAt: true,
  building: { select: { id: true, name: true } },
  unit: { select: { id: true, name: true } },
} satisfies Prisma.AssetSelect;

export type PhaseRecord = Prisma.ProjectPhaseGetPayload<{ select: typeof phaseSelect }>;
export type BuildingRecord = Prisma.BuildingGetPayload<{ select: typeof buildingSelect }>;
export type UnitRecord = Prisma.UnitGetPayload<{ select: typeof unitSelect }>;
export type AssetRecord = Prisma.AssetGetPayload<{ select: typeof assetSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks                                                    */
/* ------------------------------------------------------------------ */

export function findOwnedPhaseId(db: PrismaClient, organisationId: string, phaseId: string) {
  return db.projectPhase
    .findFirst({
      where: { id: phaseId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedBuildingId(db: PrismaClient, organisationId: string, buildingId: string) {
  return db.building
    .findFirst({
      where: { id: buildingId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedUnitId(db: PrismaClient, organisationId: string, unitId: string) {
  return db.unit
    .findFirst({
      where: {
        id: unitId,
        deletedAt: null,
        building: { deletedAt: null, project: { organisationId, deletedAt: null } },
      },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedAssetId(db: PrismaClient, organisationId: string, assetId: string) {
  return db.asset
    .findFirst({
      where: { id: assetId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

/** The building id if it belongs to this organisation's project, else null. */
export function findOwnedBuildingProject(
  db: PrismaClient,
  organisationId: string,
  buildingId: string,
) {
  return db.building
    .findFirst({
      where: { id: buildingId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true, projectId: true },
    })
    .then((row) => row ?? null);
}

/** The unit id and its project id if they belong to this organisation, else null. */
export function findOwnedUnitProject(db: PrismaClient, organisationId: string, unitId: string) {
  return db.unit
    .findFirst({
      where: {
        id: unitId,
        deletedAt: null,
        building: { deletedAt: null, project: { organisationId, deletedAt: null } },
      },
      select: { id: true, building: { select: { projectId: true } } },
    })
    .then((row) => (row ? { id: row.id, projectId: row.building.projectId } : null));
}

/** Full records, used when a patch must merge against the stored values. */
export function findOwnedPhase(db: PrismaClient, organisationId: string, phaseId: string) {
  return db.projectPhase.findFirst({
    where: { id: phaseId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: phaseSelect,
  });
}

export function findOwnedUnit(db: PrismaClient, organisationId: string, unitId: string) {
  return db.unit.findFirst({
    where: {
      id: unitId,
      deletedAt: null,
      building: { deletedAt: null, project: { organisationId, deletedAt: null } },
    },
    select: unitSelect,
  });
}

export function findOwnedAsset(db: PrismaClient, organisationId: string, assetId: string) {
  return db.asset.findFirst({
    where: { id: assetId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: assetSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function listPhases(db: PrismaClient, organisationId: string, projectId: string) {
  return db.projectPhase.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: phaseSelect,
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
  });
}

export function listBuildings(db: PrismaClient, organisationId: string, projectId: string) {
  return db.building.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: buildingSelect,
    orderBy: [{ createdAt: "asc" }],
  });
}

export function listUnits(db: PrismaClient, organisationId: string, projectId: string) {
  return db.unit.findMany({
    where: {
      deletedAt: null,
      building: { deletedAt: null, projectId, project: { organisationId, deletedAt: null } },
    },
    select: unitSelect,
    orderBy: [{ createdAt: "asc" }],
  });
}

export function listAssets(db: PrismaClient, organisationId: string, projectId: string) {
  return db.asset.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: assetSelect,
    orderBy: [{ createdAt: "asc" }],
  });
}

/* ------------------------------------------------------------------ */
/* Phases                                                              */
/* ------------------------------------------------------------------ */

export interface PhaseWriteInput {
  name: string;
  code?: string | null;
  description?: string | null;
  sequence?: number;
  status?: PhaseStatus;
  startDate?: Date | null;
  targetCompletionDate?: Date | null;
  actualCompletionDate?: Date | null;
}

export function createPhase(db: PrismaClient, projectId: string, input: PhaseWriteInput) {
  return db.projectPhase.create({
    data: { projectId, ...input },
    select: phaseSelect,
  });
}

export async function updatePhase(
  db: PrismaClient,
  organisationId: string,
  phaseId: string,
  data: Partial<PhaseWriteInput>,
) {
  const owned = await findOwnedPhaseId(db, organisationId, phaseId);
  if (!owned) {
    return null;
  }

  return db.projectPhase.update({ where: { id: phaseId }, data, select: phaseSelect });
}

export async function softDeletePhase(
  db: PrismaClient,
  organisationId: string,
  phaseId: string,
  at: Date,
) {
  const owned = await findOwnedPhaseId(db, organisationId, phaseId);
  if (!owned) {
    return null;
  }

  return db.projectPhase.update({
    where: { id: phaseId },
    data: { deletedAt: at },
    select: { id: true, name: true, projectId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

export interface BuildingWriteInput {
  projectPhaseId?: string | null;
  name: string;
  code?: string | null;
  description?: string | null;
  floors?: number | null;
  status?: BuildingStatus;
}

export function createBuilding(db: PrismaClient, projectId: string, input: BuildingWriteInput) {
  return db.building.create({
    data: { projectId, ...input },
    select: buildingSelect,
  });
}

export async function updateBuilding(
  db: PrismaClient,
  organisationId: string,
  buildingId: string,
  data: Partial<BuildingWriteInput>,
) {
  const owned = await findOwnedBuildingId(db, organisationId, buildingId);
  if (!owned) {
    return null;
  }

  return db.building.update({ where: { id: buildingId }, data, select: buildingSelect });
}

export async function softDeleteBuilding(
  db: PrismaClient,
  organisationId: string,
  buildingId: string,
  at: Date,
) {
  const owned = await findOwnedBuildingId(db, organisationId, buildingId);
  if (!owned) {
    return null;
  }

  return db.building.update({
    where: { id: buildingId },
    data: { deletedAt: at },
    select: { id: true, name: true, projectId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Units                                                               */
/* ------------------------------------------------------------------ */

export interface UnitWriteInput {
  name: string;
  unitType?: UnitType;
  status?: UnitStatus;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floorArea?: number | null;
  priceAmount?: number | null;
  currency?: string;
  notes?: string | null;
}

export function createUnit(db: PrismaClient, buildingId: string, input: UnitWriteInput) {
  return db.unit.create({
    data: { buildingId, ...input },
    select: unitSelect,
  });
}

export async function updateUnit(
  db: PrismaClient,
  organisationId: string,
  unitId: string,
  data: Partial<UnitWriteInput & { buildingId: string }>,
) {
  const owned = await findOwnedUnitId(db, organisationId, unitId);
  if (!owned) {
    return null;
  }

  return db.unit.update({ where: { id: unitId }, data, select: unitSelect });
}

export async function softDeleteUnit(
  db: PrismaClient,
  organisationId: string,
  unitId: string,
  at: Date,
) {
  const owned = await findOwnedUnitId(db, organisationId, unitId);
  if (!owned) {
    return null;
  }

  return db.unit.update({
    where: { id: unitId },
    data: { deletedAt: at },
    select: { id: true, name: true, buildingId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Assets                                                              */
/* ------------------------------------------------------------------ */

export interface AssetWriteInput {
  buildingId?: string | null;
  unitId?: string | null;
  name: string;
  category?: AssetCategory;
  status?: AssetStatus;
  serialNumber?: string | null;
  quantity?: number;
  valueAmount?: number | null;
  currency?: string;
  acquiredOn?: Date | null;
  notes?: string | null;
}

export function createAsset(db: PrismaClient, projectId: string, input: AssetWriteInput) {
  return db.asset.create({
    data: { projectId, ...input },
    select: assetSelect,
  });
}

export async function updateAsset(
  db: PrismaClient,
  organisationId: string,
  assetId: string,
  data: Partial<AssetWriteInput>,
) {
  const owned = await findOwnedAssetId(db, organisationId, assetId);
  if (!owned) {
    return null;
  }

  return db.asset.update({ where: { id: assetId }, data, select: assetSelect });
}

export async function softDeleteAsset(
  db: PrismaClient,
  organisationId: string,
  assetId: string,
  at: Date,
) {
  const owned = await findOwnedAssetId(db, organisationId, assetId);
  if (!owned) {
    return null;
  }

  return db.asset.update({
    where: { id: assetId },
    data: { deletedAt: at },
    select: { id: true, name: true, projectId: true },
  });
}

/* ------------------------------------------------------------------ */
/* Aggregated read                                                     */
/* ------------------------------------------------------------------ */

export interface ProjectStructure {
  phases: PhaseRecord[];
  buildings: BuildingRecord[];
  units: UnitRecord[];
  assets: AssetRecord[];
}

/**
 * Everything the structure screen needs, in one round trip. Callers must have
 * already confirmed the project belongs to the organisation.
 */
export async function projectStructure(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
): Promise<ProjectStructure> {
  const [phases, buildings, units, assets] = await Promise.all([
    listPhases(db, organisationId, projectId),
    listBuildings(db, organisationId, projectId),
    listUnits(db, organisationId, projectId),
    listAssets(db, organisationId, projectId),
  ]);

  return { phases, buildings, units, assets };
}
