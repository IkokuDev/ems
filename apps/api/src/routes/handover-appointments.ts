import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createHandoverAppointment,
  findOwnedHandoverAppointment,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listHandoverAppointmentsForProject,
  listHandoverItemsForProject,
  recordAuditEvent,
  setHandoverAppointmentStatus,
  softDeleteHandoverAppointment,
  updateHandoverAppointment,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertHandoverAppointmentCancellable,
  assertHandoverAppointmentCompletable,
  assertHandoverReadyForCompletion,
  normaliseOptionalText,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface HandoverAppointmentRoutesOptions {
  env: ServerEnv;
}

/**
 * Handover-appointment routes: the dated session at which a client is taken
 * through their unit.
 *
 * An appointment is scoped through its owning project, so another tenant's
 * appointment can never be reached even if its opaque id is known. Reads need
 * `client:read`; every write needs `client:manage`. Completing an appointment
 * is gated on the client's own checkout steps being done, so a handover screen
 * can never read "complete" over an unfinished checklist. (The client's own
 * confirmation and acceptance are the portal's job.)
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const handoverAppointmentIdSchema = z.object({ appointmentId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

const handoverAppointmentFields = {
  stakeholderId: optionalId,
  unitId: optionalId,
  scheduledFor: optionalDate,
  location: z.string().trim().max(200).nullish(),
  notes: optionalText(4000),
};

const createHandoverAppointmentSchema = z.object(handoverAppointmentFields);
const updateHandoverAppointmentSchema = z.object(handoverAppointmentFields).partial();

export const registerHandoverAppointmentRoutes: FastifyPluginAsync<
  HandoverAppointmentRoutesOptions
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

  async function assertUnitOnProject(
    organisationId: string,
    projectId: string,
    unitId: string | null | undefined,
  ): Promise<void> {
    if (unitId === null || unitId === undefined) {
      return;
    }
    const owned = await findOwnedUnitProject(prisma, organisationId, unitId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
    }
  }

  async function requireAppointment(organisationId: string, appointmentId: string) {
    const appointment = await findOwnedHandoverAppointment(prisma, organisationId, appointmentId);
    if (!appointment) {
      throw notFound("Handover appointment");
    }
    return appointment;
  }

  /**
   * The checkout steps that gate this handover: the project-wide steps plus the
   * ones tied to the same stakeholder. Any still-open step refuses completion.
   */
  async function assertHandoverReady(
    organisationId: string,
    projectId: string,
    stakeholderId: string | null,
  ): Promise<void> {
    const items = await listHandoverItemsForProject(prisma, organisationId, projectId);
    const scoped = items.filter(
      (item) => item.stakeholderId === null || item.stakeholderId === stakeholderId,
    );
    assertHandoverReadyForCompletion(scoped.map((item) => ({ status: item.status })));
  }

  app.get("/projects/:projectId/handover-appointments", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const appointments = await listHandoverAppointmentsForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ appointments });
  });

  app.post("/projects/:projectId/handover-appointments", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createHandoverAppointmentSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);

    const appointment = await createHandoverAppointment(prisma, {
      projectId,
      stakeholderId: input.stakeholderId ?? null,
      unitId: input.unitId ?? null,
      scheduledFor: input.scheduledFor ?? null,
      location: input.location ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverAppointmentCreated,
      entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
      entityId: appointment.id,
      metadata: { projectId, stakeholderId: appointment.stakeholderId },
    });

    return reply.status(201).send({ appointment });
  });

  app.patch("/handover-appointments/:appointmentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { appointmentId } = handoverAppointmentIdSchema.parse(request.params);
    const input = updateHandoverAppointmentSchema.parse(request.body);

    const existing = await requireAppointment(context.organisationId, appointmentId);

    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );
    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);

    const appointment = await updateHandoverAppointment(
      prisma,
      context.organisationId,
      appointmentId,
      {
        ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
        ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
        ...(input.scheduledFor === undefined ? {} : { scheduledFor: input.scheduledFor }),
        ...(input.location === undefined ? {} : { location: input.location }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
      },
    );

    if (!appointment) {
      throw notFound("Handover appointment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverAppointmentUpdated,
      entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
      entityId: appointment.id,
      metadata: { projectId: appointment.projectId, changed: Object.keys(input) },
    });

    return reply.send({ appointment });
  });

  app.post("/handover-appointments/:appointmentId/complete", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { appointmentId } = handoverAppointmentIdSchema.parse(request.params);

    const existing = await requireAppointment(context.organisationId, appointmentId);
    assertHandoverAppointmentCompletable(existing.status);
    await assertHandoverReady(context.organisationId, existing.projectId, existing.stakeholderId);

    const appointment = await setHandoverAppointmentStatus(
      prisma,
      context.organisationId,
      appointmentId,
      "COMPLETED",
    );
    if (!appointment) {
      throw notFound("Handover appointment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverAppointmentCompleted,
      entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
      entityId: appointment.id,
      metadata: { projectId: appointment.projectId },
    });

    return reply.send({ appointment });
  });

  app.post("/handover-appointments/:appointmentId/cancel", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { appointmentId } = handoverAppointmentIdSchema.parse(request.params);

    const existing = await requireAppointment(context.organisationId, appointmentId);
    assertHandoverAppointmentCancellable(existing.status);

    const appointment = await setHandoverAppointmentStatus(
      prisma,
      context.organisationId,
      appointmentId,
      "CANCELLED",
    );
    if (!appointment) {
      throw notFound("Handover appointment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverAppointmentCancelled,
      entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
      entityId: appointment.id,
      metadata: { projectId: appointment.projectId },
    });

    return reply.send({ appointment });
  });

  app.delete("/handover-appointments/:appointmentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { appointmentId } = handoverAppointmentIdSchema.parse(request.params);

    await requireAppointment(context.organisationId, appointmentId);

    const removed = await softDeleteHandoverAppointment(
      prisma,
      context.organisationId,
      appointmentId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Handover appointment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.handoverAppointmentDeleted,
      entityType: AUDIT_ENTITY_TYPES.handoverAppointment,
      entityId: removed.id,
      metadata: { projectId: removed.projectId },
    });

    return reply.status(204).send();
  });
};
