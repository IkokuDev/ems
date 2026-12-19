import type { Prisma, PrismaClient, ReportKind } from "@prisma/client";

/**
 * Report-template repository.
 *
 * A template is owned by an organisation directly — it is a reusable shape, not
 * a project record. Every read and write is filtered by the owning
 * organisation, so a template belonging to another tenant can never be reached
 * even if its opaque id is known.
 */

const reportTemplateSelect = {
  id: true,
  organisationId: true,
  name: true,
  kind: true,
  description: true,
  sections: true,
  isActive: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  createdBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ReportTemplateSelect;

export type ReportTemplateRecord = Prisma.ReportTemplateGetPayload<{
  select: typeof reportTemplateSelect;
}>;

/** The live templates for an organisation, most recently created first. */
export function listReportTemplates(db: PrismaClient, organisationId: string) {
  return db.reportTemplate.findMany({
    where: { organisationId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: reportTemplateSelect,
  });
}

export function findOwnedReportTemplate(
  db: PrismaClient,
  organisationId: string,
  templateId: string,
) {
  return db.reportTemplate.findFirst({
    where: { id: templateId, organisationId, deletedAt: null },
    select: reportTemplateSelect,
  });
}

export interface ReportTemplateCreateInput {
  name: string;
  kind: ReportKind;
  description?: string | null;
  sections: string[];
  isActive?: boolean;
  createdByUserId?: string | null;
}

export function createReportTemplate(
  db: PrismaClient,
  organisationId: string,
  input: ReportTemplateCreateInput,
) {
  return db.reportTemplate.create({
    data: {
      organisationId,
      name: input.name,
      kind: input.kind,
      description: input.description ?? null,
      sections: input.sections,
      isActive: input.isActive ?? true,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: reportTemplateSelect,
  });
}

export interface ReportTemplateUpdateInput {
  name?: string;
  kind?: ReportKind;
  description?: string | null;
  sections?: string[];
  isActive?: boolean;
}

export async function updateReportTemplate(
  db: PrismaClient,
  organisationId: string,
  templateId: string,
  data: ReportTemplateUpdateInput,
) {
  const owned = await findOwnedReportTemplate(db, organisationId, templateId);
  if (!owned) {
    return null;
  }

  return db.reportTemplate.update({
    where: { id: templateId },
    data,
    select: reportTemplateSelect,
  });
}

export async function softDeleteReportTemplate(
  db: PrismaClient,
  organisationId: string,
  templateId: string,
  at: Date,
) {
  const owned = await findOwnedReportTemplate(db, organisationId, templateId);
  if (!owned) {
    return null;
  }

  return db.reportTemplate.update({
    where: { id: templateId },
    data: { deletedAt: at },
    select: { id: true, name: true },
  });
}
