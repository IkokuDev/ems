import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  acknowledgeClientCommunication,
  acknowledgeClientDecision,
  acknowledgeTransactionDocument,
  completePortalClientAction,
  findClientLifecycleForStakeholder,
  findPortalDocumentVersionForDownload,
  findPortalDocumentRequest,
  findPortalStakeholderForUser,
  findPortalClientAction,
  findPortalClientDecision,
  findPortalClientCommunication,
  findPortalTransactionDocument,
  listClientActionsForPortal,
  listClientCommunicationsForPortal,
  listClientDecisionsForPortal,
  listClientIssuesForPortal,
  listClientVisibleStageHistory,
  listDocumentRequestsForPortal,
  listDocumentsForPortal,
  listHandoverItemsForPortal,
  listInspectionsForPortal,
  listPaymentMilestonesForProject,
  listPaymentsForProject,
  listPortalStakeholdersForUser,
  listReportsForProject,
  listReservationsForPortal,
  listAllocationsForPortal,
  listTransactionDocumentsForPortal,
  listSiteUpdates,
  recordAuditEvent,
  respondToClientDecision,
  setDocumentRequestStatus,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertClientActionCompletable,
  assertClientCommunicationAcknowledgeable,
  assertClientDecisionAcknowledgeable,
  assertClientDecisionRespondable,
  assertDocumentRequestTransition,
  assertTransactionDocumentAcknowledgeable,
  clientPaymentLedger,
  clientVisibleCommunications,
  clientVisibleDecisions,
  clientVisibleDocuments,
  clientVisibleReports,
  clientVisibleReservations,
  clientVisibleSiteUpdates,
  clientVisibleTransactionDocuments,
  summariseHandover,
  summariseTransactionChecklist,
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

