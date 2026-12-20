import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  changeReservationStatus,
  createReservation,
  findOwnedClientEnquiry,
  findOwnedClientLifecycle,
  findOwnedProjectId,
  findOwnedReservation,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listActiveReservationsForUnit,
  listReservationsForOrganisation,
  listReservationsForProject,
  recordAuditEvent,
  softDeleteReservation,
  updateReservation,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  REFUND_STATUSES,
  RESERVATION_STATUSES,
  assertNoConflictingReservation,
  assertReservationActivatable,
  assertReservationCancellable,
  assertReservationConvertible,
  assertReservationDetails,
  assertReservationStatusTransition,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ReservationRoutesOptions {
  env: ServerEnv;
}

/**
 * Reservation routes: a time-limited hold on a unit or plot, ahead of an
 * allocation.
 *
 * A reservation is deliberately not ownership: it records an amount, an agreed
 * price, an expiry, a cancellation reason, and a refund trail, all kept distinct
 * from allocation, contract, payment, and handover. Two active reservations
 * never point at the same unit unless an authorised override is recorded. Reads
 * need `reservation:read`; creating, editing, activating, cancelling, and
 * converting need `reservation:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const reservationIdSchema = z.object({ reservationId: z.string().min(1) });

const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const optionalAmount = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable())
  .optional();

const reservationFields = {
  enquiryId: z.string().trim().min(1).nullish(),
  lifecycleId: z.string().trim().min(1).nullish(),
  unitId: z.string().trim().min(1).nullish(),
  reservationDate: optionalDate,
  expiresAt: optionalDate,
  reservationAmount: optionalAmount,
  approvedPrice: optionalAmount,
  currency: z.string().trim().length(3).optional(),
  paymentPlan: z.string().trim().max(2000).nullish(),
  finishSpecification: z.string().trim().max(2000).nullish(),
  clientVisible: z.boolean().optional(),
} as const;

const createReservationSchema = z.object({
  ...reservationFields,
  stakeholderId: z.string().trim().min(1),
});

const updateReservationSchema = z.object({
  ...reservationFields,
  stakeholderId: z.string().trim().min(1).optional(),
});

const changeStatusSchema = z.object({
  status: z.enum(RESERVATION_STATUSES),
  cancellationReason: z.string().trim().max(2000).nullish(),
  refundStatus: z.enum(REFUND_STATUSES).optional(),
  // Only meaningful when activating onto a unit that already has an active hold.
  override: z.boolean().optional(),
  overrideNote: z.string().trim().max(2000).nullish(),
});

function reservationActionFor(status: string): string {
  switch (status) {
    case "ACTIVE":
      return AUDIT_ACTIONS.reservationActivated;
    case "CANCELLED":
      return AUDIT_ACTIONS.reservationCancelled;
    case "CONVERTED":
      return AUDIT_ACTIONS.reservationConverted;
    default:
      return AUDIT_ACTIONS.reservationUpdated;
  }
}

export const registerReservationRoutes: FastifyPluginAsync<ReservationRoutesOptions> = async (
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

  async function requireReservation(organisationId: string, reservationId: string) {
    const reservation = await findOwnedReservation(prisma, organisationId, reservationId);
    if (!reservation) {
      throw notFound("Reservation");
    }
    return reservation;
  }

  app.get("/reservations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:read");
    const query = z
      .object({
        projectId: z.string().trim().min(1).optional(),
        status: z.enum(RESERVATION_STATUSES).optional(),
        unitId: z.string().trim().min(1).optional(),
        stakeholderId: z.string().trim().min(1).optional(),
      })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const reservations = await listReservationsForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.unitId ? { unitId: query.unitId } : {}),
      ...(query.stakeholderId ? { stakeholderId: query.stakeholderId } : {}),
    });

    return reply.send({ reservations });
  });

  app.get("/projects/:projectId/reservations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const reservations = await listReservationsForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ reservations });
  });

  app.post("/projects/:projectId/reservations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createReservationSchema.parse(request.body);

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

    assertReservationDetails({
      reservationAmount: input.reservationAmount ?? null,
      approvedPrice: input.approvedPrice ?? null,
      reservationDate: input.reservationDate ?? null,
      expiresAt: input.expiresAt ?? null,
    });

    const reservation = await createReservation(prisma, {
      organisationId: context.organisationId,
      projectId,
      stakeholderId: input.stakeholderId,
      enquiryId: input.enquiryId ?? null,
      lifecycleId: input.lifecycleId ?? null,
      unitId: input.unitId ?? null,
      reservationDate: input.reservationDate ?? null,
      expiresAt: input.expiresAt ?? null,
      reservationAmount: input.reservationAmount ?? null,
      approvedPrice: input.approvedPrice ?? null,
      ...(input.currency ? { currency: input.currency } : {}),
      paymentPlan: input.paymentPlan ?? null,
      finishSpecification: input.finishSpecification ?? null,
      ...(input.clientVisible !== undefined ? { clientVisible: input.clientVisible } : {}),
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reservationCreated,
      entityType: AUDIT_ENTITY_TYPES.reservation,
      entityId: reservation.id,
      metadata: { projectId, unitId: reservation.unitId, status: reservation.status },
    });

    return reply.status(201).send({ reservation });
  });

  app.get("/reservations/:reservationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:read");
    const { reservationId } = reservationIdSchema.parse(request.params);

    const reservation = await requireReservation(context.organisationId, reservationId);

    return reply.send({ reservation });
  });

  app.patch("/reservations/:reservationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:manage");
    const { reservationId } = reservationIdSchema.parse(request.params);
    const input = updateReservationSchema.parse(request.body);

    const existing = await requireReservation(context.organisationId, reservationId);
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

    assertReservationDetails({
      reservationAmount:
        input.reservationAmount === undefined
          ? Number(existing.reservationAmount)
          : (input.reservationAmount ?? null),
      approvedPrice:
        input.approvedPrice === undefined
          ? Number(existing.approvedPrice)
          : (input.approvedPrice ?? null),
      reservationDate:
        input.reservationDate === undefined ? existing.reservationDate : input.reservationDate,
      expiresAt: input.expiresAt === undefined ? existing.expiresAt : input.expiresAt,
    });

    const reservation = await updateReservation(prisma, context.organisationId, reservationId, {
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.lifecycleId === undefined ? {} : { lifecycleId: input.lifecycleId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.reservationDate === undefined ? {} : { reservationDate: input.reservationDate }),
      ...(input.expiresAt === undefined ? {} : { expiresAt: input.expiresAt }),
      ...(input.reservationAmount === undefined
        ? {}
        : { reservationAmount: input.reservationAmount }),
      ...(input.approvedPrice === undefined ? {} : { approvedPrice: input.approvedPrice }),
      ...(input.paymentPlan === undefined ? {} : { paymentPlan: input.paymentPlan }),
      ...(input.finishSpecification === undefined
        ? {}
        : { finishSpecification: input.finishSpecification }),
      ...(input.clientVisible === undefined ? {} : { clientVisible: input.clientVisible }),
    });
    if (!reservation) {
      throw notFound("Reservation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reservationUpdated,
      entityType: AUDIT_ENTITY_TYPES.reservation,
      entityId: reservation.id,
      metadata: { projectId, changed: Object.keys(input) },
    });

    return reply.send({ reservation });
  });

  app.post("/reservations/:reservationId/status", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:manage");
    const { reservationId } = reservationIdSchema.parse(request.params);
    const input = changeStatusSchema.parse(request.body);

    const existing = await requireReservation(context.organisationId, reservationId);
    assertReservationStatusTransition(existing.status, input.status);

    let conflictedUnitId: string | null = null;
    let overrideApplied = false;

    if (input.status === "ACTIVE") {
      assertReservationActivatable(existing.status);
      const unitId = existing.unitId;
      if (unitId) {
        const active = await listActiveReservationsForUnit(prisma, context.organisationId, unitId);
        const others = active.filter((row) => row.id !== existing.id);
        const options: { override?: boolean; unitLabel?: string } = {};
        if (input.override) {
          options.override = true;
        }
        const unitLabel = existing.unit?.name;
        if (unitLabel) {
          options.unitLabel = unitLabel;
        }
        assertNoConflictingReservation(
          { unitId },
          others.map((row) => ({ id: row.id, unitId, status: row.status })),
          options,
        );
        if (others.length > 0 && input.override) {
          conflictedUnitId = unitId;
          overrideApplied = true;
        }
      }
    } else if (input.status === "CONVERTED") {
      assertReservationConvertible(existing.status);
    } else if (input.status === "CANCELLED") {
      assertReservationCancellable(existing.status);
    }

    const reservation = await changeReservationStatus(
      prisma,
      context.organisationId,
      reservationId,
      {
        status: input.status,
        ...(input.cancellationReason === undefined
          ? {}
          : { cancellationReason: input.cancellationReason }),
        ...(input.refundStatus ? { refundStatus: input.refundStatus } : {}),
      },
    );
    if (!reservation) {
      throw notFound("Reservation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: reservationActionFor(input.status),
      entityType: AUDIT_ENTITY_TYPES.reservation,
      entityId: reservation.id,
      metadata: {
        projectId: reservation.projectId,
        unitId: reservation.unitId,
        from: existing.status,
        to: reservation.status,
      },
    });

    if (overrideApplied && conflictedUnitId) {
      await updateReservation(prisma, context.organisationId, reservationId, {
        overrideNote: input.overrideNote ?? null,
        overrideByUserId: context.userId,
      });

      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.reservationOverrideApplied,
        entityType: AUDIT_ENTITY_TYPES.reservation,
        entityId: reservation.id,
        metadata: {
          projectId: reservation.projectId,
          unitId: conflictedUnitId,
          note: input.overrideNote ?? null,
        },
      });
    }

    return reply.send({ reservation });
  });

  app.delete("/reservations/:reservationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "reservation:manage");
    const { reservationId } = reservationIdSchema.parse(request.params);

    await requireReservation(context.organisationId, reservationId);

    const removed = await softDeleteReservation(
      prisma,
      context.organisationId,
      reservationId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Reservation");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.reservationUpdated,
      entityType: AUDIT_ENTITY_TYPES.reservation,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, deleted: true },
    });

    return reply.status(204).send();
  });
};
