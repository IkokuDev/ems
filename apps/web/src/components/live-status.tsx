import type { BadgeProps } from "@ems/ui";
import { Badge } from "@ems/ui";
import type {
  AssetStatus,
  BuildingStatus,
  DeadlineState,
  InvitationStatus,
  MembershipRole,
  MilestoneStatus,
  PhaseStatus,
  ProjectHealth,
  ProjectStatus,
  TaskPriority,
  TaskStatus,
  UnitStatus,
} from "@ems/domain";
import {
  ASSET_STATUS_LABELS,
  BUILDING_STATUS_LABELS,
  DEADLINE_STATE_LABELS,
  INVITATION_STATUS_LABELS,
  MEMBERSHIP_ROLE_LABELS,
  MILESTONE_STATUS_LABELS,
  PHASE_STATUS_LABELS,
  PROJECT_HEALTH_LABELS,
  PROJECT_STATUS_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  UNIT_STATUS_LABELS,
} from "@/lib/labels";

/**
 * Status badges for live records.
 *
 * The presentation build has its own pill components driven by demo data; these
 * read the API's enum vocabularies instead, so the same record always renders
 * with the same tone on every screen.
 */

type Tone = NonNullable<BadgeProps["tone"]>;

const PROJECT_STATUS_TONES: Record<ProjectStatus, Tone> = {
  PLANNING: "info",
  ACTIVE: "success",
  ON_HOLD: "warning",
  COMPLETED: "neutral",
  CANCELLED: "neutral",
};

const PROJECT_HEALTH_TONES: Record<ProjectHealth, Tone> = {
  ON_TRACK: "success",
  AT_RISK: "warning",
  DELAYED: "danger",
  CRITICAL: "danger",
};

const INVITATION_STATUS_TONES: Record<InvitationStatus, Tone> = {
  PENDING: "info",
  ACCEPTED: "success",
  REVOKED: "neutral",
  EXPIRED: "warning",
};

const MEMBERSHIP_ROLE_TONES: Record<MembershipRole, Tone> = {
  OWNER: "info",
  ADMIN: "info",
  MANAGER: "neutral",
  MEMBER: "neutral",
  VIEWER: "neutral",
  CLIENT: "warning",
  CONTRACTOR: "warning",
};

const PHASE_STATUS_TONES: Record<PhaseStatus, Tone> = {
  PLANNED: "neutral",
  IN_PROGRESS: "info",
  ON_HOLD: "warning",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const BUILDING_STATUS_TONES: Record<BuildingStatus, Tone> = {
  PLANNED: "neutral",
  UNDER_CONSTRUCTION: "info",
  COMPLETED: "success",
  ON_HOLD: "warning",
};

const UNIT_STATUS_TONES: Record<UnitStatus, Tone> = {
  AVAILABLE: "success",
  RESERVED: "info",
  SOLD: "neutral",
  HANDED_OVER: "neutral",
  NOT_FOR_SALE: "warning",
};

const ASSET_STATUS_TONES: Record<AssetStatus, Tone> = {
  PLANNED: "neutral",
  PROCURED: "info",
  INSTALLED: "info",
  OPERATIONAL: "success",
  MAINTENANCE: "warning",
  DECOMMISSIONED: "neutral",
};

const MILESTONE_STATUS_TONES: Record<MilestoneStatus, Tone> = {
  NOT_STARTED: "neutral",
  IN_PROGRESS: "info",
  AT_RISK: "warning",
  DELAYED: "danger",
  COMPLETE: "success",
};

const TASK_STATUS_TONES: Record<TaskStatus, Tone> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  BLOCKED: "danger",
  DONE: "success",
};

const TASK_PRIORITY_TONES: Record<TaskPriority, Tone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

const DEADLINE_STATE_TONES: Record<DeadlineState, Tone> = {
  DONE: "success",
  OVERDUE: "danger",
  BLOCKED: "warning",
  DUE_SOON: "warning",
  ON_TRACK: "info",
  UNSCHEDULED: "neutral",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={PROJECT_STATUS_TONES[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>;
}

export function ProjectHealthBadge({ health }: { health: ProjectHealth }) {
  return <Badge tone={PROJECT_HEALTH_TONES[health]}>{PROJECT_HEALTH_LABELS[health]}</Badge>;
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return <Badge tone={INVITATION_STATUS_TONES[status]}>{INVITATION_STATUS_LABELS[status]}</Badge>;
}

export function MembershipRoleBadge({ role }: { role: MembershipRole }) {
  return <Badge tone={MEMBERSHIP_ROLE_TONES[role]}>{MEMBERSHIP_ROLE_LABELS[role]}</Badge>;
}

export function PhaseStatusBadge({ status }: { status: PhaseStatus }) {
  return <Badge tone={PHASE_STATUS_TONES[status]}>{PHASE_STATUS_LABELS[status]}</Badge>;
}

export function BuildingStatusBadge({ status }: { status: BuildingStatus }) {
  return <Badge tone={BUILDING_STATUS_TONES[status]}>{BUILDING_STATUS_LABELS[status]}</Badge>;
}

export function UnitStatusBadge({ status }: { status: UnitStatus }) {
  return <Badge tone={UNIT_STATUS_TONES[status]}>{UNIT_STATUS_LABELS[status]}</Badge>;
}

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  return <Badge tone={ASSET_STATUS_TONES[status]}>{ASSET_STATUS_LABELS[status]}</Badge>;
}

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  return <Badge tone={MILESTONE_STATUS_TONES[status]}>{MILESTONE_STATUS_LABELS[status]}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={TASK_STATUS_TONES[status]}>{TASK_STATUS_LABELS[status]}</Badge>;
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={TASK_PRIORITY_TONES[priority]}>{TASK_PRIORITY_LABELS[priority]}</Badge>;
}

export function DeadlineBadge({ state }: { state: DeadlineState }) {
  return <Badge tone={DEADLINE_STATE_TONES[state]}>{DEADLINE_STATE_LABELS[state]}</Badge>;
}
