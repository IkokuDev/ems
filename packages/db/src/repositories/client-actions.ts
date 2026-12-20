import type {
  ClientActionStatus,
  ClientActionType,
  ClientVisibility,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Client action repository: the work a client is asked to do.
 *
 * An action carries `organisationId` directly, so staff reads are scoped in one
 * query. Staff see every action, internal ones included; the portal reads only
 * the CLIENT-marked actions through the caller's own stakeholder relationship.
 */

const clientActionSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  lifecycleId: true,
  type: true,
  title: true,
  description: true,
  dueDate: true,
  status: true,
  visibility: true,
  relatedEntityType: true,
  relatedEntityId: true,
  completedAt: true,
  completedByUserId: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  completedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientActionSelect;

export type ClientActionRecord = Prisma.ClientActionGetPayload<{
  select: typeof clientActionSelect;
}>;

export interface ClientActionListFilter {
  stakeholderId?: string;
  status?: ClientActionStatus;
}

/** Staff view: the live actions on one project, optionally narrowed. */
export function listClientActionsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ClientActionListFilter = {},
) {
  return db.clientAction.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: clientActionSelect,
  });
}

export function listClientActionsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.clientAction.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: clientActionSelect,
  });
}

/** Portal view: a client's own client-marked, non-cancelled actions. */
export function listClientActionsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.clientAction.findMany({
    where: {
      stakeholderId,
      projectId,
      deletedAt: null,
      visibility: "CLIENT",
      status: { not: "CANCELLED" },
    },
    orderBy: [{ dueDate: "asc" }, { createdAt: "asc" }],
    select: clientActionSelect,
  });
}

export function findOwnedClientAction(db: PrismaClient, organisationId: string, actionId: string) {
  return db.clientAction.findFirst({
    where: { id: actionId, organisationId, deletedAt: null },
    select: clientActionSelect,
  });
}

/** Portal view: a single of the client's own actions, or `null`. */
export function findPortalClientAction(db: PrismaClient, stakeholderId: string, actionId: string) {
  return db.clientAction.findFirst({
    where: {
      id: actionId,
      stakeholderId,
      deletedAt: null,
      visibility: "CLIENT",
      status: { not: "CANCELLED" },
    },
    select: clientActionSelect,
  });
}

export interface ClientActionCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId?: string | null;
  type?: ClientActionType;
  title: string;
  description?: string | null;
  dueDate?: Date | null;
  status?: ClientActionStatus;
  visibility?: ClientVisibility;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
  createdByUserId?: string | null;
}

export function createClientAction(db: PrismaClient, input: ClientActionCreateInput) {
  return db.clientAction.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      ...(input.type ? { type: input.type } : {}),
      title: input.title,
      description: input.description ?? null,
      dueDate: input.dueDate ?? null,
      ...(input.status ? { status: input.status } : {}),
      ...(input.visibility ? { visibility: input.visibility } : {}),
      relatedEntityType: input.relatedEntityType ?? null,
      relatedEntityId: input.relatedEntityId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: clientActionSelect,
  });
}

export interface ClientActionUpdateInput {
  type?: ClientActionType;
  title?: string;
  description?: string | null;
  dueDate?: Date | null;
  visibility?: ClientVisibility;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
}

export async function updateClientAction(
  db: PrismaClient,
  organisationId: string,
  actionId: string,
  data: ClientActionUpdateInput,
) {
  const owned = await findOwnedClientAction(db, organisationId, actionId);
  if (!owned) {
    return null;
  }

  return db.clientAction.update({ where: { id: actionId }, data, select: clientActionSelect });
}

export interface ClientActionStatusInput {
  status: ClientActionStatus;
  at: Date;
  byUserId: string;
}

/** Record an action as complete, stamping who finished it and when. */
export async function completeClientAction(
  db: PrismaClient,
  organisationId: string,
  actionId: string,
  input: { at: Date; byUserId: string },
) {
  const owned = await findOwnedClientAction(db, organisationId, actionId);
  if (!owned) {
    return null;
  }

  return db.clientAction.update({
    where: { id: actionId },
    data: { status: "COMPLETE", completedAt: input.at, completedByUserId: input.byUserId },
    select: clientActionSelect,
  });
}

/** Portal view: a client marking one of their own actions complete. */
export async function completePortalClientAction(
  db: PrismaClient,
  stakeholderId: string,
  actionId: string,
  input: { at: Date; byUserId: string },
) {
  const owned = await findPortalClientAction(db, stakeholderId, actionId);
  if (!owned) {
    return null;
  }

  return db.clientAction.update({
    where: { id: actionId },
    data: { status: "COMPLETE", completedAt: input.at, completedByUserId: input.byUserId },
    select: clientActionSelect,
  });
}

export async function setClientActionStatus(
  db: PrismaClient,
  organisationId: string,
  actionId: string,
  input: ClientActionStatusInput,
) {
  const owned = await findOwnedClientAction(db, organisationId, actionId);
  if (!owned) {
    return null;
  }

  return db.clientAction.update({
    where: { id: actionId },
    data: {
      status: input.status,
      ...(input.status === "COMPLETE"
        ? { completedAt: input.at, completedByUserId: input.byUserId }
        : {}),
    },
    select: clientActionSelect,
  });
}

export async function softDeleteClientAction(
  db: PrismaClient,
  organisationId: string,
  actionId: string,
  at: Date,
) {
  const owned = await findOwnedClientAction(db, organisationId, actionId);
  if (!owned) {
    return null;
  }

  return db.clientAction.update({
    where: { id: actionId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
