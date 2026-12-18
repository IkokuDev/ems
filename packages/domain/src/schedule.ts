import { DomainRuleError } from "./errors";

/**
 * Delivery-schedule rules: the vocabularies the API validates against, plus the
 * invariants a milestone or task must satisfy before it is stored.
 *
 * These lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 * They live here as well because the web application needs the same
 * vocabularies and cannot import the Prisma client.
 */

export const MILESTONE_STATUSES = [
  "NOT_STARTED",
  "IN_PROGRESS",
  "AT_RISK",
  "DELAYED",
  "COMPLETE",
] as const;
export type MilestoneStatus = (typeof MILESTONE_STATUSES)[number];

export const TASK_STATUSES = ["TODO", "IN_PROGRESS", "BLOCKED", "DONE"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const TASK_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export interface MilestoneDetails {
  weightPercent?: number | null;
}

/** A milestone weighting is a share of the project, so it is a percentage. */
export function assertMilestoneDetails(details: MilestoneDetails): void {
  const { weightPercent } = details;

  if (weightPercent !== null && weightPercent !== undefined) {
    if (weightPercent < 0 || weightPercent > 100) {
      throw new DomainRuleError("A milestone's weight must be between 0 and 100 percent.");
    }
  }
}

export interface TaskDetails {
  progressPercent?: number | null;
  plannedStart?: Date | null;
  plannedEnd?: Date | null;
  actualStart?: Date | null;
  actualEnd?: Date | null;
}

/** A task's progress is a percentage, and its dates must run forwards. */
export function assertTaskDetails(details: TaskDetails): void {
  const { progressPercent, plannedStart, plannedEnd, actualStart, actualEnd } = details;

  if (progressPercent !== null && progressPercent !== undefined) {
    if (progressPercent < 0 || progressPercent > 100) {
      throw new DomainRuleError("A task's progress must be between 0 and 100 percent.");
    }
  }

  if (plannedStart && plannedEnd && plannedEnd < plannedStart) {
    throw new DomainRuleError("A task's planned end cannot be before its planned start.");
  }

  if (actualStart && actualEnd && actualEnd < actualStart) {
    throw new DomainRuleError("A task's actual end cannot be before its actual start.");
  }
}
