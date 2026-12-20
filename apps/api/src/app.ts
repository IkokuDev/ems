import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import { parseCorsOrigins } from "@ems/config";
import type { ServerEnv } from "@ems/config";
import { APP_VERSION } from "./env";
import { toErrorBody } from "./errors";
import { registerHealthRoutes } from "./routes/health";
import { registerAuthRoutes } from "./routes/auth";
import { registerOrganisationRoutes } from "./routes/organisations";
import { registerMemberRoutes } from "./routes/members";
import { registerInvitationRoutes } from "./routes/invitations";
import { registerProjectRoutes } from "./routes/projects";
import { registerPortfolioRoutes } from "./routes/portfolio";
import { registerStructureRoutes } from "./routes/structure";
import { registerScheduleRoutes } from "./routes/schedule";
import { registerSiteUpdateRoutes } from "./routes/site-updates";
import { registerBudgetRoutes } from "./routes/budgets";
import { registerCostEntryRoutes } from "./routes/cost-entries";
import { registerPaymentPlanRoutes } from "./routes/payment-plan";
import { registerVariationRoutes } from "./routes/variations";
import { registerReportTemplateRoutes } from "./routes/report-templates";
import { registerReportRoutes } from "./routes/reports";
import { registerStakeholderRoutes } from "./routes/stakeholders";
import { registerClientIssueRoutes } from "./routes/client-issues";
import { registerClientLifecycleRoutes } from "./routes/client-lifecycles";
import { registerClientActionRoutes } from "./routes/client-actions";
import { registerClientCommunicationRoutes } from "./routes/client-communications";
import { registerDocumentRequestRoutes } from "./routes/document-requests";
import { registerClientDecisionRoutes } from "./routes/client-decisions";
import { registerClientNotificationRoutes } from "./routes/client-notifications";
import { registerClientEnquiryRoutes } from "./routes/client-enquiries";
import { registerSiteVisitRoutes } from "./routes/site-visits";
import { registerReservationRoutes } from "./routes/reservations";
import { registerAllocationRoutes } from "./routes/allocations";
import { registerTransactionDocumentRoutes } from "./routes/transaction-documents";
import { registerInspectionRoutes } from "./routes/inspections";
import { registerSnagRoutes } from "./routes/snags";
import { registerHandoverRoutes } from "./routes/handover";
import { registerHandoverAppointmentRoutes } from "./routes/handover-appointments";
import { registerAccessDeviceRoutes } from "./routes/access-devices";
import { registerWarrantyRoutes } from "./routes/warranties";
import { registerDefectRoutes } from "./routes/defects";
import { registerEstateAssetRoutes } from "./routes/estate-assets";
import { registerServiceRequestRoutes } from "./routes/service-requests";
import { registerEstateAnnouncementRoutes } from "./routes/estate-announcements";
import { registerServiceChargeRoutes } from "./routes/service-charges";
import { registerManagementTransferRoutes } from "./routes/management-transfers";
import { registerDocumentRoutes } from "./routes/documents";
import { registerPortalRoutes } from "./routes/portal";
import { registerAuditRoutes } from "./routes/audit";

export interface BuildAppOptions {
  env: ServerEnv;
}

/**
 * Build the Fastify application without starting it. Kept separate from the
 * entrypoint so tests can use `app.inject()` without binding a port.
 */
export async function buildApp(options: BuildAppOptions): Promise<FastifyInstance> {
  const { env } = options;

  const app = Fastify({
    trustProxy: true,
    logger:
      env.NODE_ENV === "test"
        ? false
        : {
            level: env.LOG_LEVEL,
            ...(env.NODE_ENV === "development"
              ? {
                  transport: {
                    target: "pino-pretty",
                    options: { colorize: true, translateTime: "SYS:standard" },
                  },
                }
              : {}),
          },
  });

  await app.register(cors, {
    origin: parseCorsOrigins(env.API_CORS_ORIGINS),
    credentials: true,
    allowedHeaders: ["content-type", "authorization", "x-organisation-id"],
  });

  app.setErrorHandler((error, request, reply) => {
    const { statusCode, body } = toErrorBody(error);

    if (statusCode >= 500) {
      request.log.error({ err: error }, "unhandled request error");
    }

    // Echo the request id so a client-visible error can be correlated with the
    // matching log line during support.
    return reply.status(statusCode).send({ ...body, requestId: request.id });
  });

  app.setNotFoundHandler((request, reply) =>
    reply.status(404).send({
      error: { code: "not_found", message: `No route for ${request.method} ${request.url}.` },
      requestId: request.id,
    }),
  );

  await app.register(registerHealthRoutes, { env });
  await app.register(registerAuthRoutes, { env });
  await app.register(registerOrganisationRoutes, { env });
  await app.register(registerMemberRoutes, { env });
  await app.register(registerInvitationRoutes, { env });
  await app.register(registerProjectRoutes, { env });
  await app.register(registerPortfolioRoutes, { env });
  await app.register(registerStructureRoutes, { env });
  await app.register(registerScheduleRoutes, { env });
  await app.register(registerSiteUpdateRoutes, { env });
  await app.register(registerBudgetRoutes, { env });
  await app.register(registerCostEntryRoutes, { env });
  await app.register(registerPaymentPlanRoutes, { env });
  await app.register(registerVariationRoutes, { env });
  await app.register(registerReportTemplateRoutes, { env });
  await app.register(registerReportRoutes, { env });
  await app.register(registerStakeholderRoutes, { env });
  await app.register(registerClientIssueRoutes, { env });
  await app.register(registerClientLifecycleRoutes, { env });
  await app.register(registerClientActionRoutes, { env });
  await app.register(registerClientCommunicationRoutes, { env });
  await app.register(registerDocumentRequestRoutes, { env });
  await app.register(registerClientDecisionRoutes, { env });
  await app.register(registerClientNotificationRoutes, { env });
  await app.register(registerClientEnquiryRoutes, { env });
  await app.register(registerSiteVisitRoutes, { env });
  await app.register(registerReservationRoutes, { env });
  await app.register(registerAllocationRoutes, { env });
  await app.register(registerTransactionDocumentRoutes, { env });
  await app.register(registerInspectionRoutes, { env });
  await app.register(registerSnagRoutes, { env });
  await app.register(registerHandoverRoutes, { env });
  await app.register(registerHandoverAppointmentRoutes, { env });
  await app.register(registerAccessDeviceRoutes, { env });
  await app.register(registerWarrantyRoutes, { env });
  await app.register(registerDefectRoutes, { env });
  await app.register(registerEstateAssetRoutes, { env });
  await app.register(registerServiceRequestRoutes, { env });
  await app.register(registerEstateAnnouncementRoutes, { env });
  await app.register(registerServiceChargeRoutes, { env });
  await app.register(registerManagementTransferRoutes, { env });
  await app.register(registerDocumentRoutes, { env });
  await app.register(registerPortalRoutes, { env });
  await app.register(registerAuditRoutes, { env });

  app.get("/", async () => ({
    service: "ems-api",
    version: APP_VERSION,
    documentation: "/health",
  }));

  return app;
}
