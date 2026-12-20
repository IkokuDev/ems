import { DomainRuleError } from "./errors";

/**
 * Management transfers: the handover of responsibility for an estate's shared
 * assets from one party to the next — typically from the developer to a
 * residents' association, or from an association to a managing agent.
 *
 * The foundation is deliberately small. A transfer records who is handing over
 * and who is taking on, an effective date, and a checklist of the steps that
 * must be in place before responsibility moves. A transfer is never completed
 * while a checklist step is open, and a completed transfer is retained so the
 * chain of responsibility is never lost. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const MANAGEMENT_TRANSFER_TYPES = [
  "DEVELOPER_TO_ASSOCIATION",
  "DEVELOPER_TO_MANAGER",
  "ASSOCIATION_TO_MANAGER",
  "MANAGER_TO_MANAGER",
  "OTHER",
] as const;
export type ManagementTransferType = (typeof MANAGEMENT_TRANSFER_TYPES)[number];

export function isManagementTransferType(value: string): value is ManagementTransferType {
  return (MANAGEMENT_TRANSFER_TYPES as readonly string[]).includes(value);
}

export const MANAGEMENT_TRANSFER_STATUSES = [
  "DRAFT",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
] as const;
export type ManagementTransferStatus = (typeof MANAGEMENT_TRANSFER_STATUSES)[number];

export function isManagementTransferStatus(value: string): value is ManagementTransferStatus {
  return (MANAGEMENT_TRANSFER_STATUSES as readonly string[]).includes(value);
}

export const MANAGEMENT_TRANSFER_ITEM_STATUSES = [
  "PENDING",
  "IN_PROGRESS",
  "COMPLETE",
  "NOT_APPLICABLE",
] as const;
export type ManagementTransferItemStatus = (typeof MANAGEMENT_TRANSFER_ITEM_STATUSES)[number];

export function isManagementTransferItemStatus(
  value: string,
): value is ManagementTransferItemStatus {
  return (MANAGEMENT_TRANSFER_ITEM_STATUSES as readonly string[]).includes(value);
}

/** The permitted moves for a management transfer. */
export const MANAGEMENT_TRANSFER_TRANSITIONS: Record<
  ManagementTransferStatus,
  readonly ManagementTransferStatus[]
> = {
  DRAFT: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export function canTransitionManagementTransfer(
  from: ManagementTransferStatus,
  to: ManagementTransferStatus,
): boolean {
  return MANAGEMENT_TRANSFER_TRANSITIONS[from].includes(to);
}

export function assertManagementTransferTransition(
  from: ManagementTransferStatus,
  to: ManagementTransferStatus,
): void {
  if (!canTransitionManagementTransfer(from, to)) {
    throw new DomainRuleError(`A management transfer cannot move from ${from} to ${to}.`);
  }
}

export interface ManagementTransferDetails {
  fromPartyName: string;
  toPartyName: string;
}

/** A handover names both the party leaving and the party arriving. */
export function assertManagementTransferDetails(details: ManagementTransferDetails): void {
  if (details.fromPartyName.trim().length === 0) {
    throw new DomainRuleError("A management transfer needs the party handing over.");
  }
  if (details.toPartyName.trim().length === 0) {
    throw new DomainRuleError("A management transfer needs the party taking on.");
  }
}

/** An item is done when it is complete or has been marked not applicable. */
export function isManagementTransferItemSettled(status: ManagementTransferItemStatus): boolean {
  return status === "COMPLETE" || status === "NOT_APPLICABLE";
}

/**
 * Responsibility moves only when nothing is left to do: every checklist step is
 * complete or not applicable, and an effective date is recorded so the handover
 * is dated in the responsibility history.
 */
export function assertManagementTransferCompletable(
  items: readonly { status: ManagementTransferItemStatus }[],
  effectiveDate: Date | string | null,
): void {
  const open = items.filter((item) => !isManagementTransferItemSettled(item.status));
  if (open.length > 0) {
    throw new DomainRuleError(
      "A management transfer cannot complete while a checklist step is outstanding.",
    );
  }
  if (!effectiveDate) {
    throw new DomainRuleError("A management transfer needs an effective date to complete.");
  }
}

export interface ManagementTransferSummary {
  total: number;
  pending: number;
  inProgress: number;
  complete: number;
  notApplicable: number;
  /** Steps still to do: everything not complete and not marked not applicable. */
  outstanding: number;
}

/** Roll a transfer's checklist up for a progress note. */
export function summariseManagementTransfer(
  items: readonly { status: ManagementTransferItemStatus }[],
): ManagementTransferSummary {
  const count = (status: ManagementTransferItemStatus) =>
    items.filter((item) => item.status === status).length;

  return {
    total: items.length,
    pending: count("PENDING"),
    inProgress: count("IN_PROGRESS"),
    complete: count("COMPLETE"),
    notApplicable: count("NOT_APPLICABLE"),
    outstanding: items.filter((item) => !isManagementTransferItemSettled(item.status)).length,
  };
}
