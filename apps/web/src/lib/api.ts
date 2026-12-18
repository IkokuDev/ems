import type {
  InvitationStatus,
  MembershipRole,
  Permission,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
} from "@ems/domain";
import { webEnv } from "@/lib/env";

/**
 * Typed client for the Fastify API.
 *
 * The browser never talks to the API directly: server components and server
 * actions call these functions, attaching the session's bearer token and the
 * organisation the request is scoped to. The API re-verifies both and is the
 * only place that decides what a caller may do.
 *
 * Prisma returns `Decimal` and `Date` values that are serialised to strings in
 * JSON, so numeric and date columns are typed as strings here and converted at
 * the point of use.
 */

export interface ApiSession {
  token: string;
  organisationId: string;
}

interface ErrorBody {
  error?: { code?: string; message?: string; details?: unknown };
}

/** An error surfaced by the API, carrying its status and machine-readable code. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

async function request<T>(
  session: ApiSession,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}${path}`, {
    method,
    headers: {
      authorization: `Bearer ${session.token}`,
      "x-organisation-id": session.organisationId,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (payload as ErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "internal_error",
      error?.message ?? "The request could not be completed.",
    );
  }

  return payload as T;
}

/* ------------------------------------------------------------------ */
/* Account and session                                                 */
/* ------------------------------------------------------------------ */

export interface AccountOrganisation {
  organisationId: string;
  name: string;
  slug: string;
  role: MembershipRole;
  permissions: Permission[];
}

export interface AccountUser {
  id: string;
  email: string;
  name: string | null;
}

export interface SignInResponse {
  token: string;
  expiresAt: string;
  user: AccountUser;
  organisations: AccountOrganisation[];
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  organisationName: string;
}

/** Sign in against the API. Used by the Auth.js credentials provider. */
export async function signInWithPassword(email: string, password: string): Promise<SignInResponse> {
  const response = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (payload as ErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "internal_error",
      error?.message ?? "The email or password is incorrect.",
    );
  }

  return payload as SignInResponse;
}

export async function registerOrganisation(input: RegisterInput): Promise<SignInResponse> {
  const response = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (payload as ErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "internal_error",
      error?.message ?? "The account could not be created.",
    );
  }

  return payload as SignInResponse;
}

export interface AcceptInvitationInput {
  token: string;
  name?: string;
  password?: string;
}

export interface AcceptInvitationResponse {
  token: string;
  expiresAt: string;
  user: AccountUser;
  /** The accept endpoint identifies the organisation by `id`, not `organisationId`. */
  organisation: {
    id: string;
    name: string;
    slug: string;
    role: MembershipRole;
    permissions: Permission[];
  };
  invitation: { id: string; email: string; role: MembershipRole };
}

/** Public: the invitee may not have an account yet. */
export async function acceptInvitation(
  input: AcceptInvitationInput,
): Promise<AcceptInvitationResponse> {
  const response = await fetch(`${webEnv.NEXT_PUBLIC_API_URL}/invitations/accept`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    cache: "no-store",
  });

  const payload: unknown = await response.json().catch(() => null);

  if (!response.ok) {
    const error = (payload as ErrorBody | null)?.error;
    throw new ApiError(
      response.status,
      error?.code ?? "internal_error",
      error?.message ?? "The invitation could not be accepted.",
    );
  }

  return payload as AcceptInvitationResponse;
}

/* ------------------------------------------------------------------ */
/* Organisation                                                        */
/* ------------------------------------------------------------------ */

export interface OrganisationRecord {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  website: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  currency: string;
  timezone: string;
  createdAt: string;
  updatedAt: string;
}

export interface OrganisationOverview {
  organisation: OrganisationRecord;
  viewerRole: MembershipRole;
  counts: { members: number; projects: number; pendingInvitations: number; owners: number };
}

export interface OrganisationProfileInput {
  name?: string;
  description?: string | null;
  website?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  currency?: string;
  timezone?: string;
}

export function fetchOrganisation(session: ApiSession): Promise<OrganisationOverview> {
  return request<OrganisationOverview>(session, "GET", "/organisations/current");
}

export function updateOrganisation(
  session: ApiSession,
  input: OrganisationProfileInput,
): Promise<{ organisation: OrganisationRecord }> {
  return request(session, "PATCH", "/organisations/current", input);
}

/* ------------------------------------------------------------------ */
/* Staff directory and invitations                                     */
/* ------------------------------------------------------------------ */

export interface MemberRecord {
  id: string;
  organisationId: string;
  userId: string;
  role: MembershipRole;
  jobTitle: string | null;
  createdAt: string;
  updatedAt: string;
  user: { id: string; email: string; name: string | null; lastSignedInAt: string | null };
}

export interface MemberListResponse {
  members: MemberRecord[];
  viewerRole: MembershipRole;
  assignableRoles: MembershipRole[];
}

export interface MemberUpdateInput {
  role?: MembershipRole;
  jobTitle?: string | null;
}

export function fetchMembers(session: ApiSession): Promise<MemberListResponse> {
  return request<MemberListResponse>(session, "GET", "/members");
}

export function updateMember(
  session: ApiSession,
  membershipId: string,
  input: MemberUpdateInput,
): Promise<{ member: MemberRecord }> {
  return request(session, "PATCH", `/members/${membershipId}`, input);
}

export function removeMember(session: ApiSession, membershipId: string): Promise<void> {
  return request<void>(session, "DELETE", `/members/${membershipId}`);
}

