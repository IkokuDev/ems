import type { BadgeProps } from "@ems/ui";
import { Badge } from "@ems/ui";
import type { InvitationStatus, MembershipRole, ProjectHealth, ProjectStatus } from "@ems/domain";
import {
  INVITATION_STATUS_LABELS,
  MEMBERSHIP_ROLE_LABELS,
  PROJECT_HEALTH_LABELS,
  PROJECT_STATUS_LABELS,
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
