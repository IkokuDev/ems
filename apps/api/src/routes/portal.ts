import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  acceptPortalHandoverAppointment,
  acknowledgeClientCommunication,
  acknowledgeClientDecision,
  acknowledgeTransactionDocument,
  cancelServiceRequest,
  completePortalClientAction,
  confirmPortalHandoverAppointment,
  confirmPortalInspection,
  confirmDefect,
  confirmSnag,
  createDefect,
  createServiceRequest,
  createSnag,
  escalateDefect,
  findClientLifecycleForStakeholder,
  findPortalClientAction,
  findPortalClientCommunication,
  findPortalClientDecision,
  findPortalDefect,
  findPortalDocumentRequest,
  findPortalDocumentVersionForDownload,
  findPortalHandoverAppointment,
  findPortalInspection,
  findPortalSnag,
  findPortalServiceRequest,
  findPortalStakeholderForUser,
  findPortalTransactionDocument,
  listAccessDevicesForPortal,
  listAllocationsForPortal,
  listClientActionsForPortal,
  listClientCommunicationsForPortal,
  listClientDecisionsForPortal,
  listClientIssuesForPortal,
  listClientVisibleStageHistory,
  listDocumentRequestsForPortal,
  listDocumentsForPortal,
  listDefectsForPortal,
  listEstateAnnouncementsForPortal,
  listEstateAssetsForPortal,
  listHandoverAppointmentsForPortal,
  listHandoverItemsForPortal,
  listInspectionsForPortal,
  listMilestones,
  listPaymentMilestonesForProject,
  listPaymentsForProject,
  listPortalStakeholdersForUser,
  listReportsForProject,
  listReservationsForPortal,
  listServiceChargesForPortal,
  listServiceRequestsForPortal,
  listSiteUpdates,
  listSnagsForPortal,
  listTransactionDocumentsForPortal,
  listWarrantiesForPortal,
  recordAuditEvent,
  reopenDefect,
  reopenSnag,
  requestPortalReinspection,
  respondToClientDecision,
  setDocumentRequestStatus,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  SERVICE_REQUEST_CATEGORIES,
  SERVICE_REQUEST_PRIORITIES,
  assertClientActionCompletable,
  assertClientCommunicationAcknowledgeable,
  assertClientDecisionAcknowledgeable,
  assertClientDecisionRespondable,
  assertDefectConfirmable,
  assertDefectDetails,
  assertDefectEscalatable,
  assertDefectReopenable,
  assertDocumentRequestTransition,
  assertHandoverAppointmentAcceptable,
  assertHandoverAppointmentConfirmable,
  assertInspectionConfirmable,
  assertInspectionReinspectionRequestable,
  assertSnagConfirmable,
  assertSnagDetails,
  assertSnagReopenable,
  assertServiceRequestCancellable,
  assertServiceRequestTarget,
  assertTransactionDocumentAcknowledgeable,
  clientPaymentLedger,
  clientVisibleCommunications,
  clientVisibleDecisions,
  clientVisibleDocuments,
  clientVisibleMilestones,
  clientVisibleReports,
  clientVisibleReservations,
  clientVisibleSiteUpdates,
  clientVisibleTransactionDocuments,
  milestoneDelay,
  summariseDefects,
  summariseHandover,
  summariseServiceCharges,
  summariseServiceRequests,
  summariseSnags,
  summariseTransactionChecklist,
  warrantyStatus,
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
const portalInspectionSchema = z.object({
  projectId: z.string().min(1),
  inspectionId: z.string().min(1),
});
const portalSnagSchema = z.object({
  projectId: z.string().min(1),
  snagId: z.string().min(1),
});
const portalHandoverAppointmentSchema = z.object({
  projectId: z.string().min(1),
  appointmentId: z.string().min(1),
});
const portalCreateSnagSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).nullish(),
  location: z.string().trim().max(200).nullish(),
});
const portalReopenSnagSchema = z.object({
  reopenNote: z.string().trim().min(1).max(4000),
});
const portalAcceptHandoverSchema = z.object({
  exceptionNote: z.string().trim().max(4000).nullish(),
});
const portalDefectSchema = z.object({
  projectId: z.string().min(1),
  defectId: z.string().min(1),
});
const portalCreateDefectSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).nullish(),
  location: z.string().trim().max(200).nullish(),
});
const portalReopenDefectSchema = z.object({
  reopenNote: z.string().trim().min(1).max(4000),
});
const portalEscalateDefectSchema = z.object({
  escalationNote: z.string().trim().min(1).max(4000),
});
const portalServiceRequestSchema = z.object({
  projectId: z.string().min(1),
  serviceRequestId: z.string().min(1),
});
const portalCreateServiceRequestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(4000).nullish(),
  category: z.enum(SERVICE_REQUEST_CATEGORIES),
  priority: z.enum(SERVICE_REQUEST_PRIORITIES),
  estateAssetId: z
    .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
    .optional(),
});
const portalCancelServiceRequestSchema = z.object({
  cancellationReason: z.string().trim().max(2000).nullish(),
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
      milestones,
      snags,
      handoverAppointments,
      accessDevices,
      defects,
      warranties,
      estateAssets,
      serviceRequests,
      estateAnnouncements,
      serviceCharges,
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
      listMilestones(prisma, context.organisationId, projectId),
      listSnagsForPortal(prisma, portal.id, projectId),
      listHandoverAppointmentsForPortal(prisma, portal.id, projectId),
      listAccessDevicesForPortal(prisma, portal.id, projectId),
      listDefectsForPortal(prisma, portal.id, projectId),
      listWarrantiesForPortal(prisma, portal.id, projectId),
      listEstateAssetsForPortal(prisma, projectId),
      listServiceRequestsForPortal(prisma, portal.id, projectId),
      listEstateAnnouncementsForPortal(prisma, projectId),
      listServiceChargesForPortal(prisma, portal.id, projectId),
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

    // What the client is told about progress: only the milestones the
    // organisation published, each labelled with whether its date has slipped —
    // the original commitment is preserved beside the revised one.
    const visibleCommunications = clientVisibleCommunications(communications);
    const clientMilestones = clientVisibleMilestones(milestones).map((milestone) => ({
      ...milestone,
      delay: milestoneDelay({
        originalPlannedDate: milestone.originalPlannedDate,
        plannedDate: milestone.plannedDate,
      }),
    }));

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
      communications: visibleCommunications,
      // The delay notices, on their own, so a moved date reads at a glance.
      delayNotices: visibleCommunications.filter(
        (communication) => communication.category === "DELAY",
      ),
      documentRequests,
      decisions: clientVisibleDecisions(decisions),
      siteUpdates: clientVisibleSiteUpdates(siteUpdates),
      reports: clientVisibleReports(reports),
      milestones: clientMilestones,
      ledger,
      issues,
      inspections,
      snags: {
        items: snags,
        summary: summariseSnags(snags.map((snag) => ({ status: snag.status }))),
      },
      handover: {
        items: handoverItems,
        summary: summariseHandover(handoverItems.map((item) => ({ status: item.status }))),
      },
      handoverAppointments,
      accessDevices,
      // After-sales: the client's own warranty cover, and the defect cases they
      // reported (or that were raised about their unit).
      warranties: warranties.map((warranty) => ({
        ...warranty,
        status: warrantyStatus(warranty, new Date()),
      })),
      defects: {
        items: defects,
        summary: summariseDefects(defects.map((defect) => ({ status: defect.status }))),
      },
      documents: clientVisibleDocuments(documents),
      reservations: clientReservations,
      allocations,
      transactionDocuments: clientTransactionDocuments,
      transactionChecklist: summariseTransactionChecklist(
        clientTransactionDocuments.map((document) => ({ status: document.status })),
      ),
      // Estate operations: the shared assets held in common, the client's own
      // service requests, the notices the estate published, and the statements
      // tied to their own relationship.
      estateAssets,
      serviceRequests: {
        items: serviceRequests,
        summary: summariseServiceRequests(
          serviceRequests.map((request) => ({ status: request.status })),
        ),
      },
      estateAnnouncements,
      serviceCharges: {
        items: serviceCharges,
        summary: summariseServiceCharges(
          serviceCharges.map((statement) => ({ status: statement.status })),
        ),
      },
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

  /**
   * The client confirms the appointment for an inspection that is still ahead
   * of them. The record is re-read through the portal projection first, so a
   * client can only ever confirm their own inspection, and only while it is
   * still outstanding.
   */
  app.post(
    "/portal/projects/:projectId/inspections/:inspectionId/confirm",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, inspectionId } = portalInspectionSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalInspection(prisma, portal.id, inspectionId);
      if (!existing) {
        throw notFound("Inspection");
      }
      assertInspectionConfirmable({
        status: existing.status,
        clientConfirmedAt: existing.clientConfirmedAt,
      });

      const inspection = await confirmPortalInspection(prisma, portal.id, inspectionId, {
        confirmedByUserId: context.userId,
        at: new Date(),
      });
      if (!inspection) {
        throw notFound("Inspection");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.inspectionConfirmed,
        entityType: AUDIT_ENTITY_TYPES.inspection,
        entityId: inspection.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ inspection });
    },
  );

  /**
   * The client asks for an inspection to be carried out again, once the
   * original is settled. The request is recorded against that inspection; the
   * organisation schedules the actual reinspection from its side.
   */
  app.post(
    "/portal/projects/:projectId/inspections/:inspectionId/request-reinspection",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, inspectionId } = portalInspectionSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalInspection(prisma, portal.id, inspectionId);
      if (!existing) {
        throw notFound("Inspection");
      }
      assertInspectionReinspectionRequestable(existing.status);

      const inspection = await requestPortalReinspection(prisma, portal.id, inspectionId, {
        at: new Date(),
      });
      if (!inspection) {
        throw notFound("Inspection");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.inspectionReinspectionRequested,
        entityType: AUDIT_ENTITY_TYPES.inspection,
        entityId: inspection.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ inspection });
    },
  );

  /**
   * The client raises a snag of their own. It is attached to their own
   * relationship and unit, and marked as client-raised so the organisation can
   * tell it apart from the ones an inspection produced.
   */
  app.post("/portal/projects/:projectId/snags", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = portalCreateSnagSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    assertSnagDetails({ title: input.title });

    const snag = await createSnag(prisma, {
      projectId,
      stakeholderId: portal.id,
      unitId: portal.unitId ?? null,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      status: "OPEN",
      raisedByClient: true,
      raisedByUserId: context.userId,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagCreated,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId, title: snag.title, via: "portal" },
    });

    return reply.status(201).send({ snag });
  });

  /** The client confirms the organisation's fix. */
  app.post("/portal/projects/:projectId/snags/:snagId/confirm", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, snagId } = portalSnagSchema.parse(request.params);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalSnag(prisma, portal.id, snagId);
    if (!existing) {
      throw notFound("Snag");
    }
    assertSnagConfirmable(existing.status);

    const snag = await confirmSnag(prisma, portal.id, snagId, {
      confirmedByUserId: context.userId,
      at: new Date(),
    });
    if (!snag) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagConfirmed,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ snag });
  });

  /** The client reopens a snag whose fix is not good enough. */
  app.post("/portal/projects/:projectId/snags/:snagId/reopen", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, snagId } = portalSnagSchema.parse(request.params);
    const input = portalReopenSnagSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalSnag(prisma, portal.id, snagId);
    if (!existing) {
      throw notFound("Snag");
    }
    assertSnagReopenable(existing.status);

    const snag = await reopenSnag(prisma, portal.id, snagId, {
      reopenNote: input.reopenNote,
      at: new Date(),
    });
    if (!snag) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagReopened,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ snag });
  });

  /** The client confirms the handover appointment. */
  app.post(
    "/portal/projects/:projectId/handover-appointments/:appointmentId/confirm",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, appointmentId } = portalHandoverAppointmentSchema.parse(request.params);

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalHandoverAppointment(prisma, portal.id, appointmentId);
      if (!existing) {
        throw notFound("Handover appointment");
      }
      assertHandoverAppointmentConfirmable(existing.status);

      const appointment = await confirmPortalHandoverAppointment(prisma, portal.id, appointmentId, {
        confirmedByUserId: context.userId,
        at: new Date(),
      });
      if (!appointment) {
        throw notFound("Handover appointment");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.handoverAppointmentConfirmed,
        entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
        entityId: appointment.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ appointment });
    },
  );

  /**
   * The client accepts the handover — or records an exception against it. Only
   * an appointment that has actually happened, and has not yet been accepted,
   * can be accepted.
   */
  app.post(
    "/portal/projects/:projectId/handover-appointments/:appointmentId/accept",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, appointmentId } = portalHandoverAppointmentSchema.parse(request.params);
      const input = portalAcceptHandoverSchema.parse(request.body ?? {});

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalHandoverAppointment(prisma, portal.id, appointmentId);
      if (!existing) {
        throw notFound("Handover appointment");
      }
      assertHandoverAppointmentAcceptable({
        status: existing.status,
        acceptedAt: existing.acceptedAt,
      });

      const appointment = await acceptPortalHandoverAppointment(prisma, portal.id, appointmentId, {
        acceptedByUserId: context.userId,
        exceptionNote: input.exceptionNote ?? null,
        at: new Date(),
      });
      if (!appointment) {
        throw notFound("Handover appointment");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.handoverAppointmentAccepted,
        entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
        entityId: appointment.id,
        metadata: { projectId, via: "portal", exception: Boolean(appointment.exceptionNote) },
      });

      return reply.send({ appointment });
    },
  );

  /**
   * The client reports a defect against their own authorised unit. It is
   * attached to their own relationship and unit, recorded as client-raised, and
   * opened for the organisation to triage.
   */
  app.post("/portal/projects/:projectId/defects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = portalCreateDefectSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    assertDefectDetails({ title: input.title });

    const defect = await createDefect(prisma, {
      projectId,
      stakeholderId: portal.id,
      unitId: portal.unitId ?? null,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      category: "OTHER",
      severity: "MEDIUM",
      status: "REPORTED",
      raisedByClient: true,
      raisedByUserId: context.userId,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectCreated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId, title: defect.title, via: "portal" },
    });

    return reply.status(201).send({ defect });
  });

  /** The client confirms the organisation's fix. */
  app.post("/portal/projects/:projectId/defects/:defectId/confirm", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, defectId } = portalDefectSchema.parse(request.params);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalDefect(prisma, portal.id, defectId);
    if (!existing) {
      throw notFound("Defect");
    }
    assertDefectConfirmable(existing.status);

    const defect = await confirmDefect(prisma, portal.id, defectId, {
      confirmedByUserId: context.userId,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectConfirmed,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ defect });
  });

  /** The client reopens a case whose fix is not good enough. */
  app.post("/portal/projects/:projectId/defects/:defectId/reopen", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, defectId } = portalDefectSchema.parse(request.params);
    const input = portalReopenDefectSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalDefect(prisma, portal.id, defectId);
    if (!existing) {
      throw notFound("Defect");
    }
    assertDefectReopenable(existing.status);

    const defect = await reopenDefect(prisma, portal.id, defectId, {
      reopenNote: input.reopenNote,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectReopened,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ defect });
  });

  /** The client escalates their own case. */
  app.post("/portal/projects/:projectId/defects/:defectId/escalate", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId, defectId } = portalDefectSchema.parse(request.params);
    const input = portalEscalateDefectSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const existing = await findPortalDefect(prisma, portal.id, defectId);
    if (!existing) {
      throw notFound("Defect");
    }
    assertDefectEscalatable(existing.status);

    const defect = await escalateDefect(prisma, portal.id, defectId, {
      escalationNote: input.escalationNote,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectEscalated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId, via: "portal" },
    });

    return reply.send({ defect });
  });

  /**
   * The client raises a service request of their own. It is attached to their
   * own relationship and targets either their own unit or a shared estate asset
   * — never both, never neither. The target rule lives in `@ems/domain` and is
   * applied here, so the client cannot point a request at nothing.
   */
  app.post("/portal/projects/:projectId/service-requests", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = portalCreateServiceRequestSchema.parse(request.body);

    const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
    if (!portal) {
      throw notFound("Project");
    }

    const unitId = input.estateAssetId ? null : (portal.unitId ?? null);
    assertServiceRequestTarget({ unitId, estateAssetId: input.estateAssetId ?? null });

    const serviceRequest = await createServiceRequest(prisma, {
      projectId,
      unitId,
      estateAssetId: input.estateAssetId ?? null,
      stakeholderId: portal.id,
      title: input.title,
      description: input.description ?? null,
      category: input.category,
      priority: input.priority,
      status: "SUBMITTED",
      raisedByUserId: context.userId,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestCreated,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: {
        projectId,
        title: serviceRequest.title,
        target: serviceRequest.unitId ? "unit" : "estate_asset",
        via: "portal",
      },
    });

    return reply.status(201).send({ serviceRequest });
  });

  /** The client cancels their own outstanding service request. */
  app.post(
    "/portal/projects/:projectId/service-requests/:serviceRequestId/cancel",
    async (request, reply) => {
      const context = await requireOrganisation(request, env.AUTH_SECRET, "portal:read");
      const { projectId, serviceRequestId } = portalServiceRequestSchema.parse(request.params);
      const input = portalCancelServiceRequestSchema.parse(request.body ?? {});

      const portal = await findPortalStakeholderForUser(prisma, context.userId, projectId);
      if (!portal) {
        throw notFound("Project");
      }

      const existing = await findPortalServiceRequest(prisma, portal.id, serviceRequestId);
      if (!existing) {
        throw notFound("Service request");
      }
      assertServiceRequestCancellable(existing.status);

      const serviceRequest = await cancelServiceRequest(
        prisma,
        { stakeholderId: portal.id },
        serviceRequestId,
        { cancellationReason: input.cancellationReason ?? null, at: new Date() },
      );
      if (!serviceRequest) {
        throw notFound("Service request");
      }

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.serviceRequestCancelled,
        entityType: AUDIT_ENTITY_TYPES.serviceRequest,
        entityId: serviceRequest.id,
        metadata: { projectId, via: "portal" },
      });

      return reply.send({ serviceRequest });
    },
  );
};
