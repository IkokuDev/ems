import { DomainRuleError } from "./errors";

/**
 * Service requests: the future-facing foundation for estate operations.
 *
 * A service request is a job raised against either a private unit or a shared
 * estate asset — the two are mutually exclusive, which is what lets a request
 * target the estate road just as readily as a resident's front door. This phase
 * delivers the vocabulary and the rules, not a full facilities-management
 * workflow: a request is raised, acknowledged, worked, resolved, and closed (or
 * cancelled). The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const SERVICE_REQUEST_CATEGORIES = [
  "PLUMBING",
  "ELECTRICAL",
  "CLEANING",
  "SECURITY",
  "LANDSCAPING",
  "WASTE",
  "COMMON_AREA_REPAIR",
  "UTILITIES",
  "OTHER",
] as const;
export type ServiceRequestCategory = (typeof SERVICE_REQUEST_CATEGORIES)[number];

export function isServiceRequestCategory(value: string): value is ServiceRequestCategory {
  return (SERVICE_REQUEST_CATEGORIES as readonly string[]).includes(value);
}

export const SERVICE_REQUEST_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "URGENT"] as const;
export type ServiceRequestPriority = (typeof SERVICE_REQUEST_PRIORITIES)[number];

export function isServiceRequestPriority(value: string): value is ServiceRequestPriority {
  return (SERVICE_REQUEST_PRIORITIES as readonly string[]).includes(value);
}

export const SERVICE_REQUEST_STATUSES = [
  "SUBMITTED",
  "ACKNOWLEDGED",
  "IN_PROGRESS",
  "RESOLVED",
  "CLOSED",
  "CANCELLED",
] as const;
export type ServiceRequestStatus = (typeof SERVICE_REQUEST_STATUSES)[number];

export function isServiceRequestStatus(value: string): value is ServiceRequestStatus {
  return (SERVICE_REQUEST_STATUSES as readonly string[]).includes(value);
}

/** The permitted moves for a service request. */
export const SERVICE_REQUEST_TRANSITIONS: Record<
  ServiceRequestStatus,
  readonly ServiceRequestStatus[]
> = {
  SUBMITTED: ["ACKNOWLEDGED", "IN_PROGRESS", "CANCELLED"],
  ACKNOWLEDGED: ["IN_PROGRESS", "RESOLVED", "CANCELLED"],
  IN_PROGRESS: ["RESOLVED", "CANCELLED"],
  RESOLVED: ["CLOSED"],
  CLOSED: [],
  CANCELLED: [],
};

export function canTransitionServiceRequest(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): boolean {
  return SERVICE_REQUEST_TRANSITIONS[from].includes(to);
}

export function assertServiceRequestTransition(
  from: ServiceRequestStatus,
  to: ServiceRequestStatus,
): void {
  if (!canTransitionServiceRequest(from, to)) {
    throw new DomainRuleError(`A service request cannot move from ${from} to ${to}.`);
  }
}

/** A request is outstanding until it is resolved or closed. */
export function isServiceRequestOpen(status: ServiceRequestStatus): boolean {
  return status === "SUBMITTED" || status === "ACKNOWLEDGED" || status === "IN_PROGRESS";
}

export interface ServiceRequestTarget {
  unitId: string | null | undefined;
  estateAssetId: string | null | undefined;
}

/**
 * A request points at exactly one thing: a private unit or a shared asset. It
 * cannot point at both, and it cannot point at nothing — the target is what the
 * work is about.
 */
export function assertServiceRequestTarget(target: ServiceRequestTarget): void {
  const hasUnit = target.unitId !== null && target.unitId !== undefined;
  const hasAsset = target.estateAssetId !== null && target.estateAssetId !== undefined;

  if (hasUnit && hasAsset) {
    throw new DomainRuleError(
      "A service request targets a private unit or a shared asset, not both.",
    );
  }
  if (!hasUnit && !hasAsset) {
    throw new DomainRuleError(
      "A service request needs a private unit or a shared asset to target.",
    );
  }
}

export interface ServiceRequestDetails {
  title: string;
}

/** A request reads as a line on a list, so it needs a title. */
export function assertServiceRequestDetails(details: ServiceRequestDetails): void {
  if (details.title.trim().length === 0) {
    throw new DomainRuleError("A service request needs a title describing the job.");
  }
}

/** Only an open request is acknowledged. */
export function assertServiceRequestAcknowledgeable(status: ServiceRequestStatus): void {
  if (status !== "SUBMITTED") {
    throw new DomainRuleError("Only a submitted service request can be acknowledged.");
  }
}

/** Only a request the organisation has picked up can be resolved. */
export function assertServiceRequestResolvable(status: ServiceRequestStatus): void {
  if (status !== "ACKNOWLEDGED" && status !== "IN_PROGRESS") {
    throw new DomainRuleError(
      "Only an acknowledged or in-progress service request can be resolved.",
    );
  }
}

/** Only a resolved request is closed. */
export function assertServiceRequestCloseable(status: ServiceRequestStatus): void {
  if (status !== "RESOLVED") {
    throw new DomainRuleError("Only a resolved service request can be closed.");
  }
}

/** An open request can be cancelled; a settled one cannot. */
export function assertServiceRequestCancellable(status: ServiceRequestStatus): void {
  if (!isServiceRequestOpen(status)) {
    throw new DomainRuleError("Only an outstanding service request can be cancelled.");
  }
}

export interface ServiceRequestSummary {
  total: number;
  submitted: number;
  acknowledged: number;
  inProgress: number;
  resolved: number;
  closed: number;
  cancelled: number;
  /** Requests still needing attention: everything not settled. */
  outstanding: number;
}

/** Roll a project's or a client's service requests up for a header or a badge. */
export function summariseServiceRequests(
  requests: readonly { status: ServiceRequestStatus }[],
): ServiceRequestSummary {
  const count = (status: ServiceRequestStatus) =>
    requests.filter((request) => request.status === status).length;

  return {
    total: requests.length,
    submitted: count("SUBMITTED"),
    acknowledged: count("ACKNOWLEDGED"),
    inProgress: count("IN_PROGRESS"),
    resolved: count("RESOLVED"),
    closed: count("CLOSED"),
    cancelled: count("CANCELLED"),
    outstanding: requests.filter((request) => isServiceRequestOpen(request.status)).length,
  };
}
