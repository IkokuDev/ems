import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  acknowledgeServiceRequest,
  assignServiceRequest,
  cancelServiceRequest,
  closeServiceRequest,
  createServiceRequest,
  findOwnedEstateAsset,
  findOwnedProjectId,
  findOwnedServiceRequest,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listServiceRequestsForProject,
  recordAuditEvent,
  resolveServiceRequest,
  softDeleteServiceRequest,
  updateServiceRequest,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  SERVICE_REQUEST_CATEGORIES,
  SERVICE_REQUEST_PRIORITIES,
  SERVICE_REQUEST_STATUSES,
  assertServiceRequestAcknowledgeable,
  assertServiceRequestCancellable,
  assertServiceRequestCloseable,
  assertServiceRequestDetails,
  assertServiceRequestResolvable,
  assertServiceRequestTarget,
  normaliseOptionalText,
  summariseServiceRequests,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ServiceRequestRoutesOptions {
  env: ServerEnv;
}

/**
 * Service-request routes: jobs raised against a private unit or a shared estate
 * asset — never both, never neither. The domain rule `assertServiceRequestTarget`
 * enforces that exactly one target is set.
 *
 * A request is scoped through its owning project, so another tenant's request
 * can never be reached even if its opaque id is known. Reads need `estate:read`;
 * every write needs `estate:manage`. The lifecycle guards live in `@ems/domain`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const serviceRequestIdSchema = z.object({ serviceRequestId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const serviceRequestFields = {
  unitId: optionalId,
  estateAssetId: optionalId,
  stakeholderId: optionalId,
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  category: z.enum(SERVICE_REQUEST_CATEGORIES),
  priority: z.enum(SERVICE_REQUEST_PRIORITIES),
};

const createServiceRequestSchema = z.object({
  ...serviceRequestFields,
  category: serviceRequestFields.category.default("OTHER"),
  priority: serviceRequestFields.priority.default("MEDIUM"),
});
const updateServiceRequestSchema = z
  .object({ ...serviceRequestFields, assignedToUserId: optionalId })
  .partial();

const assignServiceRequestSchema = z.object({ assignedToUserId: optionalId });
const resolveServiceRequestSchema = z.object({
  resolutionNote: z.string().trim().min(1).max(4000),
});
const cancelServiceRequestSchema = z.object({
  cancellationReason: optionalText(2000),
});

const listQuerySchema = z.object({ status: z.enum(SERVICE_REQUEST_STATUSES).optional() });

export const registerServiceRequestRoutes: FastifyPluginAsync<ServiceRequestRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertTargetOnProject(
    organisationId: string,
    projectId: string,
    input: { unitId?: string | null; estateAssetId?: string | null },
  ): Promise<void> {
    if (input.unitId !== null && input.unitId !== undefined) {
      const unit = await findOwnedUnitProject(prisma, organisationId, input.unitId);
      if (!unit || unit.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
      }
    }
    if (input.estateAssetId !== null && input.estateAssetId !== undefined) {
      const asset = await findOwnedEstateAsset(prisma, organisationId, input.estateAssetId);
      if (!asset || asset.projectId !== projectId) {
        throw new ApiError(
          422,
          "invalid_reference",
          "The estate asset does not belong to this project.",
        );
      }
    }
  }

  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string | null | undefined,
  ): Promise<void> {
    if (stakeholderId === null || stakeholderId === undefined) {
      return;
    }
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function assertOrganisationMember(organisationId: string, userId: string): Promise<void> {
    const membership = await prisma.organisationMembership.findFirst({
      where: { organisationId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!membership) {
      throw new ApiError(
        422,
        "not_a_member",
        "The selected person is not a member of this organisation.",
      );
    }
  }

  async function requireServiceRequest(organisationId: string, serviceRequestId: string) {
    const serviceRequest = await findOwnedServiceRequest(prisma, organisationId, serviceRequestId);
    if (!serviceRequest) {
      throw notFound("Service request");
    }
    return serviceRequest;
  }

  app.get("/projects/:projectId/service-requests", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const { status } = listQuerySchema.parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const serviceRequests = await listServiceRequestsForProject(
      prisma,
      context.organisationId,
      projectId,
      { ...(status ? { status } : {}) },
    );

    return reply.send({
      serviceRequests,
      summary: summariseServiceRequests(
        serviceRequests.map((request) => ({ status: request.status })),
      ),
    });
  });

  app.post("/projects/:projectId/service-requests", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createServiceRequestSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertServiceRequestTarget({ unitId: input.unitId, estateAssetId: input.estateAssetId });
    assertServiceRequestDetails({ title: input.title });
    await assertTargetOnProject(context.organisationId, projectId, input);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);

    const serviceRequest = await createServiceRequest(prisma, {
      projectId,
      unitId: input.unitId ?? null,
      estateAssetId: input.estateAssetId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      title: input.title,
      description: input.description ?? null,
      category: input.category,
      priority: input.priority,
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
        category: serviceRequest.category,
        target: serviceRequest.unitId ? "unit" : "estate_asset",
      },
    });

    return reply.status(201).send({ serviceRequest });
  });

  app.patch("/service-requests/:serviceRequestId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);
    const input = updateServiceRequestSchema.parse(request.body);

    const existing = await requireServiceRequest(context.organisationId, serviceRequestId);

    if (input.unitId !== undefined || input.estateAssetId !== undefined) {
      assertServiceRequestTarget({
        unitId: input.unitId === undefined ? existing.unitId : input.unitId,
        estateAssetId:
          input.estateAssetId === undefined ? existing.estateAssetId : input.estateAssetId,
      });
      await assertTargetOnProject(context.organisationId, existing.projectId, input);
    }
    if (input.stakeholderId !== undefined) {
      await assertStakeholderOnProject(
        context.organisationId,
        existing.projectId,
        input.stakeholderId,
      );
    }
    if (input.assignedToUserId) {
      await assertOrganisationMember(context.organisationId, input.assignedToUserId);
    }
    if (input.title !== undefined) {
      assertServiceRequestDetails({ title: input.title });
    }

    const serviceRequest = await updateServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      {
        ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
        ...(input.estateAssetId === undefined ? {} : { estateAssetId: input.estateAssetId }),
        ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
        ...(input.title === undefined ? {} : { title: input.title }),
        ...(input.description === undefined ? {} : { description: input.description }),
        ...(input.category === undefined ? {} : { category: input.category }),
        ...(input.priority === undefined ? {} : { priority: input.priority }),
        ...(input.assignedToUserId === undefined
          ? {}
          : { assignedToUserId: input.assignedToUserId }),
      },
    );
    if (!serviceRequest) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestUpdated,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: { projectId: serviceRequest.projectId, changed: Object.keys(input) },
    });

    return reply.send({ serviceRequest });
  });

  app.post("/service-requests/:serviceRequestId/assign", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);
    const input = assignServiceRequestSchema.parse(request.body ?? {});

    await requireServiceRequest(context.organisationId, serviceRequestId);
    if (input.assignedToUserId) {
      await assertOrganisationMember(context.organisationId, input.assignedToUserId);
    }

    const serviceRequest = await assignServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      input.assignedToUserId ?? null,
    );
    if (!serviceRequest) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestAssigned,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: {
        projectId: serviceRequest.projectId,
        assignedToUserId: serviceRequest.assignedToUserId,
      },
    });

    return reply.send({ serviceRequest });
  });

  app.post("/service-requests/:serviceRequestId/acknowledge", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);

    const existing = await requireServiceRequest(context.organisationId, serviceRequestId);
    assertServiceRequestAcknowledgeable(existing.status);

    const serviceRequest = await acknowledgeServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      { acknowledgedByUserId: context.userId, at: new Date() },
    );
    if (!serviceRequest) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestAcknowledged,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: { projectId: serviceRequest.projectId },
    });

    return reply.send({ serviceRequest });
  });

  app.post("/service-requests/:serviceRequestId/resolve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);
    const input = resolveServiceRequestSchema.parse(request.body);

    const existing = await requireServiceRequest(context.organisationId, serviceRequestId);
    assertServiceRequestResolvable(existing.status);

    const serviceRequest = await resolveServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      { resolutionNote: input.resolutionNote, resolvedByUserId: context.userId, at: new Date() },
    );
    if (!serviceRequest) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestResolved,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: { projectId: serviceRequest.projectId },
    });

    return reply.send({ serviceRequest });
  });

  app.post("/service-requests/:serviceRequestId/close", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);

    const existing = await requireServiceRequest(context.organisationId, serviceRequestId);
    assertServiceRequestCloseable(existing.status);

    const serviceRequest = await closeServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      { at: new Date() },
    );
    if (!serviceRequest) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestClosed,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: serviceRequest.id,
      metadata: { projectId: serviceRequest.projectId },
    });

    return reply.send({ serviceRequest });
  });

  app.post("/service-requests/:serviceRequestId/cancel", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);
    const input = cancelServiceRequestSchema.parse(request.body ?? {});

    const existing = await requireServiceRequest(context.organisationId, serviceRequestId);
    assertServiceRequestCancellable(existing.status);

    const serviceRequest = await cancelServiceRequest(
      prisma,
      { organisationId: context.organisationId },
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
      metadata: { projectId: serviceRequest.projectId },
    });

    return reply.send({ serviceRequest });
  });

  app.delete("/service-requests/:serviceRequestId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceRequestId } = serviceRequestIdSchema.parse(request.params);

    await requireServiceRequest(context.organisationId, serviceRequestId);

    const removed = await softDeleteServiceRequest(
      prisma,
      context.organisationId,
      serviceRequestId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Service request");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceRequestDeleted,
      entityType: AUDIT_ENTITY_TYPES.serviceRequest,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
