import { DomainRuleError } from "./errors";

/**
 * Snags: the defects an inspection leaves behind, and the rules that keep a
 * snag's lifecycle honest for both sides.
 *
 * A snag is raised — by staff or by the client through the portal — then the
 * organisation resolves it with a note and, where useful, evidence. The client
 * confirms the fix, or reopens it if the work is not done. A reopened snag goes
 * back to the organisation to resolve again, so a snag is never closed while a
 * client still disagrees. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const SNAG_STATUSES = ["OPEN", "RESOLVED", "CONFIRMED", "REOPENED"] as const;
export type SnagStatus = (typeof SNAG_STATUSES)[number];

export function isSnagStatus(value: string): value is SnagStatus {
  return (SNAG_STATUSES as readonly string[]).includes(value);
}

/**
 * The permitted moves for a snag: an open or reopened snag can be resolved; a
 * resolved snag can be confirmed by the client or reopened; a confirmed snag
 * can still be reopened if the fault returns.
 */
export const SNAG_TRANSITIONS: Record<SnagStatus, readonly SnagStatus[]> = {
  OPEN: ["RESOLVED"],
  RESOLVED: ["CONFIRMED", "REOPENED"],
  CONFIRMED: ["REOPENED"],
  REOPENED: ["RESOLVED"],
};

export function canTransitionSnag(from: SnagStatus, to: SnagStatus): boolean {
  return SNAG_TRANSITIONS[from].includes(to);
}

export function assertSnagTransition(from: SnagStatus, to: SnagStatus): void {
  if (!canTransitionSnag(from, to)) {
    throw new DomainRuleError(`A snag cannot move from ${from} to ${to}.`);
  }
}

/** A snag is outstanding while it is open or has been reopened. */
export function isSnagOpen(status: SnagStatus): boolean {
  return status === "OPEN" || status === "REOPENED";
}

export interface SnagDetails {
  title: string;
}

/** A snag reads as a line on a list, so it needs a title to say what it is. */
export function assertSnagDetails(details: SnagDetails): void {
  if (details.title.trim().length === 0) {
    throw new DomainRuleError("A snag needs a title describing what is wrong.");
  }
}

/** Only an outstanding snag is resolved; one already resolved is not resolved again. */
export function assertSnagResolvable(status: SnagStatus): void {
  if (!isSnagOpen(status)) {
    throw new DomainRuleError(
      "Only an open or reopened snag can be resolved. This one is already resolved or confirmed.",
    );
  }
}

/**
 * A snag is confirmed only once the organisation has resolved it — a client
 * cannot accept a fix that has not been made.
 */
export function assertSnagConfirmable(status: SnagStatus): void {
  if (status !== "RESOLVED") {
    throw new DomainRuleError("Only a resolved snag can be confirmed.");
  }
}

/** A resolved or confirmed snag can be reopened; an open one is already open. */
export function assertSnagReopenable(status: SnagStatus): void {
  if (status !== "RESOLVED" && status !== "CONFIRMED") {
    throw new DomainRuleError("Only a resolved or confirmed snag can be reopened.");
  }
}

export interface SnagSummary {
  total: number;
  open: number;
  resolved: number;
  confirmed: number;
  reopened: number;
  /** Snags still needing the organisation: open or reopened. */
  outstanding: number;
}

/** Roll a project's or a client's snags up for a badge or a header. */
export function summariseSnags(snags: readonly { status: SnagStatus }[]): SnagSummary {
  const open = snags.filter((snag) => snag.status === "OPEN").length;
  const resolved = snags.filter((snag) => snag.status === "RESOLVED").length;
  const confirmed = snags.filter((snag) => snag.status === "CONFIRMED").length;
  const reopened = snags.filter((snag) => snag.status === "REOPENED").length;

  return {
    total: snags.length,
    open,
    resolved,
    confirmed,
    reopened,
    outstanding: open + reopened,
  };
}
