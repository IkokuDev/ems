import type {
  ClientLifecycleStage,
  Prisma,
  PrismaClient,
  SiteVisitStatus,
  SiteVisitType,
} from "@prisma/client";

/**
 * Site visit repository: an in-person or remote viewing of a project, unit, or
 * plot.
 *
 * A visit carries `organisationId` directly and always belongs to a project, so
 * staff reads are scoped in one query. It may be linked to an enquiry, a
 * stakeholder relationship, or a single unit, but none of those are required —
 * a first visit can be recorded before the client relationship exists. Both a
 * physical visit and a diaspora video walkthrough are the same record with a
 * different `type`.
 */

const siteVisitSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  enquiryId: true,
  stakeholderId: true,
  lifecycleId: true,
  unitId: true,
  buildingId: true,
  projectPhaseId: true,
  plotReference: true,
  type: true,
  status: true,
  requestedDate: true,
  confirmedDate: true,
  attendees: true,
  assignedToUserId: true,
  meetingLink: true,
  clientQuestions: true,
  followUpAction: true,
  outcome: true,
  nextStage: true,
  notes: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  unit: { select: { id: true, name: true, unitType: true } },
  building: { select: { id: true, name: true, code: true } },
  phase: { select: { id: true, name: true, code: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
} satisfies Prisma.SiteVisitSelect;

export type SiteVisitRecord = Prisma.SiteVisitGetPayload<{ select: typeof siteVisitSelect }>;

export interface SiteVisitListFilter {
  projectId?: string;
  status?: SiteVisitStatus;
  type?: SiteVisitType;
  enquiryId?: string;
}

export function listSiteVisitsForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: SiteVisitListFilter = {},
) {
  return db.siteVisit.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.enquiryId ? { enquiryId: filter.enquiryId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: siteVisitSelect,
  });
}

export function listSiteVisitsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: SiteVisitListFilter = {},
) {
  return db.siteVisit.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.type ? { type: filter.type } : {}),
      ...(filter.enquiryId ? { enquiryId: filter.enquiryId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: siteVisitSelect,
  });
}

export function findOwnedSiteVisit(db: PrismaClient, organisationId: string, visitId: string) {
  return db.siteVisit.findFirst({
    where: { id: visitId, organisationId, deletedAt: null },
    select: siteVisitSelect,
  });
}

export interface SiteVisitCreateInput {
  organisationId: string;
  projectId: string;
  enquiryId?: string | null;
  stakeholderId?: string | null;
  lifecycleId?: string | null;
  unitId?: string | null;
  buildingId?: string | null;
  projectPhaseId?: string | null;
  plotReference?: string | null;
  type?: SiteVisitType;
  status?: SiteVisitStatus;
  requestedDate?: Date | null;
  confirmedDate?: Date | null;
  attendees?: string | null;
  assignedToUserId?: string | null;
  meetingLink?: string | null;
  clientQuestions?: string | null;
  followUpAction?: string | null;
  outcome?: string | null;
  nextStage?: ClientLifecycleStage | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createSiteVisit(db: PrismaClient, input: SiteVisitCreateInput) {
  return db.siteVisit.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      enquiryId: input.enquiryId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      buildingId: input.buildingId ?? null,
      projectPhaseId: input.projectPhaseId ?? null,
      plotReference: input.plotReference ?? null,
      ...(input.type ? { type: input.type } : {}),
      ...(input.status ? { status: input.status } : {}),
      requestedDate: input.requestedDate ?? null,
      confirmedDate: input.confirmedDate ?? null,
      attendees: input.attendees ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      meetingLink: input.meetingLink ?? null,
      clientQuestions: input.clientQuestions ?? null,
      followUpAction: input.followUpAction ?? null,
      outcome: input.outcome ?? null,
      nextStage: input.nextStage ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: siteVisitSelect,
  });
}

export interface SiteVisitUpdateInput {
  stakeholderId?: string | null;
  lifecycleId?: string | null;
  unitId?: string | null;
  buildingId?: string | null;
  projectPhaseId?: string | null;
  plotReference?: string | null;
  type?: SiteVisitType;
  requestedDate?: Date | null;
  confirmedDate?: Date | null;
  attendees?: string | null;
  assignedToUserId?: string | null;
  meetingLink?: string | null;
  clientQuestions?: string | null;
  followUpAction?: string | null;
  outcome?: string | null;
  nextStage?: ClientLifecycleStage | null;
  notes?: string | null;
}

export async function updateSiteVisit(
  db: PrismaClient,
  organisationId: string,
  visitId: string,
  data: SiteVisitUpdateInput,
) {
  const owned = await findOwnedSiteVisit(db, organisationId, visitId);
  if (!owned) {
    return null;
  }

  return db.siteVisit.update({
    where: { id: visitId },
    data,
    select: siteVisitSelect,
  });
}

/** Schedule, complete, cancel, or mark a no-show. */
export function changeSiteVisitStatus(
  db: PrismaClient,
  organisationId: string,
  visitId: string,
  status: SiteVisitStatus,
) {
  return setSiteVisitStatus(db, organisationId, visitId, { status });
}

async function setSiteVisitStatus(
  db: PrismaClient,
  organisationId: string,
  visitId: string,
  data: Prisma.SiteVisitUncheckedUpdateInput,
) {
  const owned = await findOwnedSiteVisit(db, organisationId, visitId);
  if (!owned) {
    return null;
  }

  return db.siteVisit.update({
    where: { id: visitId },
    data,
    select: siteVisitSelect,
  });
}

export async function softDeleteSiteVisit(
  db: PrismaClient,
  organisationId: string,
  visitId: string,
  at: Date,
) {
  const owned = await findOwnedSiteVisit(db, organisationId, visitId);
  if (!owned) {
    return null;
  }

  return db.siteVisit.update({
    where: { id: visitId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, type: true },
  });
}
