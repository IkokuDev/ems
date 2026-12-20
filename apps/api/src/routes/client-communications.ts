import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  approveClientCommunication,
  createClientCommunication,
  findOwnedClientCommunication,
  findOwnedProjectId,
  findOwnedStakeholder,
  listClientCommunicationsForProject,
  recordAuditEvent,
  revokeClientCommunication,
  shareClientCommunication,
  softDeleteClientCommunication,
  submitClientCommunicationForReview,
  updateClientCommunication,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  CLIENT_COMMUNICATION_CATEGORIES,
  CLIENT_COMMUNICATION_CHANNELS,
  CLIENT_COMMUNICATION_STATUSES,
  CLIENT_VISIBILITIES,
  DELAY_REASON_CATEGORIES,
  assertClientCommunicationApprovable,
  assertClientCommunicationEditable,
  assertClientCommunicationRevocable,
  assertClientCommunicationShareable,
  assertClientCommunicationSubmittable,
  assertDelayNoticeDetails,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { notifyStakeholderUser } from "../notify";

export interface ClientCommunicationRoutesOptions {
  env: ServerEnv;
}

/**
 * Client-communication routes: the messages an organisation sends a client.
 *
 * A communication is drafted, optionally reviewed, approved, then shared. Drafts
 * and internal notes live here for staff and never reach the portal; only a
 * SHARED, CLIENT-marked communication does. A delay notice carries the commitment
 * dates it changes, so a previous date is explained rather than silently
 * overwritten. Drafting needs `client_communication:manage`, approving needs
 * `client_communication:approve`, and sharing or revoking needs
 * `client_communication:share`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const communicationIdSchema = z.object({ communicationId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const communicationFields = {
  category: z.enum(CLIENT_COMMUNICATION_CATEGORIES).optional(),
  channel: z.enum(CLIENT_COMMUNICATION_CHANNELS).optional(),
  subject: z.string().trim().min(3).max(200),
  body: z.string().trim().min(1).max(8000),
  visibility: z.enum(CLIENT_VISIBILITIES).optional(),
  requiresAcknowledgement: z.boolean().optional(),
  supersedesCommunicationId: z.string().trim().min(1).nullish(),
  originalCommitmentDate: optionalDate,
  revisedCommitmentDate: optionalDate,
  delayReason: z.enum(DELAY_REASON_CATEGORIES).nullish(),
  externalRef: z.string().trim().max(120).nullish(),
};

const createCommunicationSchema = z.object({
  stakeholderId: z.string().trim().min(1),
  lifecycleId: z.string().trim().min(1).nullish(),
  ...communicationFields,
});

const updateCommunicationSchema = z.object(communicationFields).partial();

export const registerClientCommunicationRoutes: FastifyPluginAsync<
  ClientCommunicationRoutesOptions
> = async (app, options) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function requireCommunication(organisationId: string, communicationId: string) {
    const communication = await findOwnedClientCommunication(
      prisma,
      organisationId,
      communicationId,
    );
    if (!communication) {
      throw notFound("Communication");
    }
    return communication;
  }

  app.get("/projects/:projectId/client-communications", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:read",
    );
    const { projectId } = projectIdSchema.parse(request.params);
    const query = z
      .object({
        stakeholderId: z.string().trim().min(1).optional(),
        status: z.enum(CLIENT_COMMUNICATION_STATUSES).optional(),
        category: z.enum(CLIENT_COMMUNICATION_CATEGORIES).optional(),
      })
      .parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const communications = await listClientCommunicationsForProject(
      prisma,
      context.organisationId,
      projectId,
      {
        ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
        ...(query.status ? { status: query.status } : {}),
        ...(query.category ? { category: query.category } : {}),
      },
    );

    return reply.send({ communications });
  });

  app.post("/projects/:projectId/client-communications", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:manage",
    );
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createCommunicationSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);

    const category = input.category ?? "GENERAL";
    assertDelayNoticeDetails(category, {
      originalCommitmentDate: input.originalCommitmentDate
        ? input.originalCommitmentDate.toISOString()
        : null,
      revisedCommitmentDate: input.revisedCommitmentDate
        ? input.revisedCommitmentDate.toISOString()
        : null,
      delayReason: input.delayReason ?? null,
    });

    const communication = await createClientCommunication(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      category,
      channel: input.channel,
      subject: input.subject,
      body: input.body,
      status: "DRAFT",
      visibility: input.visibility ?? "INTERNAL",
      requiresAcknowledgement: input.requiresAcknowledgement ?? false,
      supersedesCommunicationId: input.supersedesCommunicationId ?? null,
      originalCommitmentDate: input.originalCommitmentDate ?? null,
      revisedCommitmentDate: input.revisedCommitmentDate ?? null,
      delayReason: input.delayReason ?? null,
      externalRef: input.externalRef ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationCreated,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId, category: communication.category, status: communication.status },
    });

    return reply.status(201).send({ communication });
  });

  app.patch("/client-communications/:communicationId", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:manage",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);
    const input = updateCommunicationSchema.parse(request.body);

    const existing = await requireCommunication(context.organisationId, communicationId);
    assertClientCommunicationEditable(existing.status);

    const category = input.category ?? existing.category;
    assertDelayNoticeDetails(category, {
      originalCommitmentDate:
        (input.originalCommitmentDate ?? existing.originalCommitmentDate)?.toISOString() ?? null,
      revisedCommitmentDate:
        (input.revisedCommitmentDate ?? existing.revisedCommitmentDate)?.toISOString() ?? null,
      delayReason: input.delayReason === undefined ? existing.delayReason : input.delayReason,
    });

    const communication = await updateClientCommunication(
      prisma,
      context.organisationId,
      communicationId,
      {
        ...(input.category === undefined ? {} : { category: input.category }),
        ...(input.channel === undefined ? {} : { channel: input.channel }),
        ...(input.subject === undefined ? {} : { subject: input.subject }),
        ...(input.body === undefined ? {} : { body: input.body }),
        ...(input.visibility === undefined ? {} : { visibility: input.visibility }),
        ...(input.requiresAcknowledgement === undefined
          ? {}
          : { requiresAcknowledgement: input.requiresAcknowledgement }),
        ...(input.supersedesCommunicationId === undefined
          ? {}
          : { supersedesCommunicationId: input.supersedesCommunicationId }),
        ...(input.originalCommitmentDate === undefined
          ? {}
          : { originalCommitmentDate: input.originalCommitmentDate }),
        ...(input.revisedCommitmentDate === undefined
          ? {}
          : { revisedCommitmentDate: input.revisedCommitmentDate }),
        ...(input.delayReason === undefined ? {} : { delayReason: input.delayReason }),
        ...(input.externalRef === undefined ? {} : { externalRef: input.externalRef }),
      },
    );
    if (!communication) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId: communication.projectId, changed: Object.keys(input) },
    });

    return reply.send({ communication });
  });

  app.post("/client-communications/:communicationId/submit", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:manage",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);

    const existing = await requireCommunication(context.organisationId, communicationId);
    assertClientCommunicationSubmittable(existing.status);

    const communication = await submitClientCommunicationForReview(
      prisma,
      context.organisationId,
      communicationId,
    );
    if (!communication) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId: communication.projectId, status: communication.status },
    });

    return reply.send({ communication });
  });

  app.post("/client-communications/:communicationId/approve", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:approve",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);

    const existing = await requireCommunication(context.organisationId, communicationId);
    assertClientCommunicationApprovable(existing.status);

    const communication = await approveClientCommunication(
      prisma,
      context.organisationId,
      communicationId,
      { byUserId: context.userId, at: new Date() },
    );
    if (!communication) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationApproved,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId: communication.projectId },
    });

    return reply.send({ communication });
  });

  app.post("/client-communications/:communicationId/share", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:share",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);

    const existing = await requireCommunication(context.organisationId, communicationId);
    assertClientCommunicationShareable(existing.status);

    const communication = await shareClientCommunication(
      prisma,
      context.organisationId,
      communicationId,
      { byUserId: context.userId, at: new Date(), visibility: "CLIENT" },
    );
    if (!communication) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationShared,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId: communication.projectId, category: communication.category },
    });

    await notifyStakeholderUser({
      organisationId: context.organisationId,
      stakeholderId: communication.stakeholderId,
      projectId: communication.projectId,
      lifecycleId: communication.lifecycleId,
      communicationId: communication.id,
      type: "COMMUNICATION_SHARED",
      title: communication.subject,
      body: communication.requiresAcknowledgement
        ? "This message asks you to acknowledge it."
        : null,
    });

    return reply.send({ communication });
  });

  app.post("/client-communications/:communicationId/revoke", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:share",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);

    const existing = await requireCommunication(context.organisationId, communicationId);
    assertClientCommunicationRevocable(existing.status);

    const communication = await revokeClientCommunication(
      prisma,
      context.organisationId,
      communicationId,
      { byUserId: context.userId, at: new Date() },
    );
    if (!communication) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationRevoked,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: communication.id,
      metadata: { projectId: communication.projectId },
    });

    return reply.send({ communication });
  });

  app.delete("/client-communications/:communicationId", async (request, reply) => {
    const context = await requireOrganisation(
      request,
      env.AUTH_SECRET,
      "client_communication:manage",
    );
    const { communicationId } = communicationIdSchema.parse(request.params);

    await requireCommunication(context.organisationId, communicationId);

    const removed = await softDeleteClientCommunication(
      prisma,
      context.organisationId,
      communicationId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Communication");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.clientCommunicationUpdated,
      entityType: AUDIT_ENTITY_TYPES.clientCommunication,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
