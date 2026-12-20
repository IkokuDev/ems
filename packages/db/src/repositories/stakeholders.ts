import type {
  OccupancyStatus,
  Prisma,
  PrismaClient,
  StakeholderRelationship,
} from "@prisma/client";

/**
 * Stakeholder repository: the organisation's client register.
 *
 * A stakeholder carries `organisationId` directly, so the whole register is
 * readable in one scoped query, and `projectId`, so it is also scoped through
 * the owning project. Portal access is not the relationship: it is granted
 * explicitly — linking the person's user account and stamping the moment — and
 * the portal reads access from those two columns.
 */

const stakeholderSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  unitId: true,
  userId: true,
  name: true,
  email: true,
  phone: true,
  relationship: true,
  occupancyStatus: true,
  notes: true,
  accessGrantedAt: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true, currency: true } },
  unit: { select: { id: true, name: true } },
  user: { select: { id: true, name: true, email: true } },
} satisfies Prisma.StakeholderSelect;

export type StakeholderRecord = Prisma.StakeholderGetPayload<{ select: typeof stakeholderSelect }>;

export interface StakeholderListFilter {
  projectId?: string;
}

/** Every live stakeholder across the organisation, newest relationship first. */
export function listStakeholdersForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: StakeholderListFilter = {},
) {
  return db.stakeholder.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: stakeholderSelect,
  });
}

/** The live stakeholders on one project. */
export function listStakeholdersForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.stakeholder.findMany({
    where: { organisationId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "asc" }],
    select: stakeholderSelect,
  });
}

export function findOwnedStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.stakeholder.findFirst({
    where: { id: stakeholderId, organisationId, deletedAt: null },
    select: stakeholderSelect,
  });
}

/** Match a relationship by email so an invitation can be tied to it. */
export function findStakeholdersByEmail(db: PrismaClient, organisationId: string, email: string) {
  return db.stakeholder.findMany({
    where: { organisationId, email, deletedAt: null },
    select: { id: true, userId: true },
  });
}

export interface StakeholderCreateInput {
  organisationId: string;
  projectId: string;
  unitId?: string | null;
  name: string;
  email: string;
  phone?: string | null;
  relationship: StakeholderRelationship;
  occupancyStatus?: OccupancyStatus | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createStakeholder(db: PrismaClient, input: StakeholderCreateInput) {
  return db.stakeholder.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      name: input.name,
      email: input.email,
      phone: input.phone ?? null,
      relationship: input.relationship,
      occupancyStatus: input.occupancyStatus ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: stakeholderSelect,
  });
}

export interface StakeholderUpdateInput {
  name?: string;
  email?: string;
  phone?: string | null;
  relationship?: StakeholderRelationship;
  occupancyStatus?: OccupancyStatus | null;
  unitId?: string | null;
  notes?: string | null;
}

export async function updateStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
  data: StakeholderUpdateInput,
) {
  const owned = await findOwnedStakeholder(db, organisationId, stakeholderId);
  if (!owned) {
    return null;
  }

  return db.stakeholder.update({ where: { id: stakeholderId }, data, select: stakeholderSelect });
}

export async function softDeleteStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
  at: Date,
) {
  const owned = await findOwnedStakeholder(db, organisationId, stakeholderId);
  if (!owned) {
    return null;
  }

  return db.stakeholder.update({
    where: { id: stakeholderId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, name: true },
  });
}

/** Link a user account to the relationship and stamp the moment access began. */
export async function grantStakeholderAccess(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
  userId: string,
  at: Date,
) {
  const owned = await findOwnedStakeholder(db, organisationId, stakeholderId);
  if (!owned) {
    return null;
  }

  return db.stakeholder.update({
    where: { id: stakeholderId },
    data: { userId, accessGrantedAt: at },
    select: stakeholderSelect,
  });
}

/** Withdraw portal access, keeping the relationship itself intact. */
export async function revokeStakeholderAccess(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  const owned = await findOwnedStakeholder(db, organisationId, stakeholderId);
  if (!owned) {
    return null;
  }

  return db.stakeholder.update({
    where: { id: stakeholderId },
    data: { userId: null, accessGrantedAt: null },
    select: stakeholderSelect,
  });
}

/**
 * The relationships that grant a signed-in user portal access: linked to their
 * account, access granted, and neither the organisation nor the project
 * archived. This is the whole of a client's portal scope.
 */
const portalStakeholderSelect = {
  id: true,
  projectId: true,
  unitId: true,
  name: true,
  email: true,
  relationship: true,
  accessGrantedAt: true,
  project: {
    select: {
      id: true,
      name: true,
      code: true,
      status: true,
      health: true,
      city: true,
      region: true,
      country: true,
      currency: true,
      targetCompletionDate: true,
    },
  },
  unit: { select: { id: true, name: true, unitType: true, status: true } },
} satisfies Prisma.StakeholderSelect;

export type PortalStakeholderRecord = Prisma.StakeholderGetPayload<{
  select: typeof portalStakeholderSelect;
}>;

export function listPortalStakeholdersForUser(db: PrismaClient, userId: string) {
  return db.stakeholder.findMany({
    where: {
      userId,
      deletedAt: null,
      accessGrantedAt: { not: null },
      organisation: { deletedAt: null },
      project: { deletedAt: null },
    },
    orderBy: [{ createdAt: "asc" }],
    select: portalStakeholderSelect,
  });
}

/**
 * The relationship that grants a user access to one project, or `null`. The
 * portal resolves every project request through this, so a project the client
 * has no relationship with is indistinguishable from one that does not exist.
 */
export function findPortalStakeholderForUser(db: PrismaClient, userId: string, projectId: string) {
  return db.stakeholder.findFirst({
    where: {
      userId,
      projectId,
      deletedAt: null,
      accessGrantedAt: { not: null },
      organisation: { deletedAt: null },
      project: { deletedAt: null },
    },
    select: portalStakeholderSelect,
  });
}
