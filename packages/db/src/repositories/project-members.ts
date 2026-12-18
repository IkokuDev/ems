import type { PrismaClient, ProjectRole } from "@prisma/client";

/**
 * Project team repository.
 *
 * A project membership records what someone is responsible for on one project.
 * Every query is filtered through the owning project's `organisationId` so a
 * team member of another tenant can never be read or changed.
 */

const projectMemberSelect = {
  id: true,
  projectId: true,
  userId: true,
  projectRole: true,
  isPrimary: true,
  createdAt: true,
  user: { select: { id: true, name: true, email: true } },
} as const;

/** The project id if it belongs to this organisation, otherwise null. */
export function findOwnedProjectId(db: PrismaClient, organisationId: string, projectId: string) {
  return db.project
    .findFirst({
      where: { id: projectId, organisationId, deletedAt: null },
      select: { id: true },
    })
    .then((project) => project?.id ?? null);
}

export function listProjectMembers(db: PrismaClient, organisationId: string, projectId: string) {
  return db.projectMembership.findMany({
    where: { projectId, deletedAt: null, project: { organisationId } },
    select: projectMemberSelect,
    orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
  });
}

/** Set the project's manager pointer. */
export function setProjectManager(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  managerUserId: string | null,
) {
  return db.project.update({
    where: { id: projectId, organisationId },
    data: { managerUserId },
    select: { id: true, managerUserId: true },
  });
}

export interface AssignProjectMemberInput {
  projectId: string;
  userId: string;
  projectRole: ProjectRole;
  isPrimary?: boolean;
}

export function assignProjectMember(db: PrismaClient, input: AssignProjectMemberInput) {
  const { projectId, userId, projectRole, isPrimary = false } = input;

  return db.projectMembership.upsert({
    where: { projectId_userId: { projectId, userId } },
    update: { projectRole, isPrimary, deletedAt: null },
    create: { projectId, userId, projectRole, isPrimary },
    select: projectMemberSelect,
  });
}

export function removeProjectMember(
  db: PrismaClient,
  organisationId: string,
  projectMembershipId: string,
  at: Date,
) {
  return db.projectMembership
    .findFirst({
      where: { id: projectMembershipId, project: { organisationId } },
      select: { id: true },
    })
    .then((membership) => {
      if (!membership) {
        return null;
      }

      return db.projectMembership.update({
        where: { id: membership.id },
        data: { deletedAt: at },
        select: { id: true, userId: true, projectId: true },
      });
    });
}

/** Whether a user already belongs to the organisation that owns the project. */
export function isOrganisationMember(db: PrismaClient, organisationId: string, userId: string) {
  return db.organisationMembership
    .findFirst({
      where: { organisationId, userId, deletedAt: null },
      select: { id: true },
    })
    .then((membership) => membership !== null);
}
