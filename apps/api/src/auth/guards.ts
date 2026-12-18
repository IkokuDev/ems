import type { FastifyRequest } from "fastify";
import { assertCan, resolveMembership } from "@ems/domain";
import type { MembershipRole, Permission } from "@ems/domain";
import { listMembershipsForUser, findUserById } from "@ems/db";
import { prisma } from "@ems/db";
import { ApiError } from "../errors";
import { readBearerToken, verifySessionToken } from "./tokens";

/**
 * Request authentication and tenant resolution.
 *
 * The browser supplies a session token and, for organisation-scoped routes, an
 * `X-Organisation-Id` header. Neither is trusted: the token is verified against
 * the shared secret, and the organisation id is matched against the caller's
 * own memberships before any data is touched.
 */

export const ORGANISATION_HEADER = "x-organisation-id";

export interface OrganisationScope {
  organisationId: string;
  name: string;
  slug: string;
  role: MembershipRole;
}

export interface AuthContext {
  userId: string;
  email: string;
  organisations: OrganisationScope[];
}

export interface OrganisationContext {
  userId: string;
  organisationId: string;
  role: MembershipRole;
}

export async function authenticateRequest(
  request: FastifyRequest,
  secret: string,
): Promise<AuthContext> {
  const token = readBearerToken(request.headers.authorization);

  if (!token) {
    throw new ApiError(401, "unauthenticated", "A bearer token is required.");
  }

  const payload = await verifySessionToken(secret, token);
  if (!payload) {
    throw new ApiError(401, "invalid_token", "The session token is invalid or has expired.");
  }

  const user = await findUserById(prisma, payload.userId);
  if (!user) {
    throw new ApiError(401, "invalid_token", "The session token does not match a user.");
  }

  const memberships = await listMembershipsForUser(prisma, user.id);

  return {
    userId: user.id,
    email: user.email,
    organisations: memberships.map((membership) => ({
      organisationId: membership.organisation.id,
      name: membership.organisation.name,
      slug: membership.organisation.slug,
      role: membership.role,
    })),
  };
}

function readOrganisationId(request: FastifyRequest): string {
  const raw = request.headers[ORGANISATION_HEADER];
  const organisationId = Array.isArray(raw) ? raw[0] : raw;

  if (!organisationId) {
    throw new ApiError(
      400,
      "organisation_required",
      `The ${ORGANISATION_HEADER} header is required for this endpoint.`,
    );
  }

  return organisationId;
}

/**
 * Resolve the caller's identity, the target organisation, and their role in it,
 * enforcing the permission the route requires. Throws before any data access.
 */
export async function requireOrganisation(
  request: FastifyRequest,
  secret: string,
  permission: Permission,
): Promise<OrganisationContext> {
  const auth = await authenticateRequest(request, secret);
  const requestedOrganisationId = readOrganisationId(request);

  const membership = resolveMembership(
    auth.organisations.map((organisation) => ({
      organisationId: organisation.organisationId,
      role: organisation.role,
    })),
    requestedOrganisationId,
  );

  assertCan(membership.role, permission);

  return {
    userId: auth.userId,
    organisationId: membership.organisationId,
    role: membership.role,
  };
}
