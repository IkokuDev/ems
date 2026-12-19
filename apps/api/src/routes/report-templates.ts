import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createReportTemplate,
  findOwnedReportTemplate,
  listReportTemplates,
  recordAuditEvent,
  softDeleteReportTemplate,
  updateReportTemplate,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  REPORT_KINDS,
  assertReportTemplateSections,
  normaliseReportSections,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ReportTemplateRoutesOptions {
  env: ServerEnv;
}

/**
 * Report-template routes.
 *
 * A template is a reusable report shape owned by the organisation directly, so
 * it is scoped by `organisationId` and a template in another tenant can never
 * be reached even if its opaque id is known. Reads need `report:read`; every
 * write needs `report:generate`.
 */

const templateIdSchema = z.object({ templateId: z.string().min(1) });

const templateFields = {
  name: z.string().trim().min(2).max(120),
  kind: z.enum(REPORT_KINDS),
  description: z.string().trim().max(1000).nullish(),
  sections: z.array(z.string().trim().max(120)).max(20),
  isActive: z.boolean().optional(),
};

const createReportTemplateSchema = z.object(templateFields);
const updateReportTemplateSchema = z.object(templateFields).partial();

export const registerReportTemplateRoutes: FastifyPluginAsync<ReportTemplateRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/report-templates", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:read");

    const reportTemplates = await listReportTemplates(prisma, context.organisationId);

    return reply.send({ reportTemplates });
  });

  app.post("/report-templates", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const input = createReportTemplateSchema.parse(request.body);

    assertReportTemplateSections(input.sections);

    const reportTemplate = await createReportTemplate(prisma, context.organisationId, {
      name: input.name,
      kind: input.kind,
      description: input.description ?? null,
      sections: normaliseReportSections(input.sections),
      isActive: input.isActive ?? true,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportTemplateCreated,
      entityType: AUDIT_ENTITY_TYPES.reportTemplate,
      entityId: reportTemplate.id,
      metadata: { name: reportTemplate.name, kind: reportTemplate.kind },
    });

    return reply.status(201).send({ reportTemplate });
  });

  app.patch("/report-templates/:templateId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { templateId } = templateIdSchema.parse(request.params);
    const input = updateReportTemplateSchema.parse(request.body);

    if (!(await findOwnedReportTemplate(prisma, context.organisationId, templateId))) {
      throw notFound("Report template");
    }

    if (input.sections !== undefined) {
      assertReportTemplateSections(input.sections);
    }

    const reportTemplate = await updateReportTemplate(prisma, context.organisationId, templateId, {
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.kind === undefined ? {} : { kind: input.kind }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.sections === undefined
        ? {}
        : { sections: normaliseReportSections(input.sections) }),
      ...(input.isActive === undefined ? {} : { isActive: input.isActive }),
    });

    if (!reportTemplate) {
      throw notFound("Report template");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportTemplateUpdated,
      entityType: AUDIT_ENTITY_TYPES.reportTemplate,
      entityId: reportTemplate.id,
      metadata: { name: reportTemplate.name, changed: Object.keys(input) },
    });

    return reply.send({ reportTemplate });
  });

  app.delete("/report-templates/:templateId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "report:generate");
    const { templateId } = templateIdSchema.parse(request.params);

    const removed = await softDeleteReportTemplate(
      prisma,
      context.organisationId,
      templateId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Report template");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reportTemplateDeleted,
      entityType: AUDIT_ENTITY_TYPES.reportTemplate,
      entityId: removed.id,
      metadata: { name: removed.name },
    });

    return reply.status(204).send();
  });
};
