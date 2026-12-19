import type { Prisma, PrismaClient, ReportKind } from "@prisma/client";

/**
 * Report repository.
 *
 * A report hangs off a project, the record that carries `organisationId`. Every
 * read and write is therefore filtered through the owning project's
 * organisation, so a report belonging to another tenant can never be reached
 * even if its opaque id is known.
 *
 * A report is drafted, approved, then shared with the client. The workflow is
 * stored; whether a client can see it is read from `sharedWithClient`.
 */

const reportSelect = {
  id: true,
  projectId: true,
  templateId: true,
  title: true,
  kind: true,
  periodLabel: true,
  status: true,
  summary: true,
  highlights: true,
  progressPercent: true,
  preparedByUserId: true,
  approvedByUserId: true,
  approvedAt: true,
  sharedWithClient: true,
  sharedAt: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  preparedBy: { select: { id: true, name: true, email: true } },
  approvedBy: { select: { id: true, name: true, email: true } },
  template: { select: { id: true, name: true, kind: true } },
} satisfies Prisma.ReportSelect;

export type ReportRecord = Prisma.ReportGetPayload<{ select: typeof reportSelect }>;

/** The register select adds the owning project so a cross-portfolio list reads clearly. */
const reportRegisterSelect = {
  ...reportSelect,
  project: { select: { id: true, name: true, code: true, currency: true } },
} satisfies Prisma.ReportSelect;

export type ReportRegisterRecord = Prisma.ReportGetPayload<{ select: typeof reportRegisterSelect }>;

/** The live reports for a project, most recently prepared first. */
export function listReportsForProject(db: PrismaClient, organisationId: string, projectId: string) {
  return db.report.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ createdAt: "desc" }],
    select: reportSelect,
  });
}

/** Every live report across the organisation, most recently prepared first. */
export function listReportsForOrganisation(db: PrismaClient, organisationId: string) {
  return db.report.findMany({
    where: { deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ createdAt: "desc" }],
    select: reportRegisterSelect,
  });
}

export function findOwnedReport(db: PrismaClient, organisationId: string, reportId: string) {
  return db.report.findFirst({
    where: { id: reportId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: reportSelect,
  });
}

export interface ReportCreateInput {
  templateId?: string | null;
  title: string;
  kind: ReportKind;
  periodLabel: string;
  summary: string;
  highlights: string[];
  progressPercent?: number | null;
  preparedByUserId?: string | null;
  createdByUserId?: string | null;
}

export function createReport(db: PrismaClient, projectId: string, input: ReportCreateInput) {
  return db.report.create({
    data: {
      projectId,
      templateId: input.templateId ?? null,
      title: input.title,
      kind: input.kind,
      periodLabel: input.periodLabel,
      summary: input.summary,
      highlights: input.highlights,
      progressPercent: input.progressPercent ?? null,
      preparedByUserId: input.preparedByUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: reportSelect,
  });
}

export interface ReportUpdateInput {
  title?: string;
  kind?: ReportKind;
  periodLabel?: string;
  summary?: string;
  highlights?: string[];
  progressPercent?: number | null;
  preparedByUserId?: string | null;
}

export async function updateReport(
  db: PrismaClient,
  organisationId: string,
  reportId: string,
  data: ReportUpdateInput,
) {
  const owned = await findOwnedReport(db, organisationId, reportId);
  if (!owned) {
    return null;
  }

  return db.report.update({ where: { id: reportId }, data, select: reportSelect });
}

/** Approve a draft report, stamping the decision. */
export async function approveReport(
  db: PrismaClient,
  organisationId: string,
  reportId: string,
  approvedByUserId: string,
  at: Date,
) {
  const owned = await findOwnedReport(db, organisationId, reportId);
  if (!owned) {
    return null;
  }

  return db.report.update({
    where: { id: reportId },
    data: { status: "APPROVED", approvedByUserId, approvedAt: at },
    select: reportSelect,
  });
}

/**
 * Mark an approved report as shared with the client, or withdraw it. Sharing
 * records the moment it was issued; withdrawing clears the stamp so the record
 * reflects that the client can no longer see it.
 */
export async function setReportShared(
  db: PrismaClient,
  organisationId: string,
  reportId: string,
  shared: boolean,
  at: Date,
) {
  const owned = await findOwnedReport(db, organisationId, reportId);
  if (!owned) {
    return null;
  }

  return db.report.update({
    where: { id: reportId },
    data: {
      sharedWithClient: shared,
      status: shared ? "SHARED" : "APPROVED",
      sharedAt: shared ? at : null,
    },
    select: reportSelect,
  });
}

export async function softDeleteReport(
  db: PrismaClient,
  organisationId: string,
  reportId: string,
  at: Date,
) {
  const owned = await findOwnedReport(db, organisationId, reportId);
  if (!owned) {
    return null;
  }

  return db.report.update({
    where: { id: reportId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
