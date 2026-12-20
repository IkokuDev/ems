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

/* ------------------------------------------------------------------ */
/* Task dependencies                                                   */
/* ------------------------------------------------------------------ */

/** A finish-to-start link: the task waits until `dependsOnTaskId` is done. */
export interface TaskDependencyEdge {
  taskId: string;
  dependsOnTaskId: string;
}

export interface TaskDependencyCheck {
  taskId: string;
  dependsOnTaskId: string;
  /** The projects the two tasks belong to, when known, to catch cross-project links. */
  taskProjectId?: string | null;
  dependsOnProjectId?: string | null;
}

/** A dependency must join two distinct tasks that live in the same project. */
export function assertTaskDependency(check: TaskDependencyCheck): void {
  const { taskId, dependsOnTaskId, taskProjectId, dependsOnProjectId } = check;

  if (taskId === dependsOnTaskId) {
    throw new DomainRuleError("A task cannot depend on itself.");
  }

  if (taskProjectId && dependsOnProjectId && taskProjectId !== dependsOnProjectId) {
    throw new DomainRuleError("Both tasks in a dependency must belong to the same project.");
  }
}

/**
 * Adding `taskId → dependsOnTaskId` must not close a loop. Walk backwards from
 * the prerequisite: if the dependent task becomes reachable, the new link would
 * form a cycle.
 */
export function assertNoDependencyCycle(
  taskId: string,
  dependsOnTaskId: string,
  edges: readonly TaskDependencyEdge[],
): void {
  const predecessors = new Map<string, string[]>();
  for (const edge of edges) {
    const list = predecessors.get(edge.taskId);
    if (list) {
      list.push(edge.dependsOnTaskId);
    } else {
      predecessors.set(edge.taskId, [edge.dependsOnTaskId]);
    }
  }

  const seen = new Set<string>();
  const stack = [dependsOnTaskId];

  while (stack.length > 0) {
    const current = stack.pop() as string;
    if (current === taskId) {
      throw new DomainRuleError("This dependency would create a circular chain of tasks.");
    }
    if (seen.has(current)) {
      continue;
    }
    seen.add(current);
    for (const next of predecessors.get(current) ?? []) {
      stack.push(next);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Milestone delay and client visibility                               */
/* ------------------------------------------------------------------ */

export interface MilestoneDelayInput {
  /** The date first committed, kept so a revision never overwrites it. */
  originalPlannedDate?: Date | string | null;
  /** The date currently committed. */
  plannedDate?: Date | string | null;
}

export interface MilestoneDelay {
  delayed: boolean;
  originalDate: string | null;
  revisedDate: string | null;
  /** Whole days the committed date moved later; 0 when it did not slip. */
  daysSlipped: number;
}

function toDay(value: Date | string | null | undefined): Date | null {
  if (value === null || value === undefined) {
    return null;
  }
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return startOfDay(date);
}

/**
 * When a milestone's committed date has moved later than the date it was first
 * promised, it is delayed and the slippage is counted in whole days. The
 * original date is never lost: it is returned beside the revised one.
 */
export function milestoneDelay(input: MilestoneDelayInput): MilestoneDelay {
  const original = toDay(input.originalPlannedDate);
  const revised = toDay(input.plannedDate);

  const delayed = original !== null && revised !== null && revised.getTime() > original.getTime();
  const daysSlipped =
    original !== null && revised !== null && revised.getTime() > original.getTime()
      ? Math.round((revised.getTime() - original.getTime()) / DAY_MS)
      : 0;

  return {
    delayed,
    originalDate: original ? original.toISOString().slice(0, 10) : null,
    revisedDate: revised ? revised.toISOString().slice(0, 10) : null,
    daysSlipped,
  };
}

/**
 * A milestone whose committed date has moved must keep the date it moved from:
 * a revision that pushes the plan later without preserving the original would
 * silently rewrite the promise the client was first made.
 */
export function assertMilestoneDateRevision(details: MilestoneDelayInput): void {
  const { originalPlannedDate, plannedDate } = details;

  if (originalPlannedDate) {
    if (toDay(originalPlannedDate) === null) {
      throw new DomainRuleError("The original milestone date is not a valid date.");
    }
  }

  if (plannedDate && toDay(plannedDate) === null) {
    throw new DomainRuleError("The planned milestone date is not a valid date.");
  }
}

/**
 * The milestones a client sees: only those staff have explicitly approved for
 * the client. A milestone that is still internal stays internal, whenever it
 * was planned; a delayed but shared milestone is still shown, with its delay.
 */
export function clientVisibleMilestones<T extends { clientVisible: boolean }>(
  milestones: readonly T[],
): T[] {
  return milestones.filter((milestone) => milestone.clientVisible);
}

/* ------------------------------------------------------------------ */
/* Deadlines                                                           */
/* ------------------------------------------------------------------ */

export const DEADLINE_STATES = [
  "DONE",
  "OVERDUE",
  "BLOCKED",
  "DUE_SOON",
  "ON_TRACK",
  "UNSCHEDULED",
] as const;
export type DeadlineState = (typeof DEADLINE_STATES)[number];

/** How many days ahead of its planned end a task is flagged as due soon. */
export const DUE_SOON_DAYS = 7;

export interface DeadlineInput {
  status: TaskStatus;
  plannedEnd?: Date | null;
  actualEnd?: Date | null;
}

export interface DeadlineSummary {
  state: DeadlineState;
  /** Whole days until the planned end; negative once overdue, null when undated. */
  daysUntilDue: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function startOfDay(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * The one place that decides whether a task is done, overdue, blocked by an
 * unfinished dependency, or merely approaching its deadline. Precedence is done,
 * then overdue, then blocked, then due soon, then on track; a task with no
 * planned end and no blockers is unscheduled.
 */
export function summariseDeadline(
  task: DeadlineInput,
  dependencyStatuses: readonly TaskStatus[] = [],
  now: Date = new Date(),
): DeadlineSummary {
  const plannedEnd = task.plannedEnd ?? null;
  const daysUntilDue = plannedEnd
    ? Math.floor((startOfDay(plannedEnd).getTime() - startOfDay(now).getTime()) / DAY_MS)
    : null;

  if (task.status === "DONE" || task.actualEnd) {
    return { state: "DONE", daysUntilDue };
  }

  if (daysUntilDue !== null && daysUntilDue < 0) {
    return { state: "OVERDUE", daysUntilDue };
  }

  if (dependencyStatuses.some((status) => status !== "DONE")) {
    return { state: "BLOCKED", daysUntilDue };
  }

  if (daysUntilDue === null) {
    return { state: "UNSCHEDULED", daysUntilDue };
  }

  if (daysUntilDue <= DUE_SOON_DAYS) {
    return { state: "DUE_SOON", daysUntilDue };
  }

  return { state: "ON_TRACK", daysUntilDue };
}
