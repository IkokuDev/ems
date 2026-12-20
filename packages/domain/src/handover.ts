import { DomainRuleError } from "./errors";

/**
 * The client handover checklist: the vocabulary shared by the API and the web
 * application, and the roll-up the portal shows.
 *
 * The list mirrors the Prisma enum in `packages/db/prisma/schema.prisma`.
 */

export const HANDOVER_STATUSES = ["PENDING", "IN_PROGRESS", "COMPLETE", "NOT_APPLICABLE"] as const;
export type HandoverStatus = (typeof HANDOVER_STATUSES)[number];

export function isHandoverStatus(value: string): value is HandoverStatus {
  return (HANDOVER_STATUSES as readonly string[]).includes(value);
}

export interface HandoverItemStatus {
  status: HandoverStatus;
}

export interface HandoverSummary {
  total: number;
  complete: number;
  inProgress: number;
  pending: number;
  notApplicable: number;
  /** Steps that count toward completion (everything except not-applicable). */
  outstanding: number;
  /** Completed share of the steps that count, 0–100, rounded to a whole number. */
  percentComplete: number;
}

/** A step reads as a sequence, so a blank label is never useful. */
export function assertHandoverLabel(label: string): void {
  if (label.trim().length === 0) {
    throw new DomainRuleError("A handover step needs a label.");
  }
}

/**
 * Roll a checklist up for the portal: how far through it is, counting only the
 * steps that still apply. `NOT_APPLICABLE` steps are excluded from the
 * denominator so a step that does not apply never holds the percentage back.
 */
export function summariseHandover(items: readonly HandoverItemStatus[]): HandoverSummary {
  const total = items.length;
  const complete = items.filter((item) => item.status === "COMPLETE").length;
  const inProgress = items.filter((item) => item.status === "IN_PROGRESS").length;
  const pending = items.filter((item) => item.status === "PENDING").length;
  const notApplicable = items.filter((item) => item.status === "NOT_APPLICABLE").length;

  const applicable = total - notApplicable;
  const percentComplete = applicable === 0 ? 0 : Math.round((complete / applicable) * 100);

  return {
    total,
    complete,
    inProgress,
    pending,
    notApplicable,
    outstanding: applicable - complete,
    percentComplete,
  };
}

/**
 * A handover cannot be shown as complete while any step that still applies is
 * open. This is the guard that stops a handover screen from reading "done"
 * over an unfinished checklist; it is enforced wherever a handover is marked
 * complete or accepted.
 */
export function assertHandoverReadyForCompletion(items: readonly HandoverItemStatus[]): void {
  const summary = summariseHandover(items);

  if (summary.outstanding > 0) {
    throw new DomainRuleError(
      `${summary.outstanding} handover step${summary.outstanding === 1 ? "" : "s"} ` +
        "are still open. Complete every applicable step before the handover is marked done.",
    );
  }
}
