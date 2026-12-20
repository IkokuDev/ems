import { DomainRuleError } from "./errors";

/**
 * Client actions: the work a client is asked to do — upload a document,
 * acknowledge something, respond to a decision, settle an instalment.
 *
 * The action centre a client sees is built from these records, and staff watch
 * the same records to see what is still outstanding. The lists mirror the
 * Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const CLIENT_ACTION_TYPES = [
  "DOCUMENT_UPLOAD",
  "DOCUMENT_ACKNOWLEDGE",
  "PAYMENT_DUE",
  "DECISION_RESPONSE",
  "INSPECTION_SCHEDULE",
  "SNAG_CONFIRM",
  "HANDOVER_STEP",
  "QUESTION_RESPONSE",
  "OTHER",
] as const;
export type ClientActionType = (typeof CLIENT_ACTION_TYPES)[number];

export const CLIENT_ACTION_STATUSES = ["OPEN", "IN_PROGRESS", "COMPLETE", "CANCELLED"] as const;
export type ClientActionStatus = (typeof CLIENT_ACTION_STATUSES)[number];

export function isClientActionType(value: string): value is ClientActionType {
  return (CLIENT_ACTION_TYPES as readonly string[]).includes(value);
}

export function isClientActionStatus(value: string): value is ClientActionStatus {
  return (CLIENT_ACTION_STATUSES as readonly string[]).includes(value);
}

/** An action is outstanding while it is open or in progress. */
export function isClientActionOpen(status: ClientActionStatus): boolean {
  return status === "OPEN" || status === "IN_PROGRESS";
}

/**
 * An action can be completed while it is open or in progress. A completed
 * action is already done, and a cancelled action is no longer wanted, so neither
 * can be completed again — a further need is a new action.
 */
export function assertClientActionCompletable(status: ClientActionStatus): void {
  if (status === "COMPLETE") {
    throw new DomainRuleError("This action has already been completed.");
  }
  if (status === "CANCELLED") {
    throw new DomainRuleError(
      "A cancelled action cannot be completed. Reopen it or raise a new action.",
    );
  }
}

/** A completed action cannot be cancelled — the client has already done the work. */
export function assertClientActionCancellable(status: ClientActionStatus): void {
  if (status === "COMPLETE") {
    throw new DomainRuleError("A completed action cannot be cancelled.");
  }
  if (status === "CANCELLED") {
    throw new DomainRuleError("This action is already cancelled.");
  }
}

/**
 * The actions a client sees: only those marked CLIENT, and never a cancelled
 * one, which would ask for work that is no longer wanted.
 */
export function clientVisibleActions<T extends { visibility: string; status: string }>(
  actions: readonly T[],
): T[] {
  return actions.filter(
    (action) => action.visibility === "CLIENT" && action.status !== "CANCELLED",
  );
}

/** The outstanding portion of the action centre: what the client still has to do. */
export function openClientActions<T extends { visibility: string; status: string }>(
  actions: readonly T[],
): T[] {
  return clientVisibleActions(actions).filter(
    (action) => action.status === "OPEN" || action.status === "IN_PROGRESS",
  );
}
