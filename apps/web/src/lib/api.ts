import type {
  AssetCategory,
  AssetStatus,
  BudgetStatus,
  BuildingStatus,
  CostCategory,
  CostEntryType,
  DeadlineSummary,
  FinancialSummary,
  InvitationStatus,
  MembershipRole,
  MilestoneStatus,
  PaymentMethod,
  PaymentPlanSummary,
  Permission,
  PhaseStatus,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
  TaskPriority,
  TaskStatus,
  UnitStatus,
  UnitType,
  VariationStatus,
  VariationType,
  VariationSummary,
  WeatherCondition,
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
/* Delivery structure: phases, buildings, units, assets                */
/* ------------------------------------------------------------------ */

export interface PhaseRecord {
  id: string;
  projectId: string;
  name: string;
  code: string | null;
  description: string | null;
  sequence: number;
  status: PhaseStatus;
  startDate: string | null;
  targetCompletionDate: string | null;
  actualCompletionDate: string | null;
  createdAt: string;
  updatedAt: string;
  _count: { buildings: number };
}

export interface BuildingRecord {
  id: string;
  projectId: string;
  projectPhaseId: string | null;
  name: string;
  code: string | null;
  description: string | null;
  floors: number | null;
  status: BuildingStatus;
  createdAt: string;
  updatedAt: string;
  phase: { id: string; name: string } | null;
  _count: { units: number };
}

export interface UnitRecord {
  id: string;
  buildingId: string;
  name: string;
  unitType: UnitType;
  status: UnitStatus;
  bedrooms: number | null;
  bathrooms: number | null;
  floorArea: string | null;
  priceAmount: string | null;
  currency: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  building: { id: string; name: string; projectId: string };
}

export interface AssetRecord {
  id: string;
  projectId: string;
  buildingId: string | null;
  unitId: string | null;
  name: string;
  category: AssetCategory;
  status: AssetStatus;
  serialNumber: string | null;
  quantity: number;
  valueAmount: string | null;
  currency: string;
  acquiredOn: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  building: { id: string; name: string } | null;
  unit: { id: string; name: string } | null;
}

export interface ProjectStructure {
  phases: PhaseRecord[];
  buildings: BuildingRecord[];
  units: UnitRecord[];
  assets: AssetRecord[];
}

export interface StructureResponse {
  structure: ProjectStructure;
  counts: { phases: number; buildings: number; units: number; assets: number };
}

export interface PhaseInput {
  name: string;
  code?: string | null;
  description?: string | null;
  sequence?: number;
  status?: PhaseStatus;
  startDate?: string | null;
  targetCompletionDate?: string | null;
  actualCompletionDate?: string | null;
}

export interface BuildingInput {
  name: string;
  code?: string | null;
  description?: string | null;
  projectPhaseId?: string | null;
  floors?: number | null;
  status?: BuildingStatus;
}

export interface UnitInput {
  buildingId: string;
  name: string;
  unitType?: UnitType;
  status?: UnitStatus;
  bedrooms?: number | null;
  bathrooms?: number | null;
  floorArea?: number | null;
  priceAmount?: number | null;
  currency?: string;
  notes?: string | null;
}

export interface AssetInput {
  name: string;
  category?: AssetCategory;
  status?: AssetStatus;
  serialNumber?: string | null;
  quantity?: number;
  valueAmount?: number | null;
  currency?: string;
  acquiredOn?: string | null;
  notes?: string | null;
  buildingId?: string | null;
  unitId?: string | null;
}

export function fetchProjectStructure(
  session: ApiSession,
  projectId: string,
): Promise<StructureResponse> {
  return request<StructureResponse>(session, "GET", `/projects/${projectId}/structure`);
}

export function createPhase(
  session: ApiSession,
  projectId: string,
  input: PhaseInput,
): Promise<{ phase: PhaseRecord }> {
  return request(session, "POST", `/projects/${projectId}/phases`, input);
}

export function updatePhase(
  session: ApiSession,
  phaseId: string,
  input: Partial<PhaseInput>,
): Promise<{ phase: PhaseRecord }> {
  return request(session, "PATCH", `/phases/${phaseId}`, input);
}

export function deletePhase(session: ApiSession, phaseId: string): Promise<void> {
  return request<void>(session, "DELETE", `/phases/${phaseId}`);
}

export function createBuilding(
  session: ApiSession,
  projectId: string,
  input: BuildingInput,
): Promise<{ building: BuildingRecord }> {
  return request(session, "POST", `/projects/${projectId}/buildings`, input);
}

export function updateBuilding(
  session: ApiSession,
  buildingId: string,
  input: Partial<BuildingInput>,
): Promise<{ building: BuildingRecord }> {
  return request(session, "PATCH", `/buildings/${buildingId}`, input);
}

export function deleteBuilding(session: ApiSession, buildingId: string): Promise<void> {
  return request<void>(session, "DELETE", `/buildings/${buildingId}`);
}

export function createUnit(
  session: ApiSession,
  projectId: string,
  input: UnitInput,
): Promise<{ unit: UnitRecord }> {
  return request(session, "POST", `/projects/${projectId}/units`, input);
}

export function updateUnit(
  session: ApiSession,
  unitId: string,
  input: Partial<UnitInput>,
): Promise<{ unit: UnitRecord }> {
  return request(session, "PATCH", `/units/${unitId}`, input);
}

export function deleteUnit(session: ApiSession, unitId: string): Promise<void> {
  return request<void>(session, "DELETE", `/units/${unitId}`);
}

export function createAsset(
  session: ApiSession,
  projectId: string,
  input: AssetInput,
): Promise<{ asset: AssetRecord }> {
  return request(session, "POST", `/projects/${projectId}/assets`, input);
}

export function updateAsset(
  session: ApiSession,
  assetId: string,
  input: Partial<AssetInput>,
): Promise<{ asset: AssetRecord }> {
  return request(session, "PATCH", `/assets/${assetId}`, input);
}

export function deleteAsset(session: ApiSession, assetId: string): Promise<void> {
  return request<void>(session, "DELETE", `/assets/${assetId}`);
}

/* ------------------------------------------------------------------ */
/* Delivery schedule: milestones and tasks                             */
/* ------------------------------------------------------------------ */

export interface MilestoneRecord {
  id: string;
  projectId: string;
  projectPhaseId: string | null;
  name: string;
  description: string | null;
  status: MilestoneStatus;
  plannedDate: string | null;
  actualDate: string | null;
  weightPercent: number | null;
  sequence: number;
  createdAt: string;
  updatedAt: string;
  phase: { id: string; name: string } | null;
  _count: { tasks: number };
}

export interface TaskDependencyLink {
  id: string;
  dependsOnTaskId: string;
  dependsOnTask: { id: string; name: string; status: TaskStatus };
}

export interface TaskRecord {
  id: string;
  projectId: string;
  projectPhaseId: string | null;
  milestoneId: string | null;
  assigneeUserId: string | null;
  name: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  progressPercent: number;
  plannedStart: string | null;
  plannedEnd: string | null;
  actualStart: string | null;
  actualEnd: string | null;
  createdAt: string;
  updatedAt: string;
  phase: { id: string; name: string } | null;
  milestone: { id: string; name: string } | null;
  assignee: { id: string; name: string | null; email: string } | null;
  dependencies: TaskDependencyLink[];
  _count: { dependents: number };
  /** Derived server-side from the task's dates and its unfinished prerequisites. */
  deadline: DeadlineSummary;
}

export interface ScheduleResponse {
  schedule: { milestones: MilestoneRecord[]; tasks: TaskRecord[] };
  counts: { milestones: number; tasks: number };
}

export interface MilestoneInput {
  name: string;
  description?: string | null;
  projectPhaseId?: string | null;
  status?: MilestoneStatus;
  plannedDate?: string | null;
  actualDate?: string | null;
  weightPercent?: number | null;
  sequence?: number;
}

export interface TaskInput {
  name: string;
  description?: string | null;
  projectPhaseId?: string | null;
  milestoneId?: string | null;
  assigneeUserId?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  progressPercent?: number;
  plannedStart?: string | null;
  plannedEnd?: string | null;
  actualStart?: string | null;
  actualEnd?: string | null;
}

export function fetchProjectSchedule(
  session: ApiSession,
  projectId: string,
): Promise<ScheduleResponse> {
  return request<ScheduleResponse>(session, "GET", `/projects/${projectId}/schedule`);
}

export function createMilestone(
  session: ApiSession,
  projectId: string,
  input: MilestoneInput,
): Promise<{ milestone: MilestoneRecord }> {
  return request(session, "POST", `/projects/${projectId}/milestones`, input);
}

export function updateMilestone(
  session: ApiSession,
  milestoneId: string,
  input: Partial<MilestoneInput>,
): Promise<{ milestone: MilestoneRecord }> {
  return request(session, "PATCH", `/milestones/${milestoneId}`, input);
}

export function deleteMilestone(session: ApiSession, milestoneId: string): Promise<void> {
  return request<void>(session, "DELETE", `/milestones/${milestoneId}`);
}

export function createTask(
  session: ApiSession,
  projectId: string,
  input: TaskInput,
): Promise<{ task: TaskRecord }> {
  return request(session, "POST", `/projects/${projectId}/tasks`, input);
}

export function updateTask(
  session: ApiSession,
  taskId: string,
  input: Partial<TaskInput>,
): Promise<{ task: TaskRecord }> {
  return request(session, "PATCH", `/tasks/${taskId}`, input);
}

export function deleteTask(session: ApiSession, taskId: string): Promise<void> {
  return request<void>(session, "DELETE", `/tasks/${taskId}`);
}

export function addTaskDependency(
  session: ApiSession,
  taskId: string,
  dependsOnTaskId: string,
): Promise<{ dependency: { id: string; taskId: string; dependsOnTaskId: string } }> {
  return request(session, "POST", `/tasks/${taskId}/dependencies`, { dependsOnTaskId });
}

export function removeTaskDependency(
  session: ApiSession,
  taskId: string,
  dependsOnTaskId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/tasks/${taskId}/dependencies/${dependsOnTaskId}`);
}

/* ------------------------------------------------------------------ */
/* Site updates                                                        */
/* ------------------------------------------------------------------ */

export interface SiteUpdateRecord {
  id: string;
  projectId: string;
  authorUserId: string | null;
  updateDate: string;
  title: string;
  summary: string;
  weather: WeatherCondition;
  workforceOnSite: number;
  progressPercent: number | null;
  sharedWithClient: boolean;
  latitude: string | null;
  longitude: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string | null; email: string } | null;
}

export interface SiteUpdateInput {
  updateDate: string;
  title: string;
  summary: string;
  weather?: WeatherCondition;
  workforceOnSite?: number;
  progressPercent?: number | null;
  sharedWithClient?: boolean;
  latitude?: number | null;
  longitude?: number | null;
}

export interface SiteUpdateResponse {
  siteUpdates: SiteUpdateRecord[];
  counts: { siteUpdates: number };
}

export function fetchProjectSiteUpdates(
  session: ApiSession,
  projectId: string,
): Promise<SiteUpdateResponse> {
  return request<SiteUpdateResponse>(session, "GET", `/projects/${projectId}/site-updates`);
}

export function createSiteUpdate(
  session: ApiSession,
  projectId: string,
  input: SiteUpdateInput,
): Promise<{ siteUpdate: SiteUpdateRecord }> {
  return request(session, "POST", `/projects/${projectId}/site-updates`, input);
}

export function updateSiteUpdate(
  session: ApiSession,
  siteUpdateId: string,
  input: Partial<SiteUpdateInput>,
): Promise<{ siteUpdate: SiteUpdateRecord }> {
  return request(session, "PATCH", `/site-updates/${siteUpdateId}`, input);
}

export function deleteSiteUpdate(session: ApiSession, siteUpdateId: string): Promise<void> {
  return request<void>(session, "DELETE", `/site-updates/${siteUpdateId}`);
}

export function setSiteUpdateSharedWithClient(
  session: ApiSession,
  siteUpdateId: string,
  shared: boolean,
): Promise<{ siteUpdate: SiteUpdateRecord }> {
  return request(session, "POST", `/site-updates/${siteUpdateId}/share`, { shared });
}

/* ------------------------------------------------------------------ */
/* Budgets and budget lines                                            */
/* ------------------------------------------------------------------ */

export interface BudgetLineRecord {
  id: string;
  budgetId: string;
  category: CostCategory;
  name: string;
  description: string | null;
  amount: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetRecord {
  id: string;
  projectId: string;
  name: string;
  status: BudgetStatus;
  currency: string;
  notes: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  approvedBy: { id: string; name: string | null; email: string } | null;
  lines: BudgetLineRecord[];
}

/** The budget total and line count, computed server-side from the live lines. */
export interface BudgetSummary {
  total: number;
  lineCount: number;
}

export interface BudgetResponse {
  budget: BudgetRecord | null;
  summary: BudgetSummary | null;
}

export interface BudgetInput {
  name: string;
  currency?: string;
  notes?: string | null;
}

export interface BudgetLineInput {
  category?: CostCategory;
  name: string;
  description?: string | null;
  amount: number;
}

export function fetchProjectBudget(
  session: ApiSession,
  projectId: string,
): Promise<BudgetResponse> {
  return request<BudgetResponse>(session, "GET", `/projects/${projectId}/budget`);
}

export function createBudget(
  session: ApiSession,
  projectId: string,
  input: BudgetInput,
): Promise<BudgetResponse> {
  return request<BudgetResponse>(session, "POST", `/projects/${projectId}/budget`, input);
}

export function updateBudget(
  session: ApiSession,
  budgetId: string,
  input: Partial<BudgetInput>,
): Promise<BudgetResponse> {
  return request<BudgetResponse>(session, "PATCH", `/budgets/${budgetId}`, input);
}

export function approveBudget(session: ApiSession, budgetId: string): Promise<BudgetResponse> {
  return request<BudgetResponse>(session, "POST", `/budgets/${budgetId}/approve`);
}

export function deleteBudget(session: ApiSession, budgetId: string): Promise<void> {
  return request<void>(session, "DELETE", `/budgets/${budgetId}`);
}

export function addBudgetLine(
  session: ApiSession,
  budgetId: string,
  input: BudgetLineInput,
): Promise<{ budgetLine: BudgetLineRecord }> {
  return request(session, "POST", `/budgets/${budgetId}/lines`, input);
}

export function updateBudgetLine(
  session: ApiSession,
  budgetLineId: string,
  input: Partial<BudgetLineInput>,
): Promise<{ budgetLine: BudgetLineRecord }> {
  return request(session, "PATCH", `/budget-lines/${budgetLineId}`, input);
}

export function deleteBudgetLine(session: ApiSession, budgetLineId: string): Promise<void> {
  return request<void>(session, "DELETE", `/budget-lines/${budgetLineId}`);
}

/* ------------------------------------------------------------------ */
/* Cost entries and the financial position                             */
/* ------------------------------------------------------------------ */

export interface CostEntryRecord {
  id: string;
  projectId: string;
  type: CostEntryType;
  category: CostCategory;
  name: string;
  description: string | null;
  reference: string | null;
  amount: string;
  incurredOn: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string | null; email: string } | null;
}

export interface CostEntryInput {
  type: CostEntryType;
  category: CostCategory;
  name: string;
  description?: string | null;
  reference?: string | null;
  amount: number;
  incurredOn?: string | null;
}

/** The live entries plus the project's financial position, summed server-side. */
export interface CostEntryResponse {
  costEntries: CostEntryRecord[];
  summary: FinancialSummary;
}

export function fetchProjectCostEntries(
  session: ApiSession,
  projectId: string,
): Promise<CostEntryResponse> {
  return request<CostEntryResponse>(session, "GET", `/projects/${projectId}/cost-entries`);
}

export function createCostEntry(
  session: ApiSession,
  projectId: string,
  input: CostEntryInput,
): Promise<{ costEntry: CostEntryRecord }> {
  return request(session, "POST", `/projects/${projectId}/cost-entries`, input);
}

export function updateCostEntry(
  session: ApiSession,
  costEntryId: string,
  input: Partial<CostEntryInput>,
): Promise<{ costEntry: CostEntryRecord }> {
  return request(session, "PATCH", `/cost-entries/${costEntryId}`, input);
}

export function deleteCostEntry(session: ApiSession, costEntryId: string): Promise<void> {
  return request<void>(session, "DELETE", `/cost-entries/${costEntryId}`);
}

/* ------------------------------------------------------------------ */
/* Payment plan and receipts                                           */
/* ------------------------------------------------------------------ */

export interface PaymentMilestoneRecord {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  sequence: number;
  dueDate: string | null;
  amount: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentRecord {
  id: string;
  projectId: string;
  paymentMilestoneId: string | null;
  amount: string;
  receivedOn: string;
  method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  recordedByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  paymentMilestone: { id: string; name: string } | null;
  recordedBy: { id: string; name: string | null; email: string } | null;
}

/** The plan, the receipts, and the position — summed server-side. */
export interface PaymentPlanResponse {
  paymentMilestones: PaymentMilestoneRecord[];
  payments: PaymentRecord[];
  summary: PaymentPlanSummary;
}

export interface PaymentMilestoneInput {
  name: string;
  description?: string | null;
  sequence?: number;
  dueDate?: string | null;
  amount: number;
}

export interface PaymentInput {
  paymentMilestoneId?: string | null;
  amount: number;
  receivedOn?: string | null;
  method: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
}

export function fetchProjectPaymentPlan(
  session: ApiSession,
  projectId: string,
): Promise<PaymentPlanResponse> {
  return request<PaymentPlanResponse>(session, "GET", `/projects/${projectId}/payments`);
}

export function createPaymentMilestone(
  session: ApiSession,
  projectId: string,
  input: PaymentMilestoneInput,
): Promise<{ paymentMilestone: PaymentMilestoneRecord }> {
  return request(session, "POST", `/projects/${projectId}/payment-milestones`, input);
}

export function updatePaymentMilestone(
  session: ApiSession,
  paymentMilestoneId: string,
  input: Partial<PaymentMilestoneInput>,
): Promise<{ paymentMilestone: PaymentMilestoneRecord }> {
  return request(session, "PATCH", `/payment-milestones/${paymentMilestoneId}`, input);
}

export function deletePaymentMilestone(
  session: ApiSession,
  paymentMilestoneId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/payment-milestones/${paymentMilestoneId}`);
}

