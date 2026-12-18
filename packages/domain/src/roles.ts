import type { MembershipRole } from "./permissions";
import { DomainRuleError } from "./errors";

/**
 * Role assignment rules.
 *
 * Permissions decide *whether* a caller may manage members at all
 * (`member:manage`, `member:invite`). These rules decide *which* roles that
 * caller may hand out or take away, so an administrator cannot mint an owner
 * or demote the person who owns the organisation.
 */

const ROLE_ASSIGNMENT: Record<MembershipRole, readonly MembershipRole[]> = {
  OWNER: ["OWNER", "ADMIN", "MANAGER", "MEMBER", "VIEWER", "CLIENT", "CONTRACTOR"],
  ADMIN: ["MANAGER", "MEMBER", "VIEWER", "CLIENT", "CONTRACTOR"],
  MANAGER: ["MEMBER", "VIEWER", "CLIENT", "CONTRACTOR"],
  MEMBER: [],
  VIEWER: [],
  CLIENT: [],
  CONTRACTOR: [],
};

/** Roles the caller may grant to someone else. */
export function assignableRolesFor(actorRole: MembershipRole): readonly MembershipRole[] {
  return ROLE_ASSIGNMENT[actorRole];
}

export function canAssignRole(actorRole: MembershipRole, targetRole: MembershipRole): boolean {
  return ROLE_ASSIGNMENT[actorRole].includes(targetRole);
}

export function assertCanAssignRole(actorRole: MembershipRole, targetRole: MembershipRole): void {
  if (!canAssignRole(actorRole, targetRole)) {
    throw new DomainRuleError(`Role "${actorRole}" may not grant the role "${targetRole}".`);
  }
}

/**
 * Whether the caller may change or remove this membership. An owner outranks
 * everyone; an administrator outranks everyone except an owner; a manager may
 * only touch ordinary members.
 */
export function canManageMember(actorRole: MembershipRole, targetRole: MembershipRole): boolean {
  if (actorRole === "OWNER") {
    return true;
  }

  if (targetRole === "OWNER") {
    return false;
  }

  if (actorRole === "ADMIN") {
    return true;
  }

  if (actorRole === "MANAGER") {
    return (
      targetRole === "MEMBER" ||
      targetRole === "VIEWER" ||
      targetRole === "CONTRACTOR" ||
      targetRole === "CLIENT"
    );
  }

  return false;
}

export function assertCanManageMember(actorRole: MembershipRole, targetRole: MembershipRole): void {
  if (!canManageMember(actorRole, targetRole)) {
    throw new DomainRuleError(
      `Role "${actorRole}" may not manage a member with role "${targetRole}".`,
    );
  }
}

/**
 * An organisation must always keep at least one owner, otherwise nobody can
 * administer it. Call with the owner count that would remain after the change.
 */
export function assertOwnerRemains(remainingOwnerCount: number): void {
  if (remainingOwnerCount < 1) {
    throw new DomainRuleError("An organisation must always have at least one owner.");
  }
}
