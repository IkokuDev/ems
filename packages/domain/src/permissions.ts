/**
 * Central permission catalogue and role mapping.
 *
 * This module is the single source of truth for what a role may do. The
 * Fastify API must enforce these rules server-side; the web application may
 * only use them to hide unavailable actions, never as the sole guard.
 */

export const PERMISSIONS = [
  "organisation:read",
  "organisation:update",
  "organisation:delete",
  "member:read",
  "member:invite",
  "member:manage",
  "project:read",
  "project:create",
  "project:update",
  "project:delete",
  "document:read",
  "document:upload",
  "document:manage",
  "finance:read",
  "finance:manage",
  "report:read",
  "report:generate",
  "report:share",
  "site_update:read",
  "site_update:create",
  "client:read",
  "client:manage",
  "client_lifecycle:read",
  "client_lifecycle:manage",
  "client_communication:read",
  "client_communication:manage",
  "client_communication:approve",
  "client_communication:share",
  "client_action:read",
  "client_action:manage",
  "document_request:read",
  "document_request:manage",
  "client_decision:read",
  "client_decision:manage",
  "enquiry:read",
  "enquiry:manage",
  "site_visit:read",
  "site_visit:manage",
  "reservation:read",
  "reservation:manage",
  "allocation:read",
  "allocation:manage",
  "transaction_document:read",
  "transaction_document:manage",
  "defect:read",
  "defect:manage",
  "estate:read",
  "estate:manage",
  "audit:read",
  "portal:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const MEMBERSHIP_ROLES = [
  "OWNER",
  "ADMIN",
  "MANAGER",
  "MEMBER",
  "VIEWER",
  "CLIENT",
  "CONTRACTOR",
] as const;

export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

const ROLE_PERMISSIONS: Record<MembershipRole, readonly Permission[]> = {
  OWNER: PERMISSIONS,
  ADMIN: PERMISSIONS.filter((permission) => permission !== "organisation:delete"),
  MANAGER: [
    "organisation:read",
    "member:read",
    "member:invite",
    "project:read",
    "project:create",
    "project:update",
    "document:read",
    "document:upload",
    "document:manage",
    "finance:read",
    "finance:manage",
    "report:read",
    "report:generate",
    "report:share",
    "site_update:read",
    "site_update:create",
    "client:read",
    "client:manage",
    "client_lifecycle:read",
    "client_lifecycle:manage",
    "client_communication:read",
    "client_communication:manage",
    "client_communication:approve",
    "client_communication:share",
    "client_action:read",
    "client_action:manage",
    "document_request:read",
    "document_request:manage",
    "client_decision:read",
    "client_decision:manage",
    "enquiry:read",
    "enquiry:manage",
    "site_visit:read",
    "site_visit:manage",
    "reservation:read",
    "reservation:manage",
    "allocation:read",
    "allocation:manage",
    "transaction_document:read",
    "transaction_document:manage",
    "defect:read",
    "defect:manage",
    "estate:read",
    "estate:manage",
    "audit:read",
  ],
  MEMBER: [
    "organisation:read",
    "member:read",
    "project:read",
    "document:read",
    "document:upload",
    "report:read",
    "site_update:read",
    "site_update:create",
  ],
  VIEWER: ["organisation:read", "project:read", "document:read", "report:read"],
  // External client access is a controlled projection of shared records only.
  // A client reaches records exclusively through the portal, which serves the
  // shared projection; granting the internal read permissions would expose the
  // organisation-wide registers, so they are deliberately withheld.
  CLIENT: ["portal:read"],
  CONTRACTOR: [
    "project:read",
    "document:read",
    "document:upload",
    "site_update:read",
    "site_update:create",
  ],
};

export class PermissionDeniedError extends Error {
  readonly role: MembershipRole;
  readonly permission: Permission;

  constructor(role: MembershipRole, permission: Permission) {
    super(`Role "${role}" is not permitted to perform "${permission}".`);
    this.name = "PermissionDeniedError";
    this.role = role;
    this.permission = permission;
  }
}

export function isMembershipRole(value: string): value is MembershipRole {
  return (MEMBERSHIP_ROLES as readonly string[]).includes(value);
}

export function isPermission(value: string): value is Permission {
  return (PERMISSIONS as readonly string[]).includes(value);
}

export function permissionsForRole(role: MembershipRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export function can(role: MembershipRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function assertCan(role: MembershipRole, permission: Permission): void {
  if (!can(role, permission)) {
    throw new PermissionDeniedError(role, permission);
  }
}