export function recordPayment(
  session: ApiSession,
  projectId: string,
  input: PaymentInput,
): Promise<{ payment: PaymentRecord }> {
  return request(session, "POST", `/projects/${projectId}/payments`, input);
}

export function updatePayment(
  session: ApiSession,
  paymentId: string,
  input: Partial<PaymentInput>,
): Promise<{ payment: PaymentRecord }> {
  return request(session, "PATCH", `/payments/${paymentId}`, input);
}

export function deletePayment(session: ApiSession, paymentId: string): Promise<void> {
  return request<void>(session, "DELETE", `/payments/${paymentId}`);
}

/* ------------------------------------------------------------------ */
/* Variations (change orders)                                          */
/* ------------------------------------------------------------------ */

export interface VariationRecord {
  id: string;
  projectId: string;
  reference: string | null;
  title: string;
  description: string | null;
  type: VariationType;
  amount: string;
  status: VariationStatus;
  reason: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  decidedByUserId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string | null; email: string } | null;
  decidedBy: { id: string; name: string | null; email: string } | null;
}

/** The variations and their commercial effect — summed server-side. */
export interface VariationResponse {
  variations: VariationRecord[];
  summary: VariationSummary;
}

export interface VariationInput {
  reference?: string | null;
  title: string;
  description?: string | null;
  type?: VariationType;
  amount: number;
  reason?: string | null;
}

