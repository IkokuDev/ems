import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  findPortalDocumentVersionForDownload,
  findPortalStakeholderForUser,
  listClientIssuesForPortal,
  listDocumentsForPortal,
  listHandoverItemsForPortal,
  listInspectionsForPortal,
  listPaymentMilestonesForProject,
  listPaymentsForProject,
  listPortalStakeholdersForUser,
  listReportsForProject,
  listSiteUpdates,
} from "@ems/db";
import {
  clientPaymentLedger,
  clientVisibleDocuments,
  clientVisibleReports,
  clientVisibleSiteUpdates,
  summariseHandover,
} from "@ems/domain";
import { createPresignedDownload } from "@ems/storage";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { createStorageHandle, requireStorage } from "../storage";

export interface PortalRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-portal routes: the controlled projection a client is allowed to see.
 *
 * Everything here requires `portal:read` and is scoped to the signed-in user's
 * own relationships — a client only ever reaches the projects they hold an
 * active stakeholder relationship with. Within a project, only the records the
 * organisation has explicitly shared are returned; the projection rules live in
 * `@ems/domain`, so the interface and the API agree on what "shared" means.
 *
 * Issues, inspections, and handover steps are read through the caller's own
 * stakeholder relationship, so a client only ever sees the rows raised for or
 * about them — never another client's.
 */
const projectIdSchema = z.object({ projectId: z.string().min(1) });
const portalDownloadSchema = z.object({
  projectId: z.string().min(1),
  documentId: z.string().min(1),
  versionId: z.string().min(1),
});

export const registerPortalRoutes: FastifyPluginAsync<PortalRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;
  const storage = createStorageHandle(env);

  /** The projects this signed-in user is a granted client of. */
  app.get("/portal/projects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");

    const projects = await listPortalStakeholdersForUser(prisma, context.userId);

    return reply.send({ projects });
  });

  /**
   * One project as the client sees it: their relationship, the site updates the
   * organisation shared, the reports that were approved and shared, their own
   * payment ledger, and the issues, inspections, and handover steps tied to
   * them. A project the client has no relationship with is indistinguishable
   * from one that does not exist.
   */
  app.get("/portal/projects/:projectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId } = projectIdSchema.parse(request.params);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const [
      siteUpdates,
      reports,
      paymentMilestones,
      payments,
      issues,
      inspections,
      handoverItems,
      documents,
    ] = await Promise.all([
      listSiteUpdates(prisma, context.organisationId, projectId),
      listReportsForProject(prisma, context.organisationId, projectId),
      listPaymentMilestonesForProject(prisma, context.organisationId, projectId),
      listPaymentsForProject(prisma, context.organisationId, projectId),
      listClientIssuesForPortal(prisma, portal.id, projectId),
      listInspectionsForPortal(prisma, portal.id, projectId),
      listHandoverItemsForPortal(prisma, portal.id, projectId),
      listDocumentsForPortal(prisma, context.organisationId, projectId),
    ]);

    const ledger = clientPaymentLedger(
      paymentMilestones.map((milestone) => ({
        id: milestone.id,
        name: milestone.name,
        dueDate: milestone.dueDate ? milestone.dueDate.toISOString().slice(0, 10) : null,
        amount: Number(milestone.amount),
      })),
      payments.map((payment) => ({
        paymentMilestoneId: payment.paymentMilestoneId,
        amount: Number(payment.amount),
      })),
    );

    return reply.send({
      portal,
      siteUpdates: clientVisibleSiteUpdates(siteUpdates),
      reports: clientVisibleReports(reports),
      ledger,
      issues,
      inspections,
      handover: {
        items: handoverItems,
        summary: summariseHandover(handoverItems.map((item) => ({ status: item.status }))),
      },
      documents: clientVisibleDocuments(documents),
    });
  });

  /**
   * A short-lived download link for one version of a document shared with the
   * client. Access is resolved through the caller's own stakeholder
   * relationship, and the stored key is only ever used to sign a URL — it never
   * reaches the browser.
   */
  app.get(
    "/portal/projects/:projectId/documents/:documentId/versions/:versionId/download",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, documentId, versionId } = portalDownloadSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const handle = requireStorage(storage);
      const version = await findPortalDocumentVersionForDownload(
        prisma,
        context.organisationId,
        projectId,
        documentId,
        versionId,
      );
      if (!version) {
        throw notFound("Document version");
      }

      const url = await createPresignedDownload(handle.client, handle.bucket, version.objectKey);

      return reply.send({
        url,
        expiresIn: 300,
        filename: version.filename,
        contentType: version.contentType,
      });
    },
  );
};
