import { DomainRuleError } from "./errors";

/**
 * Reservations: a held interest in a unit or plot, ahead of an allocation.
 *
 * A reservation is deliberately not ownership. It is a time-limited hold with an
 * optional amount, an agreed price, and a cancellation/refund trail; the model
 * keeps reservation, allocation, contract, payment, and handover as distinct
 * steps. Two active reservations must never point at the same unit unless an
 * authorised override is recorded. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const RESERVATION_STATUSES = [
  "DRAFT",
  "ACTIVE",
  "EXPIRED",
  "CANCELLED",
  "CONVERTED",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const REFUND_STATUSES = ["NOT_APPLICABLE", "PENDING", "PARTIAL", "REFUNDED"] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export function isReservationStatus(value: string): value is ReservationStatus {
  return (RESERVATION_STATUSES as readonly string[]).includes(value);
}

export function isRefundStatus(value: string): value is RefundStatus {
  return (REFUND_STATUSES as readonly string[]).includes(value);
}

/** The status that holds a unit against other buyers. */
export function isReservationActive(status: ReservationStatus): boolean {
  return status === "ACTIVE";
}

/** Statuses a reservation can never leave. */
export const TERMINAL_RESERVATION_STATUSES: readonly ReservationStatus[] = [
  "EXPIRED",
  "CANCELLED",
  "CONVERTED",
];

export function isTerminalReservationStatus(status: ReservationStatus): boolean {
  return TERMINAL_RESERVATION_STATUSES.includes(status);
}

const RESERVATION_TRANSITIONS: Record<ReservationStatus, readonly ReservationStatus[]> = {
  DRAFT: ["ACTIVE", "CANCELLED"],
  ACTIVE: ["EXPIRED", "CANCELLED", "CONVERTED"],
  EXPIRED: [],
  CANCELLED: [],
  CONVERTED: [],
};

export function canTransitionReservationStatus(
  from: ReservationStatus,
  to: ReservationStatus,
): boolean {
  return RESERVATION_TRANSITIONS[from].includes(to);
}

export function assertReservationStatusTransition(from: string, to: string): void {
  if (!isReservationStatus(from) || !isReservationStatus(to)) {
    throw new DomainRuleError("That is not a reservation status the platform recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The reservation is already "${to}".`);
  }

  if (!canTransitionReservationStatus(from, to)) {
    throw new DomainRuleError(`A reservation cannot move from "${from}" to "${to}".`);
  }
}

/** A reservation becomes active — and holds the unit — from a draft only. */
export function assertReservationActivatable(status: ReservationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft reservation can be activated.");
  }
}

/** A reservation can be cancelled while it is a draft or active. */
export function assertReservationCancellable(status: ReservationStatus): void {
  if (status !== "DRAFT" && status !== "ACTIVE") {
    throw new DomainRuleError("Only a draft or active reservation can be cancelled.");
  }
}

/** A reservation is turned into an allocation only while it is active. */
export function assertReservationConvertible(status: ReservationStatus): void {
  if (status !== "ACTIVE") {
    throw new DomainRuleError("Only an active reservation can be allocated.");
  }
}

export interface ReservationDetails {
  reservationAmount?: number | null;
  approvedPrice?: number | null;
  reservationDate?: Date | string | null;
  expiresAt?: Date | string | null;
}

/** Amounts cannot be negative and an expiry must fall after the reservation date. */
export function assertReservationDetails(details: ReservationDetails): void {
  if (details.reservationAmount != null && details.reservationAmount < 0) {
    throw new DomainRuleError("A reservation amount cannot be negative.");
  }

  if (details.approvedPrice != null && details.approvedPrice < 0) {
    throw new DomainRuleError("An approved price cannot be negative.");
  }

  if (details.reservationDate && details.expiresAt) {
    const from = new Date(details.reservationDate);
    const until = new Date(details.expiresAt);
    if (
      Number.isFinite(from.getTime()) &&
      Number.isFinite(until.getTime()) &&
      until.getTime() <= from.getTime()
    ) {
      throw new DomainRuleError("A reservation must expire after the date it was made.");
    }
  }
}

/** An active reservation whose expiry has passed has lapsed. */
export function isReservationExpired(
  expiresAt: string | Date | null,
  status: ReservationStatus,
  now: Date,
): boolean {
  if (!expiresAt || status !== "ACTIVE") {
    return false;
  }

  const expiry = new Date(expiresAt);
  return Number.isFinite(expiry.getTime()) && expiry.getTime() < now.getTime();
}

export interface ReservationConflictCandidate {
  unitId: string;
}

export interface ExistingReservationLike {
  id?: string;
  unitId: string;
  status: ReservationStatus;
}

/**
 * Guard against two active reservations on the same unit. A conflict is only
 * allowed when an override is explicitly requested, and the caller then records
 * who authorised it and why. The message names the unit so staff can act on it.
 */
export function assertNoConflictingReservation(
  candidate: ReservationConflictCandidate,
  existing: readonly ExistingReservationLike[],
  options: { override?: boolean; unitLabel?: string } = {},
): void {
  const clash = existing.find(
    (reservation) =>
      reservation.unitId === candidate.unitId && isReservationActive(reservation.status),
  );

  if (clash && !options.override) {
    const label = options.unitLabel ? ` "${options.unitLabel}"` : "";
    throw new DomainRuleError(
      `Unit${label} already has an active reservation. Cancel it, or record an authorised override.`,
    );
  }
}

/**
 * The reservations a client sees: only those the organisation marked
 * client-visible and has actually activated. A draft never appears.
 */
export function clientVisibleReservations<
  T extends { clientVisible: boolean; status: ReservationStatus },
>(reservations: readonly T[]): T[] {
  return reservations.filter(
    (reservation) => reservation.clientVisible && reservation.status !== "DRAFT",
  );
}
