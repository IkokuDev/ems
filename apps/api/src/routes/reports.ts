import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  approveReport,
  createReport,
  findOwnedProjectId,
  findOwnedReport,
  listReportsForOrganisation,
  listReportsForProject,
  recordAuditEvent,
  setReportShared,
  softDeleteReport,
  updateReport,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  REPORT_KINDS,
  assertReportApprovable,
  assertReportEditable,
  assertReportHighlights,
  assertReportShareable,
  normaliseReportHighlights,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ReportRoutesOptions {
  env: ServerEnv;
}

/**
 * Report routes.
 *
 * A report is generated against a project, so it is scoped through the owning
 * project's organisation and a report in another tenant can never be reached
 * even if its opaque id is known. Reads need `report:read`; preparing, editing,
 * approving, and removing need `report:generate`; sharing with a client needs
 * `report:share`.
 *
 * A report is drafted, approved internally, then shared. It may be changed only
 * while a draft, approved only from a draft, and shared only once approved, so
 * a client never sees an unsigned report.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const reportIdSchema = z.object({ reportId: z.string().min(1) });

const reportFields = {
  templateId: z.string().trim().min(1).nullish(),
  title: z.string().trim().min(2).max(160),
  kind: z.enum(REPORT_KINDS),
  periodLabel: z.string().trim().min(1).max(120),
  summary: z.string().trim().min(1).max(4000),
  highlights: z.array(z.string().trim().max(240)).max(20),
  progressPercent: z.number().int().min(0).max(100).nullish(),
  preparedByUserId: z.string().trim().min(1).nullish(),
};

const createReportSchema = z.object(reportFields);
const updateReportSchema = z.object(reportFields).partial();
const shareReportSchema = z.object({ shared: z.boolean() });

export const registerReportRoutes: FastifyPluginAsync<ReportRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** Load a report the caller may reach and confirm it is still editable. */
  async function requireDraftReport(organisationId: string, reportId: string) {
    const report = await findOwnedReport(prisma, organisationId, reportId);
    if (!report) {
      throw notFound("Report");
    }
    assertReportEditable(report.status);
    return report;
  }

  app.get("/reports", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:read");

    const reports = await listReportsForOrganisation(prisma, context.organisationId);

    return reply.send({ reports });
  });

  app.get("/projects/:projectId/reports", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const reports = await listReportsForProject(prisma, context.organisationId, projectId);

    return reply.send({ reports });
  });

  app.post("/projects/:projectId/reports", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createReportSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertReportHighlights(input.highlights);

    const report = await createReport(prisma, projectId, {
      templateId: input.templateId ?? null,
      title: input.title,
      kind: input.kind,
      periodLabel: input.periodLabel,
      summary: input.summary,
      highlights: normaliseReportHighlights(input.highlights),
      progressPercent: input.progressPercent ?? null,
      preparedByUserId: input.preparedByUserId ?? context.userId,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportCreated,
      entityType: AUDIT_ENTITY_TYPES.report,
      entityId: report.id,
      metadata: { projectId, title: report.title, kind: report.kind },
    });

    return reply.status(201).send({ report });
  });

  app.patch("/reports/:reportId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { reportId } = reportIdSchema.parse(request.params);
    const input = updateReportSchema.parse(request.body);

    await requireDraftReport(context.organisationId, reportId);

    if (input.highlights !== undefined) {
      assertReportHighlights(input.highlights);
    }

    const report = await updateReport(prisma, context.organisationId, reportId, {
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.kind === undefined ? {} : { kind: input.kind }),
      ...(input.periodLabel === undefined ? {} : { periodLabel: input.periodLabel }),
      ...(input.summary === undefined ? {} : { summary: input.summary }),
      ...(input.highlights === undefined
        ? {}
        : { highlights: normaliseReportHighlights(input.highlights) }),
      ...(input.progressPercent === undefined ? {} : { progressPercent: input.progressPercent }),
      ...(input.preparedByUserId === undefined ? {} : { preparedByUserId: input.preparedByUserId }),
    });

    if (!report) {
      throw notFound("Report");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportUpdated,
      entityType: AUDIT_ENTITY_TYPES.report,
      entityId: report.id,
      metadata: { projectId: report.projectId, changed: Object.keys(input) },
    });

    return reply.send({ report });
  });

  app.post("/reports/:reportId/approve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { reportId } = reportIdSchema.parse(request.params);

    const existing = await findOwnedReport(prisma, context.organisationId, reportId);
    if (!existing) {
      throw notFound("Report");
    }
    assertReportApprovable(existing.status);

    const report = await approveReport(
      prisma,
      context.organisationId,
      reportId,
      context.userId,
      new Date(),
    );
    if (!report) {
      throw notFound("Report");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportApproved,
      entityType: AUDIT_ENTITY_TYPES.report,
      entityId: report.id,
      metadata: { projectId: report.projectId, title: report.title },
    });

    return reply.send({ report });
  });

  app.post("/reports/:reportId/share", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:share");
    const { reportId } = reportIdSchema.parse(request.params);
    const { shared } = shareReportSchema.parse(request.body);

    const existing = await findOwnedReport(prisma, context.organisationId, reportId);
    if (!existing) {
      throw notFound("Report");
    }

    // A report may only be issued once approved; withdrawing is always allowed.
    if (shared) {
      assertReportShareable(existing.status);
    }

    const report = await setReportShared(
      prisma,
      context.organisationId,
      reportId,
      shared,
      new Date(),
    );
    if (!report) {
      throw notFound("Report");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: shared ? AUDIT_ACTIONS.reportShared : AUDIT_ACTIONS.reportUnshared,
      entityType: AUDIT_ENTITY_TYPES.report,
      entityId: report.id,
      metadata: { projectId: report.projectId, title: report.title },
    });

    return reply.send({ report });
  });

  app.delete("/reports/:reportId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { reportId } = reportIdSchema.parse(request.params);

    await requireDraftReport(context.organisationId, reportId);

    const removed = await softDeleteReport(prisma, context.organisationId, reportId, new Date());
    if (!removed) {
      throw notFound("Report");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportDeleted,
      entityType: AUDIT_ENTITY_TYPES.report,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
