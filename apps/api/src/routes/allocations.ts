import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeAllocationStatus,
  createAllocation,
  findOwnedAllocation,
  findOwnedClientEnquiry,
  findOwnedClientLifecycle,
  findOwnedDocumentId,
  findOwnedProjectId,
  findOwnedReservation,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listAllocationsForOrganisation,
  listAllocationsForProject,
  recordAuditEvent,
  softDeleteAllocation,
  updateAllocation,
} from "@ems/db";
import {
  ALLOCATION_STATUSES,
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertAllocationAcceptable,
  assertAllocationCancellable,
  assertAllocationIssuable,
  assertAllocationStatusTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface AllocationRoutesOptions {
  env: ServerEnv;
}

/**
 * Allocation routes: the organisation's formal assignment of a unit or plot to
 * a client, issued with an allocation letter.
 *
 * An allocation is kept visibly distinct from a reservation: it records whether
 * it followed a reservation (`reservationId`) or was made directly. Reads need
 * `allocation:read`; creating, editing, issuing, accepting, and cancelling need
 * `allocation:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const allocationIdSchema = z.object({ allocationId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const allocationFields = {
  enquiryId: z.string().trim().min(1).nullish(),
  lifecycleId: z.string().trim().min(1).nullish(),
  unitId: z.string().trim().min(1).nullish(),
  reservationId: z.string().trim().min(1).nullish(),
  allocationLetterDocumentId: z.string().trim().min(1).nullish(),
  allocatedOn: optionalDate,
  clientVisible: z.boolean().optional(),
  notes: z.string().trim().max(4000).nullish(),
} as const;

const createAllocationSchema = z.object({
  ...allocationFields,
  stakeholderId: z.string().trim().min(1),
});

const updateAllocationSchema = z.object({
  ...allocationFields,
  stakeholderId: z.string().trim().min(1).optional(),
});

const changeStatusSchema = z.object({
  status: z.enum(ALLOCATION_STATUSES),
  cancellationReason: z.string().trim().max(2000).nullish(),
});

function allocationActionFor(status: string): string {
  switch (status) {
    case "ISSUED":
      return AUDIT_ACTIONS.allocationIssued;
    case "ACCEPTED":
      return AUDIT_ACTIONS.allocationAccepted;
    case "CANCELLED":
      return AUDIT_ACTIONS.allocationCancelled;
    default:
      return AUDIT_ACTIONS.allocationUpdated;
  }
}

export const registerAllocationRoutes: FastifyPluginAsync<AllocationRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertStakeholder(
    organisationId: string,
    projectId: string,
    stakeholderId: string,
  ): Promise<void> {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function assertEnquiry(
    organisationId: string,
    projectId: string,
    enquiryId: string,
  ): Promise<void> {
    const enquiry = await findOwnedClientEnquiry(prisma, organisationId, enquiryId);
    if (!enquiry || enquiry.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That enquiry is not on this project.");
    }
  }

  async function assertLifecycle(
    organisationId: string,
    projectId: string,
    lifecycleId: string,
  ): Promise<void> {
    const lifecycle = await findOwnedClientLifecycle(prisma, organisationId, lifecycleId);
    if (!lifecycle || lifecycle.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That relationship is not on this project.");
    }
  }

  async function assertUnit(
    organisationId: string,
    projectId: string,
    unitId: string,
  ): Promise<void> {
    const owned = await findOwnedUnitProject(prisma, organisationId, unitId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
    }
  }

  async function assertReservation(
    organisationId: string,
    projectId: string,
    reservationId: string,
  ): Promise<void> {
    const reservation = await findOwnedReservation(prisma, organisationId, reservationId);
    if (!reservation || reservation.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That reservation is not on this project.");
    }
  }

  async function assertDocument(organisationId: string, documentId: string): Promise<void> {
    if (!(await findOwnedDocumentId(prisma, organisationId, documentId))) {
      throw new ApiError(422, "invalid_reference", "That document is not in this organisation.");
    }
  }

  async function requireAllocation(organisationId: string, allocationId: string) {
    const allocation = await findOwnedAllocation(prisma, organisationId, allocationId);
    if (!allocation) {
      throw notFound("Allocation");
    }
    return allocation;
  }

  app.get("/allocations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:read");
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        status: z.enum(ALLOCATION_STATUSES).optional(),
        unitId: z.string().trim().min(1).optional(),
        stakeholderId: z.string().trim().min(1).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const allocations = await listAllocationsForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
    });

    return reply.send({ allocations });
  });

  app.get("/projects/:projectId/allocations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const allocations = await listAllocationsForProject(prisma, context.organisationId, projectId);

    return reply.send({ allocations });
  });

  app.post("/projects/:projectId/allocations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createAllocationSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    if (input.enquiryId) {
      await assertEnquiry(context.organisationId, projectId, input.enquiryId);
    }
    if (input.lifecycleId) {
      await assertLifecycle(context.organisationId, projectId, input.lifecycleId);
    }
    if (input.unitId) {
      await assertUnit(context.organisationId, projectId, input.unitId);
    }
    if (input.reservationId) {
      await assertReservation(context.organisationId, projectId, input.reservationId);
    }
    if (input.allocationLetterDocumentId) {
      await assertDocument(context.organisationId, input.allocationLetterDocumentId);
    }

    const allocation = await createAllocation(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      enquiryId: input.enquiryId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      reservationId: input.reservationId ?? null,
      allocationLetterDocumentId: input.allocationLetterDocumentId ?? null,
      allocatedOn: input.allocatedOn ?? null,
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.allocationCreated,
      entityType: AUDIT_ENTITY_TYPES.allocation,
      entityId: allocation.id,
      metadata: {
        projectId,
        unitId: allocation.unitId,
        reservationId: allocation.reservationId,
        status: allocation.status,
      },
    });

    return reply.status(201).send({ allocation });
  });

  app.get("/allocations/:allocationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:read");
    const { allocationId } = allocationIdSchema.parse(request.params);

    const allocation = await requireAllocation(context.organisationId, allocationId);

    return reply.send({ allocation });
  });

  app.patch("/allocations/:allocationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:manage");
    const { allocationId } = allocationIdSchema.parse(request.params);
    const input = updateAllocationSchema.parse(request.body);

    const existing = await requireAllocation(context.organisationId, allocationId);
    const projectId = existing.projectId;

    if (input.stakeholderId) {
      await assertStakeholder(context.organisationId, projectId, input.stakeholderId);
    }
    if (input.lifecycleId) {
      await assertLifecycle(context.organisationId, projectId, input.lifecycleId);
    }
    if (input.unitId) {
      await assertUnit(context.organisationId, projectId, input.unitId);
    }
    if (input.reservationId) {
      await assertReservation(context.organisationId, projectId, input.reservationId);
    }
    if (input.allocationLetterDocumentId) {
      await assertDocument(context.organisationId, input.allocationLetterDocumentId);
    }

    const allocation = await updateAllocation(prisma, context.organisationId, allocationId, {
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.lifecycleId === undefined ? {} : { lifecycleId: input.lifecycleId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.reservationId === undefined ? {} : { reservationId: input.reservationId }),
      ...(input.allocationLetterDocumentId === undefined
        ? {}
        : { allocationLetterDocumentId: input.allocationLetterDocumentId }),
      ...(input.allocatedOn === undefined ? {} : { allocatedOn: input.allocatedOn }),
      ...(input.clientVisible === undefined ? {} : { clientVisible: input.clientVisible }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });
    if (!allocation) {
      throw notFound("Allocation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.allocationUpdated,
      entityType: AUDIT_ENTITY_TYPES.allocation,
      entityId: allocation.id,
      metadata: { projectId, changed: Object.keys(input) },
    });

    return reply.send({ allocation });
  });

  app.post("/allocations/:allocationId/status", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:manage");
    const { allocationId } = allocationIdSchema.parse(request.params);
    const input = changeStatusSchema.parse(request.body);

    const existing = await requireAllocation(context.organisationId, allocationId);
    assertAllocationStatusTransition(existing.status, input.status);

    if (input.status === "ISSUED") {
      assertAllocationIssuable(existing.status);
    } else if (input.status === "ACCEPTED") {
      assertAllocationAcceptable(existing.status);
    } else if (input.status === "CANCELLED") {
      assertAllocationCancellable(existing.status);
    }

    const allocation = await changeAllocationStatus(prisma, context.organisationId, allocationId, {
      status: input.status,
      actorUserId: context.userId,
      at: new Date(),
      ...(input.cancellationReason === undefined
        ? {}
        : { cancellationReason: input.cancellationReason }),
    });
    if (!allocation) {
      throw notFound("Allocation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: allocationActionFor(input.status),
      entityType: AUDIT_ENTITY_TYPES.allocation,
      entityId: allocation.id,
      metadata: {
        projectId: allocation.projectId,
        from: existing.status,
        to: allocation.status,
      },
    });

    return reply.send({ allocation });
  });

  app.delete("/allocations/:allocationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "allocation:manage");
    const { allocationId } = allocationIdSchema.parse(request.params);

    await requireAllocation(context.organisationId, allocationId);

    const removed = await softDeleteAllocation(
      prisma,
      context.organisationId,
      allocationId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Allocation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.allocationUpdated,
      entityType: AUDIT_ENTITY_TYPES.allocation,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
