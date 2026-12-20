import { DomainRuleError } from "./errors";

/**
 * Site visits: an in-person or remote viewing of a project, unit, or plot.
 *
 * Both a physical visit and a diaspora video walkthrough are the same record
 * with a different `type`, so a remote buyer is never a second-class prospect.
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const SITE_VISIT_TYPES = ["PHYSICAL", "VIRTUAL"] as const;
export type SiteVisitType = (typeof SITE_VISIT_TYPES)[number];

export const SITE_VISIT_STATUSES = [
  "REQUESTED",
  "SCHEDULED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type SiteVisitStatus = (typeof SITE_VISIT_STATUSES)[number];

export function isSiteVisitType(value: string): value is SiteVisitType {
  return (SITE_VISIT_TYPES as readonly string[]).includes(value);
}

export function isSiteVisitStatus(value: string): value is SiteVisitStatus {
  return (SITE_VISIT_STATUSES as readonly string[]).includes(value);
}

/** A visit that has reached a final state and cannot move again. */
export const SETTLED_SITE_VISIT_STATUSES: readonly SiteVisitStatus[] = [
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export function isSiteVisitSettled(status: SiteVisitStatus): boolean {
  return SETTLED_SITE_VISIT_STATUSES.includes(status);
}

const SITE_VISIT_TRANSITIONS: Record<SiteVisitStatus, readonly SiteVisitStatus[]> = {
  REQUESTED: ["SCHEDULED", "CANCELLED"],
  SCHEDULED: ["COMPLETED", "CANCELLED", "NO_SHOW"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export function canTransitionSiteVisitStatus(from: SiteVisitStatus, to: SiteVisitStatus): boolean {
  return SITE_VISIT_TRANSITIONS[from].includes(to);
}

export function assertSiteVisitStatusTransition(from: string, to: string): void {
  if (!isSiteVisitStatus(from) || !isSiteVisitStatus(to)) {
    throw new DomainRuleError("That is not a site-visit status the platform recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The visit is already "${to}".`);
  }

  if (!canTransitionSiteVisitStatus(from, to)) {
    throw new DomainRuleError(`A visit cannot move from "${from}" to "${to}".`);
  }
}

/** A visit can be scheduled only while it is still just a request. */
export function assertSiteVisitSchedulable(status: SiteVisitStatus): void {
  if (status !== "REQUESTED") {
    throw new DomainRuleError("Only a requested visit can be scheduled.");
  }
}

/** A visit can be completed only once it is on the calendar. */
export function assertSiteVisitCompletable(status: SiteVisitStatus): void {
  if (status !== "SCHEDULED") {
    throw new DomainRuleError("Only a scheduled visit can be marked complete.");
  }
}

/** A visit can be cancelled while it is requested or scheduled. */
export function assertSiteVisitCancellable(status: SiteVisitStatus): void {
  if (status !== "REQUESTED" && status !== "SCHEDULED") {
    throw new DomainRuleError("Only a requested or scheduled visit can be cancelled.");
  }
}

export interface SiteVisitDetails {
  type: SiteVisitType;
  requestedDate?: Date | string | null;
  confirmedDate?: Date | string | null;
  meetingLink?: string | null;
}

/**
 * A visit must be internally consistent: a virtual visit needs a meeting link,
 * and a confirmed date cannot be before the date that was requested.
 */
export function assertSiteVisitDetails(details: SiteVisitDetails): void {
  if (details.type === "VIRTUAL" && !details.meetingLink?.trim()) {
    throw new DomainRuleError("A virtual visit needs a video-tour or meeting link.");
  }

  if (details.requestedDate && details.confirmedDate) {
    const requested = new Date(details.requestedDate);
    const confirmed = new Date(details.confirmedDate);
    if (
      Number.isFinite(requested.getTime()) &&
      Number.isFinite(confirmed.getTime()) &&
      confirmed.getTime() < requested.getTime()
    ) {
      throw new DomainRuleError("A visit cannot be confirmed for a date before it was requested.");
    }
  }
}
