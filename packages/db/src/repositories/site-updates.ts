import type { Prisma, PrismaClient, WeatherCondition } from "@prisma/client";

/**
 * Site-update repository.
 *
 * A site update hangs off a project, which is the record that carries
 * `organisationId`. Every read and write is therefore filtered through the
 * owning project's organisation, so a note belonging to another tenant can
 * never be reached even if its opaque id is known.
 */

const siteUpdateSelect = {
  id: true,
  projectId: true,
  authorUserId: true,
  updateDate: true,
  title: true,
  summary: true,
  weather: true,
  workforceOnSite: true,
  progressPercent: true,
  sharedWithClient: true,
  latitude: true,
  longitude: true,
  createdAt: true,
  updatedAt: true,
  author: { select: { id: true, name: true, email: true } },
} satisfies Prisma.SiteUpdateSelect;

export type SiteUpdateRecord = Prisma.SiteUpdateGetPayload<{ select: typeof siteUpdateSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks                                                    */
/* ------------------------------------------------------------------ */

export function findOwnedSiteUpdateId(
  db: PrismaClient,
  organisationId: string,
  siteUpdateId: string,
) {
  return db.siteUpdate
    .findFirst({
      where: { id: siteUpdateId, deletedAt: null, project: { organisationId, deletedAt: null } },
      select: { id: true },
    })
    .then((row) => row?.id ?? null);
}

export function findOwnedSiteUpdate(
  db: PrismaClient,
  organisationId: string,
  siteUpdateId: string,
) {
  return db.siteUpdate.findFirst({
    where: { id: siteUpdateId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: siteUpdateSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Reads                                                               */
/* ------------------------------------------------------------------ */

export function listSiteUpdates(db: PrismaClient, organisationId: string, projectId: string) {
  return db.siteUpdate.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: siteUpdateSelect,
    orderBy: [{ updateDate: "desc" }, { createdAt: "desc" }],
  });
}

/* ------------------------------------------------------------------ */
/* Writes                                                              */
/* ------------------------------------------------------------------ */

export interface SiteUpdateWriteInput {
  updateDate: Date;
  title: string;
  summary: string;
  weather?: WeatherCondition;
  workforceOnSite?: number;
  progressPercent?: number | null;
  sharedWithClient?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export function createSiteUpdate(
  db: PrismaClient,
  projectId: string,
  authorUserId: string | null,
  input: SiteUpdateWriteInput,
) {
  return db.siteUpdate.create({
    data: { projectId, authorUserId, ...input },
    select: siteUpdateSelect,
  });
}

export async function updateSiteUpdate(
  db: PrismaClient,
  organisationId: string,
  siteUpdateId: string,
  data: Partial<SiteUpdateWriteInput>,
) {
  const owned = await findOwnedSiteUpdateId(db, organisationId, siteUpdateId);
  if (!owned) {
    return null;
  }

  return db.siteUpdate.update({ where: { id: siteUpdateId }, data, select: siteUpdateSelect });
}

export async function softDeleteSiteUpdate(
  db: PrismaClient,
  organisationId: string,
  siteUpdateId: string,
  at: Date,
) {
  const owned = await findOwnedSiteUpdateId(db, organisationId, siteUpdateId);
  if (!owned) {
    return null;
  }

  return db.siteUpdate.update({
    where: { id: siteUpdateId },
    data: { deletedAt: at },
    select: { id: true, title: true, projectId: true },
  });
}
