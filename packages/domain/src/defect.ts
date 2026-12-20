import { DomainRuleError } from "./errors";

/**
 * Defects and after-sales.
 *
 * A defect case is the client's after-sales report against an authorised unit
 * (or a shared asset): the organisation classifies and assigns it, responds,
 * resolves it with evidence, and the client either confirms the fix or reopens
 * the case. Either side can escalate. A defect is never closed while the client
 * still disagrees, and a case is never confirmed before it has been resolved.
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const DEFECT_STATUSES = [
  "REPORTED",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CONFIRMED",
  "REOPENED",
  "ESCALATED",
  "CLOSED",
] as const;
export type DefectStatus = (typeof DEFECT_STATUSES)[number];

export function isDefectStatus(value: string): value is DefectStatus {
  return (DEFECT_STATUSES as readonly string[]).includes(value);
}

/** The permitted moves for a defect case. */
export const DEFECT_TRANSITIONS: Record<DefectStatus, readonly DefectStatus[]> = {
  REPORTED: ["ACKNOWLEDGED", "ESCALATED"],
  ACKNOWLEDGED: ["IN_PROGRESS", "ESCALATED"],
  IN_PROGRESS: ["RESOLVED", "ESCALATED"],
  RESOLVED: ["CONFIRMED", "REOPENED", "ESCALATED"],
  REOPENED: ["IN_PROGRESS", "ESCALATED"],
  ESCALATED: ["ACKNOWLEDGED", "IN_PROGRESS"],
  CONFIRMED: ["CLOSED", "REOPENED"],
  CLOSED: [],
};

export function canTransitionDefect(from: DefectStatus, to: DefectStatus): boolean {
  return DEFECT_TRANSITIONS[from].includes(to);
}

export function assertDefectTransition(from: DefectStatus, to: DefectStatus): void {
  if (!canTransitionDefect(from, to)) {
    throw new DomainRuleError(`A defect case cannot move from ${from} to ${to}.`);
  }
}

/** A case is outstanding until it is confirmed and closed. */
export function isDefectOpen(status: DefectStatus): boolean {
  return status !== "CONFIRMED" && status !== "CLOSED";
}

/** Whether the organisation is currently working the case (or should be). */
export function isDefectInProgressStatus(status: DefectStatus): boolean {
  return status === "ACKNOWLEDGED" || status === "IN_PROGRESS" || status === "REOPENED";
}

export const DEFECT_CATEGORIES = [
  "STRUCTURAL",
  "MEP",
  "FINISHING",
  "WATERPROOFING",
  "DOORS_WINDOWS",
  "ELECTRICAL",
  "PLUMBING",
  "EXTERNAL",
  "OTHER",
] as const;
export type DefectCategory = (typeof DEFECT_CATEGORIES)[number];

export function isDefectCategory(value: string): value is DefectCategory {
  return (DEFECT_CATEGORIES as readonly string[]).includes(value);
}

export const DEFECT_SEVERITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type DefectSeverity = (typeof DEFECT_SEVERITIES)[number];

export function isDefectSeverity(value: string): value is DefectSeverity {
  return (DEFECT_SEVERITIES as readonly string[]).includes(value);
}

export interface DefectDetails {
  title: string;
}

/** A defect reads as a line on a list, so it needs a title to say what is wrong. */
export function assertDefectDetails(details: DefectDetails): void {
  if (details.title.trim().length === 0) {
    throw new DomainRuleError("A defect needs a title describing what is wrong.");
  }
}

/** Only a case the organisation still holds open can be acknowledged. */
export function assertDefectAcknowledgeable(status: DefectStatus): void {
  if (status !== "REPORTED" && status !== "ESCALATED") {
    throw new DomainRuleError("Only a reported or escalated defect can be acknowledged.");
  }
}

/** Only an acknowledged, reopened, or escalated case is worked; it then resolves. */
export function assertDefectResolvable(status: DefectStatus): void {
  if (!isDefectInProgressStatus(status)) {
    throw new DomainRuleError(
      "Only a case the organisation is working can be resolved. This one is not in progress.",
    );
  }
}

/**
 * A case is confirmed only once the organisation has resolved it — a client
 * cannot accept a fix that has not been made.
 */
export function assertDefectConfirmable(status: DefectStatus): void {
  if (status !== "RESOLVED") {
    throw new DomainRuleError("Only a resolved defect can be confirmed.");
  }
}

/** A resolved or confirmed case can be reopened; an open one is already open. */
export function assertDefectReopenable(status: DefectStatus): void {
  if (status !== "RESOLVED" && status !== "CONFIRMED") {
    throw new DomainRuleError("Only a resolved or confirmed defect can be reopened.");
  }
}

/** A confirmed case can be closed; a case still being worked cannot. */
export function assertDefectCloseable(status: DefectStatus): void {
  if (status !== "CONFIRMED") {
    throw new DomainRuleError("Only a confirmed defect can be closed.");
  }
}

/** Anything not yet settled can be escalated. */
export function assertDefectEscalatable(status: DefectStatus): void {
  if (status === "CLOSED") {
    throw new DomainRuleError("A closed defect can no longer be escalated.");
  }
}

export interface DefectSummary {
  total: number;
  reported: number;
  acknowledged: number;
  inProgress: number;
  resolved: number;
  confirmed: number;
  reopened: number;
  escalated: number;
  closed: number;
  /** Cases still needing attention: everything not confirmed or closed. */
  outstanding: number;
}

/** Roll a project's or a client's defect cases up for a dashboard or a header. */
export function summariseDefects(defects: readonly { status: DefectStatus }[]): DefectSummary {
  const count = (status: DefectStatus) => defects.filter((d) => d.status === status).length;

  const reported = count("REPORTED");
  const acknowledged = count("ACKNOWLEDGED");
  const inProgress = count("IN_PROGRESS");
  const resolved = count("RESOLVED");
  const confirmed = count("CONFIRMED");
  const reopened = count("REOPENED");
  const escalated = count("ESCALATED");
  const closed = count("CLOSED");

  return {
    total: defects.length,
    reported,
    acknowledged,
    inProgress,
    resolved,
    confirmed,
    reopened,
    escalated,
    closed,
    outstanding: defects.filter((d) => isDefectOpen(d.status)).length,
  };
}
