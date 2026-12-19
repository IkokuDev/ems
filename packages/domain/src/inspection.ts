import { DomainRuleError } from "./errors";

/**
 * Inspections offered to a client: the vocabulary shared by the API and the web
 * application, and the invariant that keeps an inspection's outcome consistent
 * with the snags it left open.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const INSPECTION_TYPES = ["STRUCTURAL", "MEP", "SNAGGING", "PRE_HANDOVER", "FINAL"] as const;
export type InspectionType = (typeof INSPECTION_TYPES)[number];

export const INSPECTION_STATUSES = [
  "SCHEDULED",
  "IN_PROGRESS",
  "COMPLETED",
  "COMPLETED_WITH_SNAGS",
  "CANCELLED",
] as const;
export type InspectionStatus = (typeof INSPECTION_STATUSES)[number];

export function isInspectionType(value: string): value is InspectionType {
  return (INSPECTION_TYPES as readonly string[]).includes(value);
}

export function isInspectionStatus(value: string): value is InspectionStatus {
  return (INSPECTION_STATUSES as readonly string[]).includes(value);
}

/** An inspection that has been carried out is no longer merely scheduled. */
export function isInspectionSettled(status: InspectionStatus): boolean {
  return status === "COMPLETED" || status === "COMPLETED_WITH_SNAGS" || status === "CANCELLED";
}

export interface InspectionDetails {
  inspectionType: InspectionType;
  status: InspectionStatus;
  openSnags: number;
}

/**
 * An inspection's outcome and its snag count must agree: a clean completion
 * leaves nothing open, a completion with snags leaves at least one, and no
 * inspection may record a negative count. This keeps the portal's "open snags"
 * figure honest.
 */
export function assertInspectionDetails(details: InspectionDetails): void {
  if (!isInspectionType(details.inspectionType)) {
    throw new DomainRuleError("That is not an inspection type the platform recognises.");
  }

  if (!isInspectionStatus(details.status)) {
    throw new DomainRuleError("That is not an inspection status the platform recognises.");
  }

  if (!Number.isInteger(details.openSnags) || details.openSnags < 0) {
    throw new DomainRuleError("Open snags must be zero or a positive whole number.");
  }

  if (details.status === "COMPLETED" && details.openSnags !== 0) {
    throw new DomainRuleError("A completed inspection cannot leave open snags.");
  }

  if (details.status === "COMPLETED_WITH_SNAGS" && details.openSnags === 0) {
    throw new DomainRuleError("An inspection completed with snags must record at least one.");
  }
}
