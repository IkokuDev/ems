import { DomainRuleError } from "./errors";

/**
 * Client decisions: a choice the client is asked to make — a finish, an upgrade,
 * a layout change, or a client variation.
 *
 * A decision is drafted and reviewed internally; only one that has been made
 * available with client visibility appears in the portal. A client variation
 * references the existing `Variation`, so an approved variation continues to use
 * the established variation rules rather than a parallel set. The lists mirror
 * the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const CLIENT_DECISION_TYPES = [
  "FINISH_SELECTION",
  "SPECIFICATION",
  "UPGRADE",
  "LAYOUT",
  "CLIENT_VARIATION",
  "DEVELOPER_NOTICE",
  "OTHER",
] as const;
export type ClientDecisionType = (typeof CLIENT_DECISION_TYPES)[number];

export const CLIENT_DECISION_STATUSES = [
  "DRAFT",
  "AWAITING_RESPONSE",
  "APPROVED",
  "REJECTED",
  "EXPIRED",
  "WITHDRAWN",
] as const;
export type ClientDecisionStatus = (typeof CLIENT_DECISION_STATUSES)[number];

export function isClientDecisionType(value: string): value is ClientDecisionType {
  return (CLIENT_DECISION_TYPES as readonly string[]).includes(value);
}

export function isClientDecisionStatus(value: string): value is ClientDecisionStatus {
  return (CLIENT_DECISION_STATUSES as readonly string[]).includes(value);
}

/** A decision may be changed only while it is still a draft. */
export function assertClientDecisionEditable(status: ClientDecisionStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError(
      "A decision can be changed only while it is a draft. Raise a new decision to ask again.",
    );
  }
}

/** A draft may be made available to the client, which puts it awaiting a response. */
export function assertClientDecisionPublishable(status: ClientDecisionStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft decision can be made available to the client.");
  }
}

/** A decision can be withdrawn while it is a draft or still awaiting a response. */
export function assertClientDecisionWithdrawable(status: ClientDecisionStatus): void {
  if (status !== "DRAFT" && status !== "AWAITING_RESPONSE") {
    throw new DomainRuleError("Only a draft or awaiting decision can be withdrawn.");
  }
}

/** The client can respond only to a decision that is awaiting their response. */
export function assertClientDecisionRespondable(status: ClientDecisionStatus): void {
  if (status !== "AWAITING_RESPONSE") {
    throw new DomainRuleError("Only a decision awaiting a response can be answered.");
  }
}

/**
 * The client acknowledges the revised cost and schedule of a decision they have
 * already answered — the explicit "I have seen what this changes" step. It is
 * available once an answer is recorded and only once.
 */
export function assertClientDecisionAcknowledgeable(
  status: ClientDecisionStatus,
  acknowledgedAt: Date | string | null,
): void {
  if (status !== "APPROVED" && status !== "REJECTED") {
    throw new DomainRuleError(
      "You can acknowledge the revised cost and schedule once you have answered the decision.",
    );
  }

  if (acknowledgedAt) {
    throw new DomainRuleError("You have already acknowledged this decision.");
  }
}

/**
 * A decision with an expiry date lapses once that date has passed — but only
 * while it is still awaiting a response, so a recorded answer never expires
 * underneath the client.
 */
export function isClientDecisionExpired(
  expiresAt: string | null,
  status: ClientDecisionStatus,
  now: Date,
): boolean {
  if (!expiresAt || status !== "AWAITING_RESPONSE") {
    return false;
  }

  const expiry = new Date(expiresAt);
  return Number.isFinite(expiry.getTime()) && expiry.getTime() < now.getTime();
}

/**
 * The decisions a client sees: only those marked CLIENT that have been made
 * available. A draft is never shown, and a withdrawn decision is removed.
 */
export function clientVisibleDecisions<T extends { visibility: string; status: string }>(
  decisions: readonly T[],
): T[] {
  return decisions.filter(
    (decision) =>
      decision.visibility === "CLIENT" &&
      decision.status !== "DRAFT" &&
      decision.status !== "WITHDRAWN",
  );
}
