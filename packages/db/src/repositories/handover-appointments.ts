import type { HandoverAppointmentStatus, Prisma, PrismaClient } from "@prisma/client";

/**
 * Handover-appointment repository: the dated session at which a client is taken
 * through their unit, and the two-sided record of it.
 *
 * An appointment hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship.
 */

const handoverAppointmentSelect = {
  id: true,
  projectId: true,
  stakeholderId: true,
  unitId: true,
  status: true,
  scheduledFor: true,
  location: true,
  notes: true,
  confirmedAt: true,
  confirmedByUserId: true,
  acceptedAt: true,
  acceptedByUserId: true,
  exceptionNote: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  stakeholder: { select: { id: true, name: true } },
} satisfies Prisma.HandoverAppointmentSelect;

export type HandoverAppointmentRecord = Prisma.HandoverAppointmentGetPayload<{
  select: typeof handoverAppointmentSelect;
}>;

export function listHandoverAppointmentsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.handoverAppointment.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    select: handoverAppointmentSelect,
  });
}

/** Portal view: the appointments tied to a client's own relationship. */
export function listHandoverAppointmentsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.handoverAppointment.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ scheduledFor: "asc" }, { createdAt: "asc" }],
    select: handoverAppointmentSelect,
  });
}

export function findOwnedHandoverAppointment(
  db: PrismaClient,
  organisationId: string,
  appointmentId: string,
) {
  return db.handoverAppointment.findFirst({
    where: { id: appointmentId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: handoverAppointmentSelect,
  });
}

/** Portal view: one of the client's own appointments, or `null`. */
export function findPortalHandoverAppointment(
  db: PrismaClient,
  stakeholderId: string,
  appointmentId: string,
) {
  return db.handoverAppointment.findFirst({
    where: { id: appointmentId, stakeholderId, deletedAt: null },
    select: handoverAppointmentSelect,
  });
}

export interface HandoverAppointmentCreateInput {
  projectId: string;
  stakeholderId?: string | null;
  unitId?: string | null;
  status?: HandoverAppointmentStatus;
  scheduledFor?: Date | null;
  location?: string | null;
  notes?: string | null;
  createdByUserId?: string | null;
}

export function createHandoverAppointment(db: PrismaClient, input: HandoverAppointmentCreateInput) {
  return db.handoverAppointment.create({
    data: {
      projectId: input.projectId,
      stakeholderId: input.stakeholderId ?? null,
      unitId: input.unitId ?? null,
      ...(input.status ? { status: input.status } : {}),
      scheduledFor: input.scheduledFor ?? null,
      location: input.location ?? null,
      notes: input.notes ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: handoverAppointmentSelect,
  });
}

export interface HandoverAppointmentUpdateInput {
  stakeholderId?: string | null;
  unitId?: string | null;
  scheduledFor?: Date | null;
  location?: string | null;
  notes?: string | null;
}

export async function updateHandoverAppointment(
  db: PrismaClient,
  organisationId: string,
  appointmentId: string,
  data: HandoverAppointmentUpdateInput,
) {
  const owned = await findOwnedHandoverAppointment(db, organisationId, appointmentId);
  if (!owned) {
    return null;
  }

  return db.handoverAppointment.update({
    where: { id: appointmentId },
    data,
    select: handoverAppointmentSelect,
  });
}

/** Staff-side status moves: completing or cancelling an appointment. */
export async function setHandoverAppointmentStatus(
  db: PrismaClient,
  organisationId: string,
  appointmentId: string,
  status: HandoverAppointmentStatus,
) {
  const owned = await findOwnedHandoverAppointment(db, organisationId, appointmentId);
  if (!owned) {
    return null;
  }

  return db.handoverAppointment.update({
    where: { id: appointmentId },
    data: { status },
    select: handoverAppointmentSelect,
  });
}

/** The client confirms the appointment. */
export async function confirmPortalHandoverAppointment(
  db: PrismaClient,
  stakeholderId: string,
  appointmentId: string,
  input: { confirmedByUserId: string; at: Date },
) {
  const owned = await findPortalHandoverAppointment(db, stakeholderId, appointmentId);
  if (!owned) {
    return null;
  }

  return db.handoverAppointment.update({
    where: { id: appointmentId },
    data: {
      status: "CONFIRMED",
      confirmedByUserId: input.confirmedByUserId,
      confirmedAt: input.at,
    },
    select: handoverAppointmentSelect,
  });
}

/** The client accepts the handover, or records an exception. */
export async function acceptPortalHandoverAppointment(
  db: PrismaClient,
  stakeholderId: string,
  appointmentId: string,
  input: { acceptedByUserId: string; exceptionNote?: string | null; at: Date },
) {
  const owned = await findPortalHandoverAppointment(db, stakeholderId, appointmentId);
  if (!owned) {
    return null;
  }

  return db.handoverAppointment.update({
    where: { id: appointmentId },
    data: {
      acceptedByUserId: input.acceptedByUserId,
      acceptedAt: input.at,
      exceptionNote: input.exceptionNote ?? null,
    },
    select: handoverAppointmentSelect,
  });
}

export async function softDeleteHandoverAppointment(
  db: PrismaClient,
  organisationId: string,
  appointmentId: string,
  at: Date,
) {
  const owned = await findOwnedHandoverAppointment(db, organisationId, appointmentId);
  if (!owned) {
    return null;
  }

  return db.handoverAppointment.update({
    where: { id: appointmentId },
    data: { deletedAt: at },
    select: { id: true, projectId: true },
  });
}
