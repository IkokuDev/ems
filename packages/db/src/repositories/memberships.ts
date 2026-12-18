import type { MembershipRole, PrismaClient } from "@prisma/client";

/**
 * Organisation membership (staff directory) repository.
 *
 * Every function is scoped by `organisationId`, which the API resolves from the
 * caller's own membership before it is passed here. A membership row is the
 * link between a person and the tenant; removing it is a soft delete so the
 * audit history stays readable.
 */

const memberUserSelect = {
  select: { id: true, email: true, name: true, lastSignedInAt: true },
} as const;

export function listMemberships(db: PrismaClient, organisationId: string) {
  return db.organisationMembership.findMany({
    where: { organisationId, deletedAt: null },
    include: { user: memberUserSelect },
    orderBy: [{ createdAt: "asc" }],
  });
}

export function findMembershipById(db: PrismaClient, organisationId: string, membershipId: string) {
  return db.organisationMembership.findFirst({
    where: { id: membershipId, organisationId, deletedAt: null },
    include: { user: memberUserSelect },
  });
}

export function findMembershipForUser(db: PrismaClient, organisationId: string, userId: string) {
  return db.organisationMembership.findFirst({
    where: { organisationId, userId, deletedAt: null },
    include: { user: memberUserSelect },
  });
}

/**
 * Resolve the organisations a caller belongs to. Used to build the auth
 * context: the API never accepts an organisation id without checking it
 * against this list.
 */
export function listMembershipsForUser(db: PrismaClient, userId: string) {
  return db.organisationMembership.findMany({
    where: { userId, deletedAt: null, organisation: { deletedAt: null } },
    select: {
      id: true,
      role: true,
      organisation: { select: { id: true, name: true, slug: true } },
    },
    orderBy: [{ createdAt: "asc" }],
  });
}

export function countOwners(db: PrismaClient, organisationId: string) {
  return db.organisationMembership.count({
    where: { organisationId, role: "OWNER", deletedAt: null },
  });
}

export interface UpsertMembershipInput {
  organisationId: string;
  userId: string;
  role: MembershipRole;
  jobTitle?: string | null;
}

/**
 * Add a member or restore a previously removed one. The unique key is
 * `(organisationId, userId)`, so an existing soft-deleted row is revived
 * rather than duplicated.
 */
export function upsertMembership(db: PrismaClient, input: UpsertMembershipInput) {
  const { organisationId, userId, role, jobTitle } = input;

  return db.organisationMembership.upsert({
    where: { organisationId_userId: { organisationId, userId } },
    update: { role, jobTitle: jobTitle ?? null, deletedAt: null },
    create: { organisationId, userId, role, jobTitle: jobTitle ?? null },
    include: { user: memberUserSelect },
  });
}

export function updateMembershipRole(
  db: PrismaClient,
  organisationId: string,
  membershipId: string,
  role: MembershipRole,
  jobTitle?: string | null,
) {
  return db.organisationMembership.update({
    where: { id: membershipId, organisationId },
    data: jobTitle === undefined ? { role } : { role, jobTitle },
    include: { user: memberUserSelect },
  });
}

export function softDeleteMembership(
  db: PrismaClient,
  organisationId: string,
  membershipId: string,
  at: Date,
) {
  return db.organisationMembership.update({
    where: { id: membershipId, organisationId },
    data: { deletedAt: at },
    include: { user: memberUserSelect },
  });
}