const portalActionSchema = z.object({
  projectId: z.string().min(1),
  actionId: z.string().min(1),
});
const portalCommunicationSchema = z.object({
  projectId: z.string().min(1),
  communicationId: z.string().min(1),
});
const portalDecisionSchema = z.object({
  projectId: z.string().min(1),
  decisionId: z.string().min(1),
});
const portalDocumentRequestSchema = z.object({
  projectId: z.string().min(1),
  requestId: z.string().min(1),
});
const portalTransactionDocumentSchema = z.object({
  projectId: z.string().min(1),
  transactionDocumentId: z.string().min(1),
});
const respondDecisionSchema = z.object({
  response: z.enum(["APPROVED", "REJECTED"]),
  note: z.string().trim().max(2000).nullish(),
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
      lifecycle,
      actions,
      communications,
      documentRequests,
      decisions,
      reservations,
      allocations,
      transactionDocuments,
    ] = await Promise.all([
      listSiteUpdates(prisma, context.organisationId, projectId),
      listReportsForProject(prisma, context.organisationId, projectId),
      listPaymentMilestonesForProject(prisma, context.organisationId, projectId),
      listPaymentsForProject(prisma, context.organisationId, projectId),
      listClientIssuesForPortal(prisma, portal.id, projectId),
      listInspectionsForPortal(prisma, portal.id, projectId),
      listHandoverItemsForPortal(prisma, portal.id, projectId),
      listDocumentsForPortal(prisma, context.organisationId, projectId),
      findClientLifecycleForStakeholder(prisma, context.organisationId, portal.id),
      listClientActionsForPortal(prisma, portal.id, projectId),
      listClientCommunicationsForPortal(prisma, portal.id, projectId),
      listDocumentRequestsForPortal(prisma, portal.id, projectId),
      listClientDecisionsForPortal(prisma, portal.id, projectId),
      listReservationsForPortal(prisma, portal.id, projectId),
      listAllocationsForPortal(prisma, portal.id, projectId),
      listTransactionDocumentsForPortal(prisma, portal.id, projectId),
    ]);

    // Only the stage changes the organisation marked CLIENT are shown; the
    // internal reasoning behind a move stays internal.
    const stageHistory = lifecycle ? await listClientVisibleStageHistory(prisma, lifecycle.id) : [];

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

    // The commercial position, from the client's side: only the reservations the
    // organisation made visible (a draft never appears) and the checklist rows
    // it shared.
    const clientReservations = clientVisibleReservations(reservations);
    const clientTransactionDocuments = clientVisibleTransactionDocuments(transactionDocuments);

    return reply.send({
      portal,
      // Where the relationship stands, from the client's side: the stage, when
      // it last moved, and the moves the organisation chose to share.
      lifecycle: lifecycle
        ? {
            currentStage: lifecycle.currentStage,
            stageChangedAt: lifecycle.stageChangedAt,
            unit: lifecycle.unit,
            stageHistory,
          }
        : null,
      actions,
      communications: clientVisibleCommunications(communications),
      documentRequests,
      decisions: clientVisibleDecisions(decisions),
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
      reservations: clientReservations,
      allocations,
      transactionDocuments: clientTransactionDocuments,
      transactionChecklist: summariseTransactionChecklist(
        clientTransactionDocuments.map((document) => ({ status: document.status })),
      ),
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

  /**
   * The actions a client may take on their own records. Each resolves the
   * relationship first, so a client can only ever touch a row that is already
   * theirs; the record is then re-read through the portal projection before the
   * domain rule is applied, and only a permitted move is written.
   */

  app.post("/portal/projects/:projectId/actions/:actionId/complete", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, actionId } = portalActionSchema.parse(request.params);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalClientAction(prisma, portal.id, actionId);
    if (!existing) {
      throw notFound("Action");
    }
    assertClientActionCompletable(existing.status);

    const action = await completePortalClientAction(prisma, portal.id, actionId, {
      at: new Date(),
      byUserId: context.userId,
    });
    if (!action) {
      throw notFound("Action");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientActionCompleted,
      entityType: AUDIT_ENTITY_TYPES.clientAction,
      entityId: action.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ action });
  });

  app.post(
    "/portal/projects/:projectId/communications/:communicationId/acknowledge",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, communicationId } = portalCommunicationSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalClientCommunication(prisma, portal.id, communicationId);
      if (!existing) {
        throw notFound("Communication");
      }
      assertClientCommunicationAcknowledgeable({
        requiresAcknowledgement: existing.requiresAcknowledgement,
        status: existing.status,
        acknowledgedAt: existing.acknowledgedAt,
      });

      const communication = await acknowledgeClientCommunication(
        prisma,
        portal.id,
        communicationId,
        {
          byUserId: context.userId,
          at: new Date(),
        },
      );
      if (!communication) {
        throw notFound("Communication");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.clientCommunicationAcknowledged,
        entityType: AUDIT_ENTITY_TYPES.clientCommunication,
        entityId: communication.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ communication });
    },
  );

  app.post("/portal/projects/:projectId/decisions/:decisionId/respond", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, decisionId } = portalDecisionSchema.parse(request.params);
    const input = respondDecisionSchema.parse(request.body ?? {});

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalClientDecision(prisma, portal.id, decisionId);
    if (!existing) {
      throw notFound("Decision");
    }
    assertClientDecisionRespondable(existing.status);

    const decision = await respondToClientDecision(prisma, portal.id, decisionId, {
      status: input.response,
      note: input.note ?? null,
      byUserId: context.userId,
      at: new Date(),
    });
    if (!decision) {
      throw notFound("Decision");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientDecisionResponded,
      entityType: AUDIT_ENTITY_TYPES.clientDecision,
      entityId: decision.id,
      metadata: { projectId, response: decision.status, via: "portal" },
    });

    return reply.send({ decision });
  });

  app.post(
    "/portal/projects/:projectId/document-requests/:requestId/submit",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, requestId } = portalDocumentRequestSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalDocumentRequest(prisma, portal.id, requestId);
      if (!existing) {
        throw notFound("Document request");
      }
      assertDocumentRequestTransition(existing.status, "SUBMITTED");

      const documentRequest = await setDocumentRequestStatus(prisma, requestId, {
        status: "SUBMITTED",
        respondedByUserId: context.userId,
        respondedAt: new Date(),
      });

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.documentRequestSubmitted,
        entityType: AUDIT_ENTITY_TYPES.documentRequest,
        entityId: documentRequest.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ request: documentRequest });
    },
  );

  /**
   * The client acknowledges the revised cost and schedule of a decision they
   * have already answered — the explicit "I have seen what this changes" step.
   */
  app.post(
    "/portal/projects/:projectId/decisions/:decisionId/acknowledge",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, decisionId } = portalDecisionSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalClientDecision(prisma, portal.id, decisionId);
      if (!existing) {
        throw notFound("Decision");
      }
      assertClientDecisionAcknowledgeable(existing.status, existing.acknowledgedAt);

      const decision = await acknowledgeClientDecision(prisma, portal.id, decisionId, {
        byUserId: context.userId,
        at: new Date(),
      });
      if (!decision) {
        throw notFound("Decision");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.clientDecisionAcknowledged,
        entityType: AUDIT_ENTITY_TYPES.clientDecision,
        entityId: decision.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ decision });
    },
  );

  /**
   * The client acknowledges an approved, shared checklist document — the
   * "I have this" record. Only a document the organisation approved is
   * acknowledgeable, and only once.
   */
  app.post(
    "/portal/projects/:projectId/transaction-documents/:transactionDocumentId/acknowledge",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, transactionDocumentId } = portalTransactionDocumentSchema.parse(
        request.params,
      );

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalTransactionDocument(
        prisma,
        portal.id,
        transactionDocumentId,
      );
      if (!existing) {
        throw notFound("Transaction document");
      }
      assertTransactionDocumentAcknowledgeable(existing.status, existing.acknowledgedAt);

      const transactionDocument = await acknowledgeTransactionDocument(
        prisma,
        portal.id,
        transactionDocumentId,
        { byUserId: context.userId, at: new Date() },
      );
      if (!transactionDocument) {
        throw notFound("Transaction document");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.transactionDocumentAcknowledged,
        entityType: AUDIT_ENTITY_TYPES.transactionDocument,
        entityId: transactionDocument.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ transactionDocument });
    },
  );
};
