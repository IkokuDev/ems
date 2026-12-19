import type { ClientIssueCategory, ClientIssueStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Client issue repository: questions, requests, defects, and complaints raised
 * through the portal.
 *
 * An issue hangs off a project (the record that carries `organisationId`), so
 * every staff read and write is filtered through the owning project's
 * organisation. The portal reads the same rows through the caller's own
 * stakeholder relationship, so a client only ever sees their own issues.
 */

const clientIssueSelect = {
  id: true,
  projectId: true,
  stakeholderId: true,
  authorUserId: true,
  title: true,
  body: true,
  category: true,
  status: true,
  response: true,
  respondedByUserId: true,
  respondedAt: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true, email: true } },
  respondedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientIssueSelect;

export type ClientIssueRecord = Prisma.ClientIssueGetPayload<{ select: typeof clientIssueSelect }>;

/** Staff view: every live issue on one project. */
export function listClientIssuesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.clientIssue.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ createdAt: "desc" }],
    select: clientIssueSelect,
  });
}

/** Staff view: every live issue raised by one stakeholder. */
export function listClientIssuesForStakeholder(db: PrismaClient, stakeholderId: string) {
  return db.clientIssue.findMany({
    where: { stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: clientIssueSelect,
  });
}

/** Portal view: a client's own issues on one project. */
export function listClientIssuesForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.clientIssue.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: clientIssueSelect,
  });
}

export function findOwnedClientIssue(db: PrismaClient, organisationId: string, issueId: string) {
  return db.clientIssue.findFirst({
    where: { id: issueId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: clientIssueSelect,
  });
}

export interface ClientIssueCreateInput {
  projectId: string;
  stakeholderId: string;
  authorUserId?: string | null;
  title: string;
  body?: string | null;
  category: ClientIssueCategory;
  status?: ClientIssueStatus;
}

export function createClientIssue(db: PrismaClient, input: ClientIssueCreateInput) {
  return db.clientIssue.create({
    data: {
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      authorUserId: input.authorUserId ?? null,
      title: input.title,
      body: input.body ?? null,
      category: input.category,
      status: input.status ?? "OPEN",
    },
    select: clientIssueSelect,
  });
}

export interface ClientIssueUpdateInput {
  title?: string;
  body?: string | null;
  category?: ClientIssueCategory;
  status?: ClientIssueStatus;
}

export async function updateClientIssue(
  db: PrismaClient,
  organisationId: string,
  issueId: string,
  data: ClientIssueUpdateInput,
) {
  const owned = await findOwnedClientIssue(db, organisationId, issueId);
  if (!owned) {
    return null;
  }

  return db.clientIssue.update({ where: { id: issueId }, data, select: clientIssueSelect });
}

export interface ClientIssueResponseInput {
  response: string;
  status: ClientIssueStatus;
  respondedByUserId: string;
  at: Date;
}

/** Record the organisation's answer to an issue and the status it leaves it in. */
export async function respondToClientIssue(
  db: PrismaClient,
  organisationId: string,
  issueId: string,
  input: ClientIssueResponseInput,
) {
  const owned = await findOwnedClientIssue(db, organisationId, issueId);
  if (!owned) {
    return null;
  }

  return db.clientIssue.update({
    where: { id: issueId },
    data: {
      response: input.response,
      status: input.status,
      respondedByUserId: input.respondedByUserId,
      respondedAt: input.at,
    },
    select: clientIssueSelect,
  });
}

export async function softDeleteClientIssue(
  db: PrismaClient,
  organisationId: string,
  issueId: string,
  at: Date,
) {
  const owned = await findOwnedClientIssue(db, organisationId, issueId);
  if (!owned) {
    return null;
  }

  return db.clientIssue.update({
    where: { id: issueId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
