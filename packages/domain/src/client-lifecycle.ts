import { DomainRuleError } from "./errors";

/**
 * The client lifecycle: where one client relationship stands, from the first
 * enquiry through to a resident owner or a closed file.
 *
 * The stage lives on the relationship, never on the person: the same person may
 * be a prospect on one project and an owner on another, so each relationship
 * carries its own stage. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`, and the transition graph below is the one
 * authority on which moves are allowed — the browser can never set a stage
 * directly.
 */

export const CLIENT_LIFECYCLE_STAGES = [
  "LEAD",
  "QUALIFIED",
  "SITE_VISIT_PLANNED",
  "SITE_VISITED",
  "PROPOSAL_SENT",
  "RESERVED",
  "ALLOCATED",
  "CONTRACT_PENDING",
  "CONTRACTED",
  "IN_PROGRESS",
  "READY_FOR_INSPECTION",
  "INSPECTION_IN_PROGRESS",
  "READY_FOR_HANDOVER",
  "HANDED_OVER",
  "DEFECTS_PERIOD",
  "ACTIVE_OWNER",
  "RESIDENT",
  "CLOSED",
  "CANCELLED",
] as const;

export type ClientLifecycleStage = (typeof CLIENT_LIFECYCLE_STAGES)[number];

export function isClientLifecycleStage(value: string): value is ClientLifecycleStage {
  return (CLIENT_LIFECYCLE_STAGES as readonly string[]).includes(value);
}

/**
 * The stages a relationship may move to from each stage. The journey runs
 * forward along the delivery chain; a relationship may be cancelled from any
 * active stage, and the inspection and handover stages may step back when a
 * snag or a refused handover sends the work back to site.
 */
const CLIENT_LIFECYCLE_TRANSITIONS: Record<ClientLifecycleStage, readonly ClientLifecycleStage[]> =
  {
    LEAD: ["QUALIFIED", "CANCELLED"],
    QUALIFIED: ["SITE_VISIT_PLANNED", "PROPOSAL_SENT", "CANCELLED"],
    SITE_VISIT_PLANNED: ["SITE_VISITED", "CANCELLED"],
    SITE_VISITED: ["PROPOSAL_SENT", "CANCELLED"],
    PROPOSAL_SENT: ["RESERVED", "CANCELLED"],
    RESERVED: ["ALLOCATED", "CONTRACT_PENDING", "CANCELLED"],
    ALLOCATED: ["CONTRACT_PENDING", "CANCELLED"],
    CONTRACT_PENDING: ["CONTRACTED", "CANCELLED"],
    CONTRACTED: ["IN_PROGRESS", "CANCELLED"],
    IN_PROGRESS: ["READY_FOR_INSPECTION", "CANCELLED"],
    READY_FOR_INSPECTION: ["INSPECTION_IN_PROGRESS", "CANCELLED"],
    INSPECTION_IN_PROGRESS: ["READY_FOR_HANDOVER", "IN_PROGRESS", "CANCELLED"],
    READY_FOR_HANDOVER: ["HANDED_OVER", "CANCELLED"],
    HANDED_OVER: ["DEFECTS_PERIOD"],
    DEFECTS_PERIOD: ["ACTIVE_OWNER"],
    ACTIVE_OWNER: ["RESIDENT", "CLOSED"],
    RESIDENT: ["CLOSED"],
    CLOSED: [],
    CANCELLED: [],
  };

/** Stages a relationship can never leave. */
export const TERMINAL_CLIENT_LIFECYCLE_STAGES: readonly ClientLifecycleStage[] = [
  "CLOSED",
  "CANCELLED",
];

export function isTerminalClientLifecycleStage(stage: ClientLifecycleStage): boolean {
  return TERMINAL_CLIENT_LIFECYCLE_STAGES.includes(stage);
}

export function canTransitionClientStage(
  from: ClientLifecycleStage,
  to: ClientLifecycleStage,
): boolean {
  return CLIENT_LIFECYCLE_TRANSITIONS[from].includes(to);
}

/**
 * Throw unless a relationship may move from `from` to `to`. A no-op change and
 * an unknown stage are rejected with a plain-language reason, because this runs
 * behind the lifecycle route and its message can reach staff.
 */
export function assertClientStageTransition(from: string, to: string): void {
  if (!isClientLifecycleStage(from) || !isClientLifecycleStage(to)) {
    throw new DomainRuleError("That is not a stage the client lifecycle recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The relationship is already at "${to}".`);
  }

  if (!canTransitionClientStage(from, to)) {
    throw new DomainRuleError(`A relationship cannot move from "${from}" to "${to}".`);
  }
}