export interface InvitationRecord {
  id: string;
  organisationId: string;
  email: string;
  role: MembershipRole;
  status: InvitationStatus;
  invitedByUserId: string | null;
  acceptedByUserId: string | null;
  expiresAt: string;
  acceptedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export function fetchInvitations(
  session: ApiSession,
): Promise<{ invitations: InvitationRecord[] }> {
  return request(session, "GET", "/invitations");
}

export interface InvitationCreated {
  invitation: {
    id: string;
    email: string;
    role: MembershipRole;
    status: InvitationStatus;
    expiresAt: string;
  };
  /** Returned once: only the token hash is stored. */
  acceptToken: string;
}

export function createInvitation(
  session: ApiSession,
  input: { email: string; role: MembershipRole },
): Promise<InvitationCreated> {
  return request<InvitationCreated>(session, "POST", "/invitations", input);
}

export function revokeInvitation(session: ApiSession, invitationId: string): Promise<void> {
  return request<void>(session, "DELETE", `/invitations/${invitationId}`);
}

/* ------------------------------------------------------------------ */
/* Projects and project teams                                          */
/* ------------------------------------------------------------------ */

export interface ProjectRecord {
  id: string;
  name: string;
  slug: string;
  code: string | null;
  type: ProjectType;
  status: ProjectStatus;
  health: ProjectHealth;
  description: string | null;
  addressLine: string | null;
  city: string | null;
  region: string | null;
  country: string | null;
  latitude: string | null;
  longitude: string | null;
  budgetAmount: string | null;
  currency: string;
  startDate: string | null;
  targetCompletionDate: string | null;
  actualCompletionDate: string | null;
  managerUserId: string | null;
  createdAt: string;
  updatedAt: string;
  manager: { id: string; name: string | null; email: string } | null;
  _count: { memberships: number };
}

export interface ProjectListFilter {
  status?: ProjectStatus;
  type?: ProjectType;
  search?: string;
}

export interface ProjectInput {
  name: string;
  code?: string | null;
  type?: ProjectType;
  status?: ProjectStatus;
  health?: ProjectHealth;
  description?: string | null;
  addressLine?: string | null;
  city?: string | null;
  region?: string | null;
  country?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  budgetAmount?: number | null;
  currency?: string;
  startDate?: string | null;
  targetCompletionDate?: string | null;
  actualCompletionDate?: string | null;
  managerUserId?: string | null;
}

export function fetchProjects(
  session: ApiSession,
  filter: ProjectListFilter = {},
): Promise<{ projects: ProjectRecord[] }> {
  const query = new URLSearchParams();
  if (filter.status) query.set("status", filter.status);
  if (filter.type) query.set("type", filter.type);
  if (filter.search) query.set("search", filter.search);
  const suffix = query.toString();

  return request(session, "GET", suffix ? `/projects?${suffix}` : "/projects");
}

export function fetchProject(
  session: ApiSession,
  projectId: string,
): Promise<{ project: ProjectRecord }> {
  return request(session, "GET", `/projects/${projectId}`);
}

export function createProject(
  session: ApiSession,
  input: ProjectInput,
): Promise<{ project: ProjectRecord }> {
  return request(session, "POST", "/projects", input);
}

export function updateProject(
  session: ApiSession,
  projectId: string,
  input: Partial<ProjectInput>,
): Promise<{ project: ProjectRecord }> {
  return request(session, "PATCH", `/projects/${projectId}`, input);
}

export function archiveProject(session: ApiSession, projectId: string): Promise<void> {
  return request<void>(session, "DELETE", `/projects/${projectId}`);
}

export interface ProjectTeamMember {
  id: string;
  projectId: string;
  userId: string;
  projectRole: ProjectRole;
  isPrimary: boolean;
  createdAt: string;
  user: { id: string; name: string | null; email: string };
}

export function fetchProjectTeam(
  session: ApiSession,
  projectId: string,
): Promise<{ members: ProjectTeamMember[] }> {
  return request(session, "GET", `/projects/${projectId}/team`);
}

export function assignProjectMember(
  session: ApiSession,
  projectId: string,
  input: { userId: string; projectRole: ProjectRole; isPrimary?: boolean },
): Promise<{ member: ProjectTeamMember }> {
  return request(session, "POST", `/projects/${projectId}/team`, input);
}

export function removeProjectMember(
  session: ApiSession,
  projectId: string,
  membershipId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/projects/${projectId}/team/${membershipId}`);
}

/* ------------------------------------------------------------------ */
/* Portfolio                                                           */
/* ------------------------------------------------------------------ */

export interface PortfolioSummary {
  totalProjects: number;
  openProjects: number;
  totalBudget: number;
  currency: string;
  byStatus: Record<ProjectStatus, number>;
  byHealth: Record<ProjectHealth, number>;
  byType: Record<ProjectType, number>;
}

export interface PortfolioOverview {
  summary: PortfolioSummary;
  memberCount: number;
  attention: ProjectRecord[];
  recent: ProjectRecord[];
}

export function fetchPortfolio(session: ApiSession): Promise<PortfolioOverview> {
  return request<PortfolioOverview>(session, "GET", "/portfolio/summary");
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

/** Prisma `Decimal` columns arrive as strings; convert for display and maths. */
export function decimalToNumber(value: string | null | undefined): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** A `@db.Date` column arrives as an ISO timestamp; keep the calendar date. */
export function dateOnly(value: string | null | undefined): string | null {
  return value ? value.slice(0, 10) : null;
}
