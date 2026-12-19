import type { HandoverStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Handover item repository: the ordered checklist a client is taken through.
 *
 * A handover item hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship, or the project's untied
 * checklist.
 */

const handoverItemSelect = {
  id: true,
  projectId: true,
  stakeholderId: true,
  label: true,
  owner: true,
  status: true,
  sequence: true,
  completedAt: true,
  createdAt: true,
  updatedAt: true,
  stakeholder: { select: { id: true, name: true } },
} satisfies Prisma.HandoverItemSelect;

export type HandoverItemRecord = Prisma.HandoverItemGetPayload<{
  select: typeof handoverItemSelect;
}>;

export function listHandoverItemsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.handoverItem.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
    select: handoverItemSelect,
  });
}

/** Portal view: the checklist tied to a client's own relationship. */
export function listHandoverItemsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.handoverItem.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
    select: handoverItemSelect,
  });
}

export function findOwnedHandoverItem(
  db: PrismaClient,
  organisationId: string,
  handoverItemId: string,
) {
  return db.handoverItem.findFirst({
    where: {
      id: handoverItemId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
    },
    select: handoverItemSelect,
  });
}

export interface HandoverItemCreateInput {
  projectId: string;
  stakeholderId?: string | null;
  label: string;
  owner?: string | null;
  status: HandoverStatus;
  sequence?: number;
  completedAt?: Date | null;
}

export function createHandoverItem(db: PrismaClient, input: HandoverItemCreateInput) {
  return db.handoverItem.create({
    data: {
      projectId: input.projectId,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      owner: input.owner ?? null,
      status: input.status,
      sequence: input.sequence ?? 1,
      completedAt: input.completedAt ?? null,
    },
    select: handoverItemSelect,
  });
}

export interface HandoverItemUpdateInput {
  stakeholderId?: string | null;
  label?: string;
  owner?: string | null;
  status?: HandoverStatus;
  sequence?: number;
  completedAt?: Date | null;
}

export async function updateHandoverItem(
  db: PrismaClient,
  organisationId: string,
  handoverItemId: string,
  data: HandoverItemUpdateInput,
) {
  const owned = await findOwnedHandoverItem(db, organisationId, handoverItemId);
  if (!owned) {
    return null;
  }

  return db.handoverItem.update({
    where: { id: handoverItemId },
    data,
    select: handoverItemSelect,
  });
}

export async function softDeleteHandoverItem(
  db: PrismaClient,
  organisationId: string,
  handoverItemId: string,
  at: Date,
) {
  const owned = await findOwnedHandoverItem(db, organisationId, handoverItemId);
  if (!owned) {
    return null;
  }

  return db.handoverItem.update({
    where: { id: handoverItemId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, label: true },
  });
}
