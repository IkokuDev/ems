import type { MembershipRole } from "./permissions";

/**
 * Multi-tenancy guards.
 *
 * Every organisation-owned read or mutation must resolve the caller's
 * membership for the target organisation before touching data. A browser
 * supplied organisation id is a request, not a fact: it must be validated
 * against the caller's memberships.
 */

export class TenantIsolationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TenantIsolationError";
  }
}

export interface OrganisationMembershipLike {
  organisationId: string;
  role: MembershipRole;
}

/**
 * Resolve the membership that authorises the caller for the requested
 * organisation, or throw if the caller is not a member.
 */
export function resolveMembership(
  memberships: readonly OrganisationMembershipLike[],
  requestedOrganisationId: string,
): OrganisationMembershipLike {
  const membership = memberships.find(
    (candidate) => candidate.organisationId === requestedOrganisationId,
  );

  if (!membership) {
    throw new TenantIsolationError("Caller is not a member of the requested organisation.");
  }

  return membership;
}

/**
 * Guard that two records belong to the same organisation. Use before linking
 * or returning data that was fetched from separate queries.
 */
export function assertSameOrganisation(
  actorOrganisationId: string,
  resourceOrganisationId: string,
): void {
  if (actorOrganisationId !== resourceOrganisationId) {
    throw new TenantIsolationError("Resource belongs to a different organisation than the caller.");
  }
}
