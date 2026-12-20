import type {
  EstateAnnouncementCategory,
  EstateAnnouncementStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Estate-announcement repository: the notices an estate publishes to everyone
 * who lives in or holds an interest in it — a utility outage, a maintenance
 * window, a security notice, an event, a fee reminder.
 *
 * An announcement is drafted and then published; only a published notice is
 * visible to residents. It carries `organisationId` directly and hangs off a
 * project, so every staff read and write is filtered through both.
 */

const estateAnnouncementSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  title: true,
  body: true,
  category: true,
  status: true,
  publishedAt: true,
  publishedByUserId: true,
  archivedAt: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  publishedBy: { select: { id: true, name: true } },
} satisfies Prisma.EstateAnnouncementSelect;

export type EstateAnnouncementRecord = Prisma.EstateAnnouncementGetPayload<{
  select: typeof estateAnnouncementSelect;
}>;

export interface EstateAnnouncementListFilter {
  status?: EstateAnnouncementStatus;
}

/** Staff view: every live announcement on one project. */
export function listEstateAnnouncementsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: EstateAnnouncementListFilter = {},
) {
  return db.estateAnnouncement.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: estateAnnouncementSelect,
  });
}

/** Portal view: published announcements on a project, newest first. */
export function listEstateAnnouncementsForPortal(db: PrismaClient, projectId: string) {
  return db.estateAnnouncement.findMany({
    where: { projectId, status: "PUBLISHED", deletedAt: null },
    orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
    select: estateAnnouncementSelect,
  });
}

export function findOwnedEstateAnnouncement(
  db: PrismaClient,
  organisationId: string,
  announcementId: string,
) {
  return db.estateAnnouncement.findFirst({
    where: {
      id: announcementId,
      deletedAt: null,
      organisationId,
      project: { organisationId, deletedAt: null },
    },
    select: estateAnnouncementSelect,
  });
}

export interface EstateAnnouncementCreateInput {
  organisationId: string;
  projectId: string;
  title: string;
  body: string;
  category?: EstateAnnouncementCategory;
  status?: EstateAnnouncementStatus;
  createdByUserId?: string | null;
}

export function createEstateAnnouncement(db: PrismaClient, input: EstateAnnouncementCreateInput) {
  return db.estateAnnouncement.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      title: input.title,
      body: input.body,
      ...(input.category ? { category: input.category } : {}),
      ...(input.status ? { status: input.status } : {}),
      createdByUserId: input.createdByUserId ?? null,
    },
    select: estateAnnouncementSelect,
  });
}

export interface EstateAnnouncementUpdateInput {
  title?: string;
  body?: string;
  category?: EstateAnnouncementCategory;
}

export async function updateEstateAnnouncement(
  db: PrismaClient,
  organisationId: string,
  announcementId: string,
  data: EstateAnnouncementUpdateInput,
) {
  const owned = await findOwnedEstateAnnouncement(db, organisationId, announcementId);
  if (!owned) {
    return null;
  }

  return db.estateAnnouncement.update({
    where: { id: announcementId },
    data,
    select: estateAnnouncementSelect,
  });
}

/** Publish a draft notice and stamp who published it and when. */
export async function publishEstateAnnouncement(
  db: PrismaClient,
  organisationId: string,
  announcementId: string,
  input: { publishedByUserId: string; at: Date },
) {
  const owned = await findOwnedEstateAnnouncement(db, organisationId, announcementId);
  if (!owned) {
    return null;
  }

  return db.estateAnnouncement.update({
    where: { id: announcementId },
    data: {
      status: "PUBLISHED",
      publishedByUserId: input.publishedByUserId,
      publishedAt: input.at,
    },
    select: estateAnnouncementSelect,
  });
}

/** Archive a published notice so it no longer shows to residents. */
export async function archiveEstateAnnouncement(
  db: PrismaClient,
  organisationId: string,
  announcementId: string,
  input: { at: Date },
) {
  const owned = await findOwnedEstateAnnouncement(db, organisationId, announcementId);
  if (!owned) {
    return null;
  }

  return db.estateAnnouncement.update({
    where: { id: announcementId },
    data: { status: "ARCHIVED", archivedAt: input.at },
    select: estateAnnouncementSelect,
  });
}

export async function softDeleteEstateAnnouncement(
  db: PrismaClient,
  organisationId: string,
  announcementId: string,
  at: Date,
) {
  const owned = await findOwnedEstateAnnouncement(db, organisationId, announcementId);
  if (!owned) {
    return null;
  }

  return db.estateAnnouncement.update({
    where: { id: announcementId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
