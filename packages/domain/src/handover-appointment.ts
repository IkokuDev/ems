import { DomainRuleError } from "./errors";

/**
 * Handover appointments: the meeting at which a completed home is handed over,
 * and the two-sided record of it.
 *
 * An appointment is scheduled, confirmed by the client, then completed. The
 * client accepts the handover — or records an exception. The lists mirror the
 * Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const HANDOVER_APPOINTMENT_STATUSES = [
  "SCHEDULED",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;
export type HandoverAppointmentStatus = (typeof HANDOVER_APPOINTMENT_STATUSES)[number];

export function isHandoverAppointmentStatus(value: string): value is HandoverAppointmentStatus {
  return (HANDOVER_APPOINTMENT_STATUSES as readonly string[]).includes(value);
}

/**
 * The permitted moves for a handover appointment. A completed appointment is
 * final; a cancelled one is not reopened — a new appointment is raised instead.
 */
export const HANDOVER_APPOINTMENT_TRANSITIONS: Record<
  HandoverAppointmentStatus,
  readonly HandoverAppointmentStatus[]
> = {
  SCHEDULED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionHandoverAppointment(
  from: HandoverAppointmentStatus,
  to: HandoverAppointmentStatus,
): boolean {
  return HANDOVER_APPOINTMENT_TRANSITIONS[from].includes(to);
}

export function assertHandoverAppointmentTransition(
  from: HandoverAppointmentStatus,
  to: HandoverAppointmentStatus,
): void {
  if (!canTransitionHandoverAppointment(from, to)) {
    throw new DomainRuleError(`A handover appointment cannot move from ${from} to ${to}.`);
  }
}

/** Only a scheduled appointment awaits the client's confirmation. */
export function assertHandoverAppointmentConfirmable(status: HandoverAppointmentStatus): void {
  if (status !== "SCHEDULED") {
    throw new DomainRuleError("Only a scheduled handover appointment can be confirmed.");
  }
}

/** An appointment is completed only once the client has confirmed it. */
export function assertHandoverAppointmentCompletable(status: HandoverAppointmentStatus): void {
  if (status !== "CONFIRMED") {
    throw new DomainRuleError("Only a confirmed handover appointment can be completed.");
  }
}

/** A scheduled or confirmed appointment can be cancelled; a completed one cannot. */
export function assertHandoverAppointmentCancellable(status: HandoverAppointmentStatus): void {
  if (status === "COMPLETED") {
    throw new DomainRuleError("A completed handover appointment cannot be cancelled.");
  }
  if (status === "CANCELLED") {
    throw new DomainRuleError("This handover appointment is already cancelled.");
  }
}

/**
 * The client accepts the handover — or records an exception — only once the
 * appointment has actually happened, and only once.
 */
export function assertHandoverAppointmentAcceptable(input: {
  status: HandoverAppointmentStatus;
  acceptedAt: Date | string | null;
}): void {
  if (input.status !== "COMPLETED") {
    throw new DomainRuleError("A handover can be accepted only once the appointment is completed.");
  }
  if (input.acceptedAt) {
    throw new DomainRuleError("This handover has already been accepted.");
  }
}
