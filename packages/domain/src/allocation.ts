import { DomainRuleError } from "./errors";

/**
 * Allocations: the organisation's formal assignment of a specific unit or plot to
 * a client, issued with an allocation letter.
 *
 * An allocation is deliberately kept distinct from a reservation. A reservation
 * is a hold and may lapse; an allocation is the organisation's decision to give
 * this client this unit, and it records whether it followed a reservation or was
 * made directly. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const ALLOCATION_STATUSES = ["DRAFT", "ISSUED", "ACCEPTED", "CANCELLED"] as const;
export type AllocationStatus = (typeof ALLOCATION_STATUSES)[number];

export function isAllocationStatus(value: string): value is AllocationStatus {
  return (ALLOCATION_STATUSES as readonly string[]).includes(value);
}

/** Statuses an allocation can never leave. */
export const TERMINAL_ALLOCATION_STATUSES: readonly AllocationStatus[] = ["ACCEPTED", "CANCELLED"];

export function isTerminalAllocationStatus(status: AllocationStatus): boolean {
  return TERMINAL_ALLOCATION_STATUSES.includes(status);
}

const ALLOCATION_TRANSITIONS: Record<AllocationStatus, readonly AllocationStatus[]> = {
  DRAFT: ["ISSUED", "CANCELLED"],
  ISSUED: ["ACCEPTED", "CANCELLED"],
  ACCEPTED: [],
  CANCELLED: [],
};

export function canTransitionAllocationStatus(
  from: AllocationStatus,
  to: AllocationStatus,
): boolean {
  return ALLOCATION_TRANSITIONS[from].includes(to);
}

export function assertAllocationStatusTransition(from: string, to: string): void {
  if (!isAllocationStatus(from) || !isAllocationStatus(to)) {
    throw new DomainRuleError("That is not an allocation status the platform recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The allocation is already "${to}".`);
  }

  if (!canTransitionAllocationStatus(from, to)) {
    throw new DomainRuleError(`An allocation cannot move from "${from}" to "${to}".`);
  }
}

/** An allocation can be issued to the client from a draft only. */
export function assertAllocationIssuable(status: AllocationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft allocation can be issued.");
  }
}

/** The client can accept an allocation only once it has been issued. */
export function assertAllocationAcceptable(status: AllocationStatus): void {
  if (status !== "ISSUED") {
    throw new DomainRuleError("Only an issued allocation can be accepted.");
  }
}

/** An allocation can be cancelled while it is a draft or issued. */
export function assertAllocationCancellable(status: AllocationStatus): void {
  if (status !== "DRAFT" && status !== "ISSUED") {
    throw new DomainRuleError("Only a draft or issued allocation can be cancelled.");
  }
}

/**
 * How an allocation came about. Recording the basis keeps allocation visibly
 * distinct from reservation: an allocation with a reservation behind it and one
 * made directly are both valid, but they are not the same thing.
 */
export type AllocationBasis = "RESERVATION" | "DIRECT";

export function allocationBasis(allocation: { reservationId?: string | null }): AllocationBasis {
  return allocation.reservationId ? "RESERVATION" : "DIRECT";
}