export function fetchProjectVariations(
  session: ApiSession,
  projectId: string,
): Promise<VariationResponse> {
  return request<VariationResponse>(session, "GET", `/projects/${projectId}/variations`);
}

export function createVariation(
  session: ApiSession,
  projectId: string,
  input: VariationInput,
): Promise<{ variation: VariationRecord }> {
  return request(session, "POST", `/projects/${projectId}/variations`, input);
}

export function updateVariation(
  session: ApiSession,
  variationId: string,
  input: Partial<VariationInput>,
): Promise<{ variation: VariationRecord }> {
  return request(session, "PATCH", `/variations/${variationId}`, input);
}

export function submitVariation(
  session: ApiSession,
  variationId: string,
): Promise<{ variation: VariationRecord }> {
  return request(session, "POST", `/variations/${variationId}/submit`);
}

export function approveVariation(
  session: ApiSession,
  variationId: string,
): Promise<{ variation: VariationRecord }> {
  return request(session, "POST", `/variations/${variationId}/approve`);
}

export function rejectVariation(
  session: ApiSession,
  variationId: string,
): Promise<{ variation: VariationRecord }> {
  return request(session, "POST", `/variations/${variationId}/reject`);
}

export function deleteVariation(session: ApiSession, variationId: string): Promise<void> {
  return request<void>(session, "DELETE", `/variations/${variationId}`);
}

/* ------------------------------------------------------------------ */
/* Audit trail                                                         */
/* ------------------------------------------------------------------ */

export interface AuditEventRecord {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; name: string | null; email: string } | null;
}

export interface AuditEventFilters {
  entityType?: string;
  action?: string;
  actorUserId?: string;
  limit?: number;
  offset?: number;
}

export interface AuditEventResponse {
  events: AuditEventRecord[];
  counts: { events: number; total: number };
  page: { limit: number; offset: number };
}

export function fetchAuditEvents(
  session: ApiSession,
  filters: AuditEventFilters = {},
): Promise<AuditEventResponse> {
  const params = new URLSearchParams();
  if (filters.entityType) params.set("entityType", filters.entityType);
  if (filters.action) params.set("action", filters.action);
  if (filters.actorUserId) params.set("actorUserId", filters.actorUserId);
  if (filters.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters.offset !== undefined) params.set("offset", String(filters.offset));

  const query = params.toString();
  return request<AuditEventResponse>(session, "GET", query ? `/audit?${query}` : "/audit");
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
