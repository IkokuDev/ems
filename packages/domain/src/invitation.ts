import type { MembershipRole } from "./permissions";
import { DomainRuleError } from "./errors";
import { assertCanAssignRole } from "./roles";

/**
 * Invitation rules.
 *
 * An invitation is an offer of organisation access for one email address. The
 * raw token is shown once, at creation; only its hash is stored.
 */

export const INVITATION_STATUSES = ["PENDING", "ACCEPTED", "REVOKED", "EXPIRED"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

/** How long an invitation stays usable. */
export const INVITATION_TTL_DAYS = 14;

/** Roles an invitation may offer. Ownership is transferred, never invited. */
const INVITABLE_ROLES: readonly MembershipRole[] = [
  "ADMIN",
  "MANAGER",
  "MEMBER",
  "VIEWER",
  "CLIENT",
  "CONTRACTOR",
];

export interface InvitationState {
  status: InvitationStatus;
  expiresAt: Date;
}

export function isInvitableRole(role: MembershipRole): boolean {
  return INVITABLE_ROLES.includes(role);
}

export function assertInvitableRole(role: MembershipRole): void {
  if (!isInvitableRole(role)) {
    throw new DomainRuleError(
      `The role "${role}" cannot be invited. Ownership is transferred by an existing owner.`,
    );
  }
}

/**
 * A caller may only invite a role they would be allowed to grant directly, so
 * invitations cannot become a way around the role assignment rules.
 */
export function assertCanInviteRole(actorRole: MembershipRole, role: MembershipRole): void {
  assertInvitableRole(role);
  assertCanAssignRole(actorRole, role);
}

export function invitationExpiresAt(now: Date, ttlDays: number = INVITATION_TTL_DAYS): Date {
  return new Date(now.getTime() + ttlDays * 24 * 60 * 60 * 1000);
}

/**
 * Whether an invitation can still be accepted at `now`. Expiry is evaluated on
 * read as well as on write so a stale row cannot be accepted late.
 */
export function isInvitationUsable(invitation: InvitationState, now: Date): boolean {
  return invitation.status === "PENDING" && invitation.expiresAt.getTime() > now.getTime();
}

/** Status to persist when reading an invitation whose deadline has passed. */
export function effectiveInvitationStatus(
  invitation: InvitationState,
  now: Date,
): InvitationStatus {
  if (invitation.status === "PENDING" && invitation.expiresAt.getTime() <= now.getTime()) {
    return "EXPIRED";
  }

  return invitation.status;
}
