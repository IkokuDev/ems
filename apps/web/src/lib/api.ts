import type {
  AccessDeviceKind,
  AllocationStatus,
  ApprovalDecision,
  AssetCategory,
  AssetStatus,
  BudgetStatus,
  BuildingStatus,
  ClientActionStatus,
  ClientActionType,
  ClientCommunicationCategory,
  ClientCommunicationChannel,
  ClientCommunicationStatus,
  ClientDecisionStatus,
  ClientDecisionType,
  ClientIssueCategory,
  ClientIssueStatus,
  ClientLifecycleStage,
  ClientNotificationType,
  ClientVisibility,
  CostCategory,
  CostEntryType,
  DeadlineSummary,
  DefectCategory,
  DefectSeverity,
  DefectStatus,
  DefectSummary,
  DelayReasonCategory,
  DocumentApprovalStatus,
  DocumentCategory,
  DocumentRegisterSummary,
  DocumentRequestStatus,
  DocumentStatus,
  EnquiryClientType,
  EnquiryIntendedUse,
  EnquiryProfile,
  EnquirySource,
  EnquiryStatus,
  EstateAnnouncementCategory,
  EstateAnnouncementStatus,
  EstateAssetCategory,
  EstateAssetStatus,
  FinancialSummary,
  HandoverAppointmentStatus,
  HandoverStatus,
  HandoverSummary,
  InspectionStatus,
  InspectionType,
  InvitationStatus,
  ManagementTransferItemStatus,
  ManagementTransferStatus,
  ManagementTransferSummary,
  ManagementTransferType,
  MembershipRole,
  MilestoneDelay,
  MilestoneStatus,
  OccupancyStatus,
  PaymentMethod,
  PaymentPlanSummary,
  Permission,
  PhaseStatus,
  PortalLedger,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
  ReportKind,
  ReportStatus,
  RefundStatus,
  ReservationStatus,
  ServiceChargeStatus,
  ServiceChargeSummary,
  ServiceRequestCategory,
  ServiceRequestPriority,
  ServiceRequestStatus,
  ServiceRequestSummary,
  SiteVisitStatus,
  SiteVisitType,
  SnagStatus,
  SnagSummary,
  StakeholderRelationship,
  TaskPriority,
  TaskStatus,
  TransactionChecklistSummary,
  TransactionDocumentGroup,
  TransactionDocumentStatus,
  TransactionDocumentType,
  UnitStatus,
  UnitType,
  VariationStatus,
  VariationType,
  VariationSummary,
  WarrantyKind,
  WarrantyStatus,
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

/** One project's commercial position in the portfolio financial summary. */
export interface PortfolioFinancialPosition {
  projectId: string;
  name: string;
  code: string | null;
  currency: string;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
  costEntryCount: number;
  variationCount: number;
}

export interface PortfolioFinancialTotals {
  projectCount: number;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
}

export interface PortfolioFinancials {
  currency: string;
  totals: PortfolioFinancialTotals;
  positions: PortfolioFinancialPosition[];
}

export function fetchPortfolioFinancials(session: ApiSession): Promise<PortfolioFinancials> {
  return request<PortfolioFinancials>(session, "GET", "/portfolio/financials");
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
  /** The date first committed, preserved when the planned date is revised. */
  originalPlannedDate: string | null;
  actualDate: string | null;
  weightPercent: number | null;
  sequence: number;
  /** Whether the organisation has published this milestone to the portal. */
  clientVisible: boolean;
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
  originalPlannedDate?: string | null;
  actualDate?: string | null;
  weightPercent?: number | null;
  sequence?: number;
  clientVisible?: boolean;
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
/* Report templates and generated reports                              */
/* ------------------------------------------------------------------ */

export interface ReportTemplateRecord {
  id: string;
  organisationId: string;
  name: string;
  kind: ReportKind;
  description: string | null;
  sections: string[];
  isActive: boolean;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  createdBy: { id: string; name: string | null; email: string } | null;
}

export interface ReportTemplateInput {
  name: string;
  kind: ReportKind;
  description?: string | null;
  sections: string[];
  isActive?: boolean;
}

export interface ReportRecord {
  id: string;
  projectId: string;
  templateId: string | null;
  title: string;
  kind: ReportKind;
  periodLabel: string;
  status: ReportStatus;
  summary: string;
  highlights: string[];
  progressPercent: number | null;
  preparedByUserId: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  sharedWithClient: boolean;
  sharedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  preparedBy: { id: string; name: string | null; email: string } | null;
  approvedBy: { id: string; name: string | null; email: string } | null;
  template: { id: string; name: string; kind: ReportKind } | null;
}

export interface ReportInput {
  templateId?: string | null;
  title: string;
  kind: ReportKind;
  periodLabel: string;
  summary: string;
  highlights: string[];
  progressPercent?: number | null;
  preparedByUserId?: string | null;
}

/** A report in the cross-portfolio register, carrying its owning project. */
export interface ReportRegisterRecord extends ReportRecord {
  project: { id: string; name: string; code: string | null; currency: string };
}

export function fetchReports(session: ApiSession): Promise<{ reports: ReportRegisterRecord[] }> {
  return request(session, "GET", "/reports");
}

export function fetchReportTemplates(
  session: ApiSession,
): Promise<{ reportTemplates: ReportTemplateRecord[] }> {
  return request(session, "GET", "/report-templates");
}

export function createReportTemplate(
  session: ApiSession,
  input: ReportTemplateInput,
): Promise<{ reportTemplate: ReportTemplateRecord }> {
  return request(session, "POST", "/report-templates", input);
}

export function updateReportTemplate(
  session: ApiSession,
  templateId: string,
  input: Partial<ReportTemplateInput>,
): Promise<{ reportTemplate: ReportTemplateRecord }> {
  return request(session, "PATCH", `/report-templates/${templateId}`, input);
}

export function deleteReportTemplate(session: ApiSession, templateId: string): Promise<void> {
  return request<void>(session, "DELETE", `/report-templates/${templateId}`);
}

export function fetchProjectReports(
  session: ApiSession,
  projectId: string,
): Promise<{ reports: ReportRecord[] }> {
  return request(session, "GET", `/projects/${projectId}/reports`);
}

export function createReport(
  session: ApiSession,
  projectId: string,
  input: ReportInput,
): Promise<{ report: ReportRecord }> {
  return request(session, "POST", `/projects/${projectId}/reports`, input);
}

export function updateReport(
  session: ApiSession,
  reportId: string,
  input: Partial<ReportInput>,
): Promise<{ report: ReportRecord }> {
  return request(session, "PATCH", `/reports/${reportId}`, input);
}

export function approveReport(
  session: ApiSession,
  reportId: string,
): Promise<{ report: ReportRecord }> {
  return request(session, "POST", `/reports/${reportId}/approve`);
}

export function shareReport(
  session: ApiSession,
  reportId: string,
  shared: boolean,
): Promise<{ report: ReportRecord }> {
  return request(session, "POST", `/reports/${reportId}/share`, { shared });
}

export function deleteReport(session: ApiSession, reportId: string): Promise<void> {
  return request<void>(session, "DELETE", `/reports/${reportId}`);
}

/* ------------------------------------------------------------------ */
/* Documents, versions, and approvals                                  */
/* ------------------------------------------------------------------ */

export interface DocumentVersionRecord {
  id: string;
  documentId: string;
  version: number;
  /** The stored bucket key. Internal: never rendered, only signed into a URL. */
  objectKey: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  notes: string | null;
  uploadedByUserId: string | null;
  createdAt: string;
  uploadedBy: { id: string; name: string | null; email: string } | null;
}

export interface DocumentApprovalRecord {
  id: string;
  documentId: string;
  documentVersionId: string | null;
  decision: ApprovalDecision;
  note: string | null;
  decidedByUserId: string | null;
  decidedAt: string;
  createdAt: string;
  decidedBy: { id: string; name: string | null; email: string } | null;
}

export interface DocumentRecord {
  id: string;
  organisationId: string;
  projectId: string;
  projectPhaseId: string | null;
  unitId: string | null;
  taskId: string | null;
  stakeholderId: string | null;
  title: string;
  category: DocumentCategory;
  description: string | null;
  status: DocumentStatus;
  approvalStatus: DocumentApprovalStatus;
  expiresOn: string | null;
  sharedWithClient: boolean;
  sharedAt: string | null;
  uploadedByUserId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null; currency: string };
  projectPhase: { id: string; name: string } | null;
  unit: { id: string; name: string } | null;
  task: { id: string; name: string } | null;
  stakeholder: { id: string; name: string; email: string } | null;
  createdBy: { id: string; name: string | null; email: string } | null;
  versions: DocumentVersionRecord[];
  approvals: DocumentApprovalRecord[];
}

export interface DocumentInput {
  projectPhaseId?: string | null;
  unitId?: string | null;
  taskId?: string | null;
  stakeholderId?: string | null;
  title: string;
  category: DocumentCategory;
  description?: string | null;
  expiresOn?: string | null;
}

export interface DocumentUpdateInput extends Partial<DocumentInput> {
  status?: DocumentStatus;
}

export interface DocumentVersionInput {
  filename: string;
  contentType: string;
  sizeBytes: number;
  notes?: string | null;
}

export interface DocumentDecisionInput {
  decision: ApprovalDecision;
  note?: string | null;
  documentVersionId?: string | null;
}

/** The bounded PUT target the browser uploads a new version to. */
export interface DocumentUploadTicket {
  version: DocumentVersionRecord;
  upload: { url: string; expiresIn: number; method: string; contentType: string };
}

/** A short-lived signed GET target for one version's file. */
export interface DocumentDownloadTicket {
  url: string;
  expiresIn: number;
  filename: string;
  contentType: string;
}

export interface DocumentRegisterResponse {
  documents: DocumentRecord[];
  summary: DocumentRegisterSummary;
}

export function fetchDocuments(
  session: ApiSession,
  filter: { projectId?: string; category?: DocumentCategory } = {},
): Promise<DocumentRegisterResponse> {
  const params = new URLSearchParams();
  if (filter.projectId) params.set("projectId", filter.projectId);
  if (filter.category) params.set("category", filter.category);
  const query = params.toString();
  return request<DocumentRegisterResponse>(
    session,
    "GET",
    query ? `/documents?${query}` : "/documents",
  );
}

export function fetchProjectDocuments(
  session: ApiSession,
  projectId: string,
): Promise<DocumentRegisterResponse> {
  return request<DocumentRegisterResponse>(session, "GET", `/projects/${projectId}/documents`);
}

export function createDocument(
  session: ApiSession,
  projectId: string,
  input: DocumentInput,
): Promise<{ document: DocumentRecord }> {
  return request(session, "POST", `/projects/${projectId}/documents`, input);
}

export function updateDocument(
  session: ApiSession,
  documentId: string,
  input: DocumentUpdateInput,
): Promise<{ document: DocumentRecord }> {
  return request(session, "PATCH", `/documents/${documentId}`, input);
}

export function requestDocumentVersionUpload(
  session: ApiSession,
  documentId: string,
  input: DocumentVersionInput,
): Promise<DocumentUploadTicket> {
  return request(session, "POST", `/documents/${documentId}/versions`, input);
}

export function fetchDocumentDownloadUrl(
  session: ApiSession,
  documentId: string,
  versionId: string,
): Promise<DocumentDownloadTicket> {
  return request(session, "GET", `/documents/${documentId}/versions/${versionId}/download`);
}

export function decideDocument(
  session: ApiSession,
  documentId: string,
  input: DocumentDecisionInput,
): Promise<{ document: DocumentRecord }> {
  return request(session, "POST", `/documents/${documentId}/decision`, input);
}

export function shareDocument(
  session: ApiSession,
  documentId: string,
  shared: boolean,
): Promise<{ document: DocumentRecord }> {
  return request(session, "POST", `/documents/${documentId}/share`, { shared });
}

export function deleteDocument(session: ApiSession, documentId: string): Promise<void> {
  return request<void>(session, "DELETE", `/documents/${documentId}`);
}

/* ------------------------------------------------------------------ */
/* Client register (stakeholders)                                      */
/* ------------------------------------------------------------------ */

export interface StakeholderRecord {
  id: string;
  organisationId: string;
  projectId: string;
  unitId: string | null;
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  relationship: StakeholderRelationship;
  occupancyStatus: OccupancyStatus | null;
  notes: string | null;
  accessGrantedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null; currency: string };
  unit: { id: string; name: string } | null;
  user: { id: string; name: string | null; email: string } | null;
}

export interface StakeholderInput {
  name: string;
  email: string;
  phone?: string | null;
  relationship: StakeholderRelationship;
  occupancyStatus?: OccupancyStatus | null;
  unitId?: string | null;
  notes?: string | null;
}

export function fetchStakeholders(
  session: ApiSession,
  projectId?: string,
): Promise<{ stakeholders: StakeholderRecord[] }> {
  const query = projectId ? `?projectId=${encodeURIComponent(projectId)}` : "";
  return request<{ stakeholders: StakeholderRecord[] }>(session, "GET", `/stakeholders${query}`);
}

export function createStakeholder(
  session: ApiSession,
  projectId: string,
  input: StakeholderInput,
): Promise<{ stakeholder: StakeholderRecord }> {
  return request(session, "POST", `/projects/${projectId}/stakeholders`, input);
}

export function updateStakeholder(
  session: ApiSession,
  stakeholderId: string,
  input: Partial<StakeholderInput>,
): Promise<{ stakeholder: StakeholderRecord }> {
  return request(session, "PATCH", `/stakeholders/${stakeholderId}`, input);
}

export function deleteStakeholder(session: ApiSession, stakeholderId: string): Promise<void> {
  return request<void>(session, "DELETE", `/stakeholders/${stakeholderId}`);
}

export function grantStakeholderAccess(
  session: ApiSession,
  stakeholderId: string,
  userId: string,
): Promise<{ stakeholder: StakeholderRecord }> {
  return request(session, "POST", `/stakeholders/${stakeholderId}/access`, { userId });
}

export function revokeStakeholderAccess(
  session: ApiSession,
  stakeholderId: string,
): Promise<{ stakeholder: StakeholderRecord }> {
  return request(session, "DELETE", `/stakeholders/${stakeholderId}/access`);
}

/* ------------------------------------------------------------------ */
/* Client lifecycle, actions, and communication                        */
/* ------------------------------------------------------------------ */

/**
 * The client-engagement records.
 *
 * A lifecycle hangs off a stakeholder relationship, so the same person can be a
 * prospect on one project and an owner on another. Actions are the work a
 * client is asked to do; communications are the messages the organisation
 * drafts and shares; decisions are the choices a client is asked to make. Staff
 * read all of them; the portal projection (see `PortalProjectView`) exposes only
 * the client-marked, shared rows.
 */

export interface ClientStageHistoryRecord {
  id: string;
  lifecycleId: string;
  previousStage: ClientLifecycleStage | null;
  newStage: ClientLifecycleStage;
  reason: string | null;
  note: string | null;
  visibility: ClientVisibility;
  relatedUnitId: string | null;
  relatedContractRef: string | null;
  actorUserId: string | null;
  auditEventId: string | null;
  changedAt: string;
  createdAt: string;
  actor: { id: string; name: string | null; email: string } | null;
}

export interface ClientLifecycleRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  unitId: string | null;
  currentStage: ClientLifecycleStage;
  stageChangedAt: string;
  summary: string | null;
  assignedToUserId: string | null;
  nextAction: string | null;
  nextActionDue: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: {
    id: string;
    name: string;
    email: string;
    relationship: StakeholderRelationship;
  };
  unit: { id: string; name: string } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
}

export interface ClientLifecycleInput {
  stakeholderId: string;
  unitId?: string | null;
  summary?: string | null;
  assignedToUserId?: string | null;
  nextAction?: string | null;
  nextActionDue?: string | null;
}

export interface ClientStageChangeInput {
  newStage: ClientLifecycleStage;
  reason?: string | null;
  note?: string | null;
  visibility?: ClientVisibility;
  relatedUnitId?: string | null;
  relatedContractRef?: string | null;
}

export function fetchProjectClientLifecycles(
  session: ApiSession,
  projectId: string,
): Promise<{ lifecycles: ClientLifecycleRecord[] }> {
  return request<{ lifecycles: ClientLifecycleRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/client-lifecycles`,
  );
}

export function fetchClientLifecycle(
  session: ApiSession,
  lifecycleId: string,
): Promise<{ lifecycle: ClientLifecycleRecord; history: ClientStageHistoryRecord[] }> {
  return request<{ lifecycle: ClientLifecycleRecord; history: ClientStageHistoryRecord[] }>(
    session,
    "GET",
    `/client-lifecycles/${lifecycleId}`,
  );
}

export function createClientLifecycle(
  session: ApiSession,
  projectId: string,
  input: ClientLifecycleInput,
): Promise<{ lifecycle: ClientLifecycleRecord }> {
  return request<{ lifecycle: ClientLifecycleRecord }>(
    session,
    "POST",
    `/projects/${projectId}/client-lifecycles`,
    input,
  );
}

export function changeClientLifecycleStage(
  session: ApiSession,
  lifecycleId: string,
  input: ClientStageChangeInput,
): Promise<{ lifecycle: ClientLifecycleRecord; history: ClientStageHistoryRecord }> {
  return request<{ lifecycle: ClientLifecycleRecord; history: ClientStageHistoryRecord }>(
    session,
    "POST",
    `/client-lifecycles/${lifecycleId}/stage`,
    input,
  );
}

export interface ClientActionRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId: string | null;
  type: ClientActionType;
  title: string;
  description: string | null;
  dueDate: string | null;
  status: ClientActionStatus;
  visibility: ClientVisibility;
  relatedEntityType: string | null;
  relatedEntityId: string | null;
  completedAt: string | null;
  completedByUserId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  completedBy: { id: string; name: string | null; email: string } | null;
}

export interface ClientActionInput {
  stakeholderId: string;
  lifecycleId?: string | null;
  type?: ClientActionType;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  visibility?: ClientVisibility;
  relatedEntityType?: string | null;
  relatedEntityId?: string | null;
}

export function fetchProjectClientActions(
  session: ApiSession,
  projectId: string,
  filters: { stakeholderId?: string; status?: ClientActionStatus } = {},
): Promise<{ actions: ClientActionRecord[] }> {
  const params = new URLSearchParams();
  if (filters.stakeholderId) params.set("stakeholderId", filters.stakeholderId);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  return request<{ actions: ClientActionRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/client-actions${query ? `?${query}` : ""}`,
  );
}

export function createClientAction(
  session: ApiSession,
  projectId: string,
  input: ClientActionInput,
): Promise<{ action: ClientActionRecord }> {
  return request<{ action: ClientActionRecord }>(
    session,
    "POST",
    `/projects/${projectId}/client-actions`,
    input,
  );
}

export function updateClientAction(
  session: ApiSession,
  actionId: string,
  input: Partial<ClientActionInput>,
): Promise<{ action: ClientActionRecord }> {
  return request<{ action: ClientActionRecord }>(
    session,
    "PATCH",
    `/client-actions/${actionId}`,
    input,
  );
}

export function completeClientAction(
  session: ApiSession,
  actionId: string,
): Promise<{ action: ClientActionRecord }> {
  return request<{ action: ClientActionRecord }>(
    session,
    "POST",
    `/client-actions/${actionId}/complete`,
  );
}

export function setClientActionStatus(
  session: ApiSession,
  actionId: string,
  status: ClientActionStatus,
): Promise<{ action: ClientActionRecord }> {
  return request<{ action: ClientActionRecord }>(
    session,
    "POST",
    `/client-actions/${actionId}/status`,
    { status },
  );
}

export function deleteClientAction(session: ApiSession, actionId: string): Promise<void> {
  return request<void>(session, "DELETE", `/client-actions/${actionId}`);
}

export interface ClientCommunicationRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId: string | null;
  category: ClientCommunicationCategory;
  channel: ClientCommunicationChannel;
  subject: string;
  body: string;
  status: ClientCommunicationStatus;
  visibility: ClientVisibility;
  requiresAcknowledgement: boolean;
  acknowledgedAt: string | null;
  acknowledgedByUserId: string | null;
  supersedesCommunicationId: string | null;
  originalCommitmentDate: string | null;
  revisedCommitmentDate: string | null;
  delayReason: DelayReasonCategory | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  sharedByUserId: string | null;
  sharedAt: string | null;
  revokedByUserId: string | null;
  revokedAt: string | null;
  externalRef: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  approvedBy: { id: string; name: string | null; email: string } | null;
  sharedBy: { id: string; name: string | null; email: string } | null;
  acknowledgedBy: { id: string; name: string | null; email: string } | null;
}

export interface ClientCommunicationInput {
  stakeholderId: string;
  lifecycleId?: string | null;
  category?: ClientCommunicationCategory;
  channel?: ClientCommunicationChannel;
  subject: string;
  body: string;
  visibility?: ClientVisibility;
  requiresAcknowledgement?: boolean;
  supersedesCommunicationId?: string | null;
  originalCommitmentDate?: string | null;
  revisedCommitmentDate?: string | null;
  delayReason?: DelayReasonCategory | null;
  externalRef?: string | null;
}

export function fetchProjectClientCommunications(
  session: ApiSession,
  projectId: string,
  filters: {
    stakeholderId?: string;
    status?: ClientCommunicationStatus;
    category?: ClientCommunicationCategory;
  } = {},
): Promise<{ communications: ClientCommunicationRecord[] }> {
  const params = new URLSearchParams();
  if (filters.stakeholderId) params.set("stakeholderId", filters.stakeholderId);
  if (filters.status) params.set("status", filters.status);
  if (filters.category) params.set("category", filters.category);
  const query = params.toString();
  return request<{ communications: ClientCommunicationRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/client-communications${query ? `?${query}` : ""}`,
  );
}

export function createClientCommunication(
  session: ApiSession,
  projectId: string,
  input: ClientCommunicationInput,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/projects/${projectId}/client-communications`,
    input,
  );
}

export function updateClientCommunication(
  session: ApiSession,
  communicationId: string,
  input: Partial<ClientCommunicationInput>,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "PATCH",
    `/client-communications/${communicationId}`,
    input,
  );
}

export function submitClientCommunication(
  session: ApiSession,
  communicationId: string,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/client-communications/${communicationId}/submit`,
  );
}

export function approveClientCommunication(
  session: ApiSession,
  communicationId: string,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/client-communications/${communicationId}/approve`,
  );
}

export function shareClientCommunication(
  session: ApiSession,
  communicationId: string,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/client-communications/${communicationId}/share`,
  );
}

export function revokeClientCommunication(
  session: ApiSession,
  communicationId: string,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/client-communications/${communicationId}/revoke`,
  );
}

export function deleteClientCommunication(
  session: ApiSession,
  communicationId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/client-communications/${communicationId}`);
}

export interface DocumentRequestRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId: string | null;
  documentId: string | null;
  title: string;
  description: string | null;
  category: DocumentCategory | null;
  status: DocumentRequestStatus;
  dueDate: string | null;
  requestedByUserId: string | null;
  respondedByUserId: string | null;
  respondedAt: string | null;
  reviewNote: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  document: {
    id: string;
    title: string;
    category: DocumentCategory;
    status: DocumentStatus;
  } | null;
}

export interface DocumentRequestInput {
  stakeholderId: string;
  lifecycleId?: string | null;
  title: string;
  description?: string | null;
  category?: DocumentCategory | null;
  dueDate?: string | null;
}

export function fetchProjectDocumentRequests(
  session: ApiSession,
  projectId: string,
): Promise<{ requests: DocumentRequestRecord[] }> {
  return request<{ requests: DocumentRequestRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/document-requests`,
  );
}

export function createDocumentRequest(
  session: ApiSession,
  projectId: string,
  input: DocumentRequestInput,
): Promise<{ request: DocumentRequestRecord }> {
  return request<{ request: DocumentRequestRecord }>(
    session,
    "POST",
    `/projects/${projectId}/document-requests`,
    input,
  );
}

export function updateDocumentRequest(
  session: ApiSession,
  requestId: string,
  input: Partial<DocumentRequestInput>,
): Promise<{ request: DocumentRequestRecord }> {
  return request<{ request: DocumentRequestRecord }>(
    session,
    "PATCH",
    `/document-requests/${requestId}`,
    input,
  );
}

export function reviewDocumentRequest(
  session: ApiSession,
  requestId: string,
  input: {
    status: Extract<DocumentRequestStatus, "UNDER_REVIEW" | "ACCEPTED" | "REJECTED" | "CANCELLED">;
    reviewNote?: string | null;
  },
): Promise<{ request: DocumentRequestRecord }> {
  return request<{ request: DocumentRequestRecord }>(
    session,
    "POST",
    `/document-requests/${requestId}/review`,
    input,
  );
}

export function deleteDocumentRequest(session: ApiSession, requestId: string): Promise<void> {
  return request<void>(session, "DELETE", `/document-requests/${requestId}`);
}

export interface ClientDecisionRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId: string | null;
  variationId: string | null;
  title: string;
  description: string | null;
  type: ClientDecisionType;
  status: ClientDecisionStatus;
  visibility: ClientVisibility;
  costImpact: string | null;
  scheduleImpactDays: number | null;
  expiresAt: string | null;
  respondedAt: string | null;
  respondedByUserId: string | null;
  decisionNote: string | null;
  acknowledgedAt: string | null;
  acknowledgedByUserId: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  sharedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  variation: { id: string; title: string; status: VariationStatus } | null;
}

export interface ClientDecisionInput {
  stakeholderId: string;
  lifecycleId?: string | null;
  title: string;
  description?: string | null;
  type?: ClientDecisionType;
  variationId?: string | null;
  costImpact?: number | null;
  scheduleImpactDays?: number | null;
  expiresAt?: string | null;
}

export function fetchProjectClientDecisions(
  session: ApiSession,
  projectId: string,
  filters: { stakeholderId?: string; status?: ClientDecisionStatus } = {},
): Promise<{ decisions: ClientDecisionRecord[] }> {
  const params = new URLSearchParams();
  if (filters.stakeholderId) params.set("stakeholderId", filters.stakeholderId);
  if (filters.status) params.set("status", filters.status);
  const query = params.toString();
  return request<{ decisions: ClientDecisionRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/client-decisions${query ? `?${query}` : ""}`,
  );
}

export function createClientDecision(
  session: ApiSession,
  projectId: string,
  input: ClientDecisionInput,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/projects/${projectId}/client-decisions`,
    input,
  );
}

export function updateClientDecision(
  session: ApiSession,
  decisionId: string,
  input: Partial<ClientDecisionInput>,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "PATCH",
    `/client-decisions/${decisionId}`,
    input,
  );
}

export function publishClientDecision(
  session: ApiSession,
  decisionId: string,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/client-decisions/${decisionId}/publish`,
    {},
  );
}

export function withdrawClientDecision(
  session: ApiSession,
  decisionId: string,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/client-decisions/${decisionId}/withdraw`,
  );
}

export function approveClientDecision(
  session: ApiSession,
  decisionId: string,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/client-decisions/${decisionId}/approve`,
  );
}

export function deleteClientDecision(session: ApiSession, decisionId: string): Promise<void> {
  return request<void>(session, "DELETE", `/client-decisions/${decisionId}`);
}

/* ------------------------------------------------------------------ */
/* Client issues                                                       */
/* ------------------------------------------------------------------ */

export interface ClientIssueRecord {
  id: string;
  projectId: string;
  stakeholderId: string;
  authorUserId: string | null;
  title: string;
  body: string | null;
  category: ClientIssueCategory;
  status: ClientIssueStatus;
  response: string | null;
  respondedByUserId: string | null;
  respondedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: { id: string; name: string | null; email: string } | null;
  respondedBy: { id: string; name: string | null; email: string } | null;
}

export interface CreateClientIssueInput {
  stakeholderId: string;
  title: string;
  body?: string | null;
  category: ClientIssueCategory;
}

export interface UpdateClientIssueInput {
  title?: string;
  body?: string | null;
  category?: ClientIssueCategory;
}

export function fetchProjectIssues(
  session: ApiSession,
  projectId: string,
): Promise<{ issues: ClientIssueRecord[] }> {
  return request<{ issues: ClientIssueRecord[] }>(session, "GET", `/projects/${projectId}/issues`);
}

export function createClientIssue(
  session: ApiSession,
  projectId: string,
  input: CreateClientIssueInput,
): Promise<{ issue: ClientIssueRecord }> {
  return request(session, "POST", `/projects/${projectId}/issues`, input);
}

export function updateClientIssue(
  session: ApiSession,
  issueId: string,
  input: UpdateClientIssueInput,
): Promise<{ issue: ClientIssueRecord }> {
  return request(session, "PATCH", `/issues/${issueId}`, input);
}

export function respondToClientIssue(
  session: ApiSession,
  issueId: string,
  input: { response: string; status: ClientIssueStatus },
): Promise<{ issue: ClientIssueRecord }> {
  return request(session, "POST", `/issues/${issueId}/respond`, input);
}

export function deleteClientIssue(session: ApiSession, issueId: string): Promise<void> {
  return request<void>(session, "DELETE", `/issues/${issueId}`);
}

/* ------------------------------------------------------------------ */
/* Inspections                                                         */
/* ------------------------------------------------------------------ */

export interface InspectionRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  stakeholderId: string | null;
  inspectionType: InspectionType;
  status: InspectionStatus;
  scheduledFor: string | null;
  completedAt: string | null;
  inspectorUserId: string | null;
  inspectorName: string | null;
  findings: string | null;
  openSnags: number;
  clientConfirmedAt: string | null;
  clientConfirmedByUserId: string | null;
  clientRequestedReinspectionAt: string | null;
  reinspectionOfId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
  inspector: { id: string; name: string | null; email: string } | null;
}

export interface CreateInspectionInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  inspectionType: InspectionType;
  status: InspectionStatus;
  scheduledFor?: string | null;
  completedAt?: string | null;
  inspectorName?: string | null;
  findings?: string | null;
  openSnags?: number;
}

export type UpdateInspectionInput = Partial<CreateInspectionInput>;

export function fetchProjectInspections(
  session: ApiSession,
  projectId: string,
): Promise<{ inspections: InspectionRecord[] }> {
  return request<{ inspections: InspectionRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/inspections`,
  );
}

export function createInspection(
  session: ApiSession,
  projectId: string,
  input: CreateInspectionInput,
): Promise<{ inspection: InspectionRecord }> {
  return request(session, "POST", `/projects/${projectId}/inspections`, input);
}

export function updateInspection(
  session: ApiSession,
  inspectionId: string,
  input: UpdateInspectionInput,
): Promise<{ inspection: InspectionRecord }> {
  return request(session, "PATCH", `/inspections/${inspectionId}`, input);
}

export function deleteInspection(session: ApiSession, inspectionId: string): Promise<void> {
  return request<void>(session, "DELETE", `/inspections/${inspectionId}`);
}

/** Schedule a fresh inspection that repeats an earlier one on the same unit. */
export function reinspectInspection(
  session: ApiSession,
  inspectionId: string,
  input: { scheduledFor?: string | null } = {},
): Promise<{ inspection: InspectionRecord }> {
  return request<{ inspection: InspectionRecord }>(
    session,
    "POST",
    `/inspections/${inspectionId}/reinspect`,
    input,
  );
}

/* ------------------------------------------------------------------ */
/* Handover checklist                                                  */
/* ------------------------------------------------------------------ */

export interface HandoverItemRecord {
  id: string;
  projectId: string;
  stakeholderId: string | null;
  label: string;
  owner: string | null;
  status: HandoverStatus;
  sequence: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  stakeholder: { id: string; name: string } | null;
}

export interface CreateHandoverItemInput {
  stakeholderId?: string | null;
  label: string;
  owner?: string | null;
  status: HandoverStatus;
  sequence?: number;
  completedAt?: string | null;
}

export type UpdateHandoverItemInput = Partial<CreateHandoverItemInput>;

/** The checklist together with the roll-up the API computes for it. */
export interface HandoverResponse {
  items: HandoverItemRecord[];
  summary: HandoverSummary;
}

export function fetchProjectHandover(
  session: ApiSession,
  projectId: string,
): Promise<HandoverResponse> {
  return request<HandoverResponse>(session, "GET", `/projects/${projectId}/handover`);
}

export function createHandoverItem(
  session: ApiSession,
  projectId: string,
  input: CreateHandoverItemInput,
): Promise<{ item: HandoverItemRecord }> {
  return request(session, "POST", `/projects/${projectId}/handover`, input);
}

export function updateHandoverItem(
  session: ApiSession,
  handoverItemId: string,
  input: UpdateHandoverItemInput,
): Promise<{ item: HandoverItemRecord }> {
  return request(session, "PATCH", `/handover-items/${handoverItemId}`, input);
}

export function deleteHandoverItem(session: ApiSession, handoverItemId: string): Promise<void> {
  return request<void>(session, "DELETE", `/handover-items/${handoverItemId}`);
}

/* ------------------------------------------------------------------ */
/* Snags                                                               */
/* ------------------------------------------------------------------ */

/** A defect an inspection left behind, and the two-sided record of fixing it. */
export interface SnagRecord {
  id: string;
  projectId: string;
  inspectionId: string | null;
  unitId: string | null;
  stakeholderId: string | null;
  sequence: number;
  title: string;
  description: string | null;
  location: string | null;
  status: SnagStatus;
  raisedByClient: boolean;
  raisedByUserId: string | null;
  assignedToUserId: string | null;
  resolvedByUserId: string | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  confirmedByUserId: string | null;
  confirmedAt: string | null;
  reopenedAt: string | null;
  reopenNote: string | null;
  evidenceDocumentId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
  resolvedBy: { id: string; name: string | null; email: string } | null;
  evidence: { id: string; title: string } | null;
}

export interface SnagInput {
  inspectionId?: string | null;
  unitId?: string | null;
  stakeholderId?: string | null;
  sequence?: number;
  title: string;
  description?: string | null;
  location?: string | null;
  status?: SnagStatus;
  raisedByClient?: boolean;
}

export function fetchProjectSnags(
  session: ApiSession,
  projectId: string,
): Promise<{ snags: SnagRecord[]; summary: SnagSummary }> {
  return request<{ snags: SnagRecord[]; summary: SnagSummary }>(
    session,
    "GET",
    `/projects/${projectId}/snags`,
  );
}

export function createSnag(
  session: ApiSession,
  projectId: string,
  input: SnagInput,
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(session, "POST", `/projects/${projectId}/snags`, input);
}

export function updateSnag(
  session: ApiSession,
  snagId: string,
  input: Partial<SnagInput>,
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(session, "PATCH", `/snags/${snagId}`, input);
}

export function assignSnag(
  session: ApiSession,
  snagId: string,
  assignedToUserId: string | null,
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(session, "POST", `/snags/${snagId}/assign`, {
    assignedToUserId,
  });
}

/** Record the organisation's fix for a snag, with a note and optional evidence. */
export function resolveSnag(
  session: ApiSession,
  snagId: string,
  input: { resolutionNote: string; evidenceDocumentId?: string | null },
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(session, "POST", `/snags/${snagId}/resolve`, input);
}

export function deleteSnag(session: ApiSession, snagId: string): Promise<void> {
  return request<void>(session, "DELETE", `/snags/${snagId}`);
}

/* ------------------------------------------------------------------ */
/* Handover appointments                                               */
/* ------------------------------------------------------------------ */

/** The dated session at which a client is taken through their unit. */
export interface HandoverAppointmentRecord {
  id: string;
  projectId: string;
  stakeholderId: string | null;
  unitId: string | null;
  status: HandoverAppointmentStatus;
  scheduledFor: string | null;
  location: string | null;
  notes: string | null;
  confirmedAt: string | null;
  confirmedByUserId: string | null;
  acceptedAt: string | null;
  acceptedByUserId: string | null;
  exceptionNote: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
}

export interface HandoverAppointmentInput {
  stakeholderId?: string | null;
  unitId?: string | null;
  scheduledFor?: string | null;
  location?: string | null;
  notes?: string | null;
}

export function fetchProjectHandoverAppointments(
  session: ApiSession,
  projectId: string,
): Promise<{ appointments: HandoverAppointmentRecord[] }> {
  return request<{ appointments: HandoverAppointmentRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/handover-appointments`,
  );
}

export function createHandoverAppointment(
  session: ApiSession,
  projectId: string,
  input: HandoverAppointmentInput,
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "POST",
    `/projects/${projectId}/handover-appointments`,
    input,
  );
}

export function updateHandoverAppointment(
  session: ApiSession,
  appointmentId: string,
  input: Partial<HandoverAppointmentInput>,
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "PATCH",
    `/handover-appointments/${appointmentId}`,
    input,
  );
}

/** Complete a confirmed appointment, refused while any checkout step is open. */
export function completeHandoverAppointment(
  session: ApiSession,
  appointmentId: string,
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "POST",
    `/handover-appointments/${appointmentId}/complete`,
  );
}

export function cancelHandoverAppointment(
  session: ApiSession,
  appointmentId: string,
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "POST",
    `/handover-appointments/${appointmentId}/cancel`,
  );
}

export function deleteHandoverAppointment(
  session: ApiSession,
  appointmentId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/handover-appointments/${appointmentId}`);
}

/* ------------------------------------------------------------------ */
/* Access devices                                                      */
/* ------------------------------------------------------------------ */

/** A key, fob, card, or code issued to a client, and the record of its return. */
export interface AccessDeviceRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  stakeholderId: string | null;
  label: string;
  kind: AccessDeviceKind;
  reference: string | null;
  issuedAt: string | null;
  issuedByUserId: string | null;
  returnedAt: string | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
  issuedBy: { id: string; name: string | null; email: string } | null;
}

export interface AccessDeviceInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  label: string;
  kind?: AccessDeviceKind;
  reference?: string | null;
  notes?: string | null;
}

export function fetchProjectAccessDevices(
  session: ApiSession,
  projectId: string,
): Promise<{ accessDevices: AccessDeviceRecord[] }> {
  return request<{ accessDevices: AccessDeviceRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/access-devices`,
  );
}

export function createAccessDevice(
  session: ApiSession,
  projectId: string,
  input: AccessDeviceInput,
): Promise<{ accessDevice: AccessDeviceRecord }> {
  return request<{ accessDevice: AccessDeviceRecord }>(
    session,
    "POST",
    `/projects/${projectId}/access-devices`,
    input,
  );
}

export function updateAccessDevice(
  session: ApiSession,
  accessDeviceId: string,
  input: Partial<AccessDeviceInput>,
): Promise<{ accessDevice: AccessDeviceRecord }> {
  return request<{ accessDevice: AccessDeviceRecord }>(
    session,
    "PATCH",
    `/access-devices/${accessDeviceId}`,
    input,
  );
}

export function issueAccessDevice(
  session: ApiSession,
  accessDeviceId: string,
): Promise<{ accessDevice: AccessDeviceRecord }> {
  return request<{ accessDevice: AccessDeviceRecord }>(
    session,
    "POST",
    `/access-devices/${accessDeviceId}/issue`,
  );
}

export function returnAccessDevice(
  session: ApiSession,
  accessDeviceId: string,
): Promise<{ accessDevice: AccessDeviceRecord }> {
  return request<{ accessDevice: AccessDeviceRecord }>(
    session,
    "POST",
    `/access-devices/${accessDeviceId}/return`,
  );
}

export function deleteAccessDevice(session: ApiSession, accessDeviceId: string): Promise<void> {
  return request<void>(session, "DELETE", `/access-devices/${accessDeviceId}`);
}

/* ------------------------------------------------------------------ */
/* Warranty periods                                                    */
/* ------------------------------------------------------------------ */

/** The defects-liability or warranty cover recorded against a unit. */
export interface WarrantyPeriodRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  stakeholderId: string | null;
  label: string;
  kind: WarrantyKind;
  startDate: string | null;
  endDate: string | null;
  notes: string | null;
  status: WarrantyStatus;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
}

export interface WarrantyPeriodInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  label: string;
  kind?: WarrantyKind;
  startDate?: string | null;
  endDate?: string | null;
  notes?: string | null;
}

export function fetchProjectWarranties(
  session: ApiSession,
  projectId: string,
): Promise<{ warranties: WarrantyPeriodRecord[] }> {
  return request<{ warranties: WarrantyPeriodRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/warranties`,
  );
}

export function createWarranty(
  session: ApiSession,
  projectId: string,
  input: WarrantyPeriodInput,
): Promise<{ warranty: WarrantyPeriodRecord }> {
  return request<{ warranty: WarrantyPeriodRecord }>(
    session,
    "POST",
    `/projects/${projectId}/warranties`,
    input,
  );
}

export function updateWarranty(
  session: ApiSession,
  warrantyId: string,
  input: Partial<WarrantyPeriodInput>,
): Promise<{ warranty: WarrantyPeriodRecord }> {
  return request<{ warranty: WarrantyPeriodRecord }>(
    session,
    "PATCH",
    `/warranties/${warrantyId}`,
    input,
  );
}

export function deleteWarranty(session: ApiSession, warrantyId: string): Promise<void> {
  return request<void>(session, "DELETE", `/warranties/${warrantyId}`);
}

/* ------------------------------------------------------------------ */
/* Defect cases                                                        */
/* ------------------------------------------------------------------ */

/** An after-sales case against an authorised unit, and the record of fixing it. */
export interface DefectRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  stakeholderId: string | null;
  warrantyId: string | null;
  reference: string | null;
  title: string;
  description: string | null;
  location: string | null;
  category: DefectCategory;
  severity: DefectSeverity;
  status: DefectStatus;
  raisedByClient: boolean;
  raisedByUserId: string | null;
  assignedToUserId: string | null;
  respondedByUserId: string | null;
  responseNote: string | null;
  respondedAt: string | null;
  resolvedByUserId: string | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  confirmedByUserId: string | null;
  confirmedAt: string | null;
  reopenedAt: string | null;
  reopenNote: string | null;
  escalatedAt: string | null;
  escalationNote: string | null;
  closedAt: string | null;
  evidenceDocumentId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
  warranty: { id: string; label: string; kind: WarrantyKind } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
  respondedBy: { id: string; name: string | null; email: string } | null;
  resolvedBy: { id: string; name: string | null; email: string } | null;
  evidence: { id: string; title: string } | null;
}

export interface DefectInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  warrantyId?: string | null;
  reference?: string | null;
  title: string;
  description?: string | null;
  location?: string | null;
  category?: DefectCategory;
  severity?: DefectSeverity;
  status?: DefectStatus;
  raisedByClient?: boolean;
}

export function fetchProjectDefects(
  session: ApiSession,
  projectId: string,
  status?: DefectStatus,
): Promise<{ defects: DefectRecord[]; summary: DefectSummary }> {
  const query = status ? `?status=${status}` : "";
  return request<{ defects: DefectRecord[]; summary: DefectSummary }>(
    session,
    "GET",
    `/projects/${projectId}/defects${query}`,
  );
}

export function createDefect(
  session: ApiSession,
  projectId: string,
  input: DefectInput,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(
    session,
    "POST",
    `/projects/${projectId}/defects`,
    input,
  );
}

export function updateDefect(
  session: ApiSession,
  defectId: string,
  input: Partial<DefectInput>,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "PATCH", `/defects/${defectId}`, input);
}

export function classifyDefect(
  session: ApiSession,
  defectId: string,
  input: { category?: DefectCategory; severity?: DefectSeverity },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/classify`, input);
}

export function assignDefect(
  session: ApiSession,
  defectId: string,
  assignedToUserId: string | null,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/assign`, {
    assignedToUserId,
  });
}

export function acknowledgeDefect(
  session: ApiSession,
  defectId: string,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/acknowledge`);
}

export function respondToDefect(
  session: ApiSession,
  defectId: string,
  input: { responseNote: string },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/respond`, input);
}

/** Record the organisation's fix for a defect, with a note and optional evidence. */
export function resolveDefect(
  session: ApiSession,
  defectId: string,
  input: { resolutionNote: string; evidenceDocumentId?: string | null },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/resolve`, input);
}

export function escalateDefect(
  session: ApiSession,
  defectId: string,
  input: { escalationNote: string },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/escalate`, input);
}

export function closeDefect(
  session: ApiSession,
  defectId: string,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(session, "POST", `/defects/${defectId}/close`);
}

export function deleteDefect(session: ApiSession, defectId: string): Promise<void> {
  return request<void>(session, "DELETE", `/defects/${defectId}`);
}

/* ------------------------------------------------------------------ */
/* Enquiries, site visits, reservations, allocations, checklist        */
/* ------------------------------------------------------------------ */

/** A prospect, before they are a purchaser. */
export interface ClientEnquiryRecord {
  id: string;
  organisationId: string;
  projectId: string | null;
  stakeholderId: string | null;
  source: EnquirySource;
  referralName: string | null;
  clientType: EnquiryClientType;
  intendedUse: EnquiryIntendedUse;
  profile: EnquiryProfile;
  contactName: string;
  contactEmail: string | null;
  contactPhone: string | null;
  preferredLocation: string | null;
  preferredProperty: string | null;
  budgetMinAmount: string | null;
  budgetMaxAmount: string | null;
  currency: string;
  paymentPreference: string | null;
  approvedMaterials: string | null;
  assignedToUserId: string | null;
  followUpOwnerUserId: string | null;
  followUpDate: string | null;
  nextAction: string | null;
  notes: string | null;
  status: EnquiryStatus;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null } | null;
  stakeholder: { id: string; name: string; email: string } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
  followUpOwner: { id: string; name: string | null; email: string } | null;
}

export interface ClientEnquiryInput {
  projectId?: string | null;
  stakeholderId?: string | null;
  source?: EnquirySource;
  referralName?: string | null;
  clientType?: EnquiryClientType;
  intendedUse?: EnquiryIntendedUse;
  profile?: EnquiryProfile;
  contactName?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  preferredLocation?: string | null;
  preferredProperty?: string | null;
  budgetMinAmount?: number | null;
  budgetMaxAmount?: number | null;
  currency?: string;
  paymentPreference?: string | null;
  approvedMaterials?: string | null;
  assignedToUserId?: string | null;
  followUpOwnerUserId?: string | null;
  followUpDate?: string | null;
  nextAction?: string | null;
  notes?: string | null;
  status?: EnquiryStatus;
}

export function fetchProjectClientEnquiries(
  session: ApiSession,
  projectId: string,
): Promise<{ enquiries: ClientEnquiryRecord[] }> {
  return request<{ enquiries: ClientEnquiryRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/client-enquiries`,
  );
}

export function createClientEnquiry(
  session: ApiSession,
  input: ClientEnquiryInput & { contactName: string },
): Promise<{ enquiry: ClientEnquiryRecord }> {
  return request<{ enquiry: ClientEnquiryRecord }>(session, "POST", "/client-enquiries", input);
}

export function updateClientEnquiry(
  session: ApiSession,
  enquiryId: string,
  input: ClientEnquiryInput,
): Promise<{ enquiry: ClientEnquiryRecord }> {
  return request<{ enquiry: ClientEnquiryRecord }>(
    session,
    "PATCH",
    `/client-enquiries/${enquiryId}`,
    input,
  );
}

export function setClientEnquiryStatus(
  session: ApiSession,
  enquiryId: string,
  input: { status: EnquiryStatus; stakeholderId?: string | null },
): Promise<{ enquiry: ClientEnquiryRecord }> {
  return request<{ enquiry: ClientEnquiryRecord }>(
    session,
    "POST",
    `/client-enquiries/${enquiryId}/status`,
    input,
  );
}

export function deleteClientEnquiry(session: ApiSession, enquiryId: string): Promise<void> {
  return request<void>(session, "DELETE", `/client-enquiries/${enquiryId}`);
}

/** An in-person or remote viewing of a project, unit, or plot. */
export interface SiteVisitRecord {
  id: string;
  organisationId: string;
  projectId: string;
  enquiryId: string | null;
  stakeholderId: string | null;
  lifecycleId: string | null;
  unitId: string | null;
  buildingId: string | null;
  projectPhaseId: string | null;
  plotReference: string | null;
  type: SiteVisitType;
  status: SiteVisitStatus;
  requestedDate: string | null;
  confirmedDate: string | null;
  attendees: string | null;
  assignedToUserId: string | null;
  meetingLink: string | null;
  clientQuestions: string | null;
  followUpAction: string | null;
  outcome: string | null;
  nextStage: ClientLifecycleStage | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string } | null;
  unit: { id: string; name: string; unitType: UnitType } | null;
  building: { id: string; name: string; code: string | null } | null;
  phase: { id: string; name: string; code: string | null } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
}

export interface SiteVisitInput {
  stakeholderId?: string | null;
  enquiryId?: string | null;
  lifecycleId?: string | null;
  unitId?: string | null;
  buildingId?: string | null;
  projectPhaseId?: string | null;
  plotReference?: string | null;
  type?: SiteVisitType;
  requestedDate?: string | null;
  confirmedDate?: string | null;
  attendees?: string | null;
  assignedToUserId?: string | null;
  meetingLink?: string | null;
  clientQuestions?: string | null;
  followUpAction?: string | null;
  outcome?: string | null;
  nextStage?: ClientLifecycleStage | null;
  notes?: string | null;
}

export function fetchProjectSiteVisits(
  session: ApiSession,
  projectId: string,
): Promise<{ siteVisits: SiteVisitRecord[] }> {
  return request<{ siteVisits: SiteVisitRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/site-visits`,
  );
}

export function createSiteVisit(
  session: ApiSession,
  projectId: string,
  input: SiteVisitInput,
): Promise<{ siteVisit: SiteVisitRecord }> {
  return request<{ siteVisit: SiteVisitRecord }>(
    session,
    "POST",
    `/projects/${projectId}/site-visits`,
    input,
  );
}

export function updateSiteVisit(
  session: ApiSession,
  visitId: string,
  input: SiteVisitInput,
): Promise<{ siteVisit: SiteVisitRecord }> {
  return request<{ siteVisit: SiteVisitRecord }>(
    session,
    "PATCH",
    `/site-visits/${visitId}`,
    input,
  );
}

export function setSiteVisitStatus(
  session: ApiSession,
  visitId: string,
  input: {
    status: SiteVisitStatus;
    confirmedDate?: string | null;
    meetingLink?: string | null;
    outcome?: string | null;
    clientQuestions?: string | null;
    followUpAction?: string | null;
    nextStage?: ClientLifecycleStage | null;
  },
): Promise<{ siteVisit: SiteVisitRecord }> {
  return request<{ siteVisit: SiteVisitRecord }>(
    session,
    "POST",
    `/site-visits/${visitId}/status`,
    input,
  );
}

export function deleteSiteVisit(session: ApiSession, visitId: string): Promise<void> {
  return request<void>(session, "DELETE", `/site-visits/${visitId}`);
}

/** A time-limited hold on a unit or plot, ahead of an allocation. */
export interface ReservationRecord {
  id: string;
  organisationId: string;
  projectId: string;
  enquiryId: string | null;
  stakeholderId: string;
  lifecycleId: string | null;
  unitId: string | null;
  reservationDate: string | null;
  expiresAt: string | null;
  reservationAmount: string | null;
  approvedPrice: string | null;
  currency: string;
  paymentPlan: string | null;
  finishSpecification: string | null;
  status: ReservationStatus;
  clientVisible: boolean;
  cancellationReason: string | null;
  refundStatus: RefundStatus;
  overrideNote: string | null;
  overrideByUserId: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  unit: { id: string; name: string; unitType: UnitType } | null;
  overrideBy: { id: string; name: string | null; email: string } | null;
}

export interface ReservationInput {
  stakeholderId?: string;
  enquiryId?: string | null;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationDate?: string | null;
  expiresAt?: string | null;
  reservationAmount?: number | null;
  approvedPrice?: number | null;
  currency?: string;
  paymentPlan?: string | null;
  finishSpecification?: string | null;
  clientVisible?: boolean;
}

export function fetchProjectReservations(
  session: ApiSession,
  projectId: string,
): Promise<{ reservations: ReservationRecord[] }> {
  return request<{ reservations: ReservationRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/reservations`,
  );
}

export function createReservation(
  session: ApiSession,
  projectId: string,
  input: ReservationInput & { stakeholderId: string },
): Promise<{ reservation: ReservationRecord }> {
  return request<{ reservation: ReservationRecord }>(
    session,
    "POST",
    `/projects/${projectId}/reservations`,
    input,
  );
}

export function updateReservation(
  session: ApiSession,
  reservationId: string,
  input: ReservationInput,
): Promise<{ reservation: ReservationRecord }> {
  return request<{ reservation: ReservationRecord }>(
    session,
    "PATCH",
    `/reservations/${reservationId}`,
    input,
  );
}

export function setReservationStatus(
  session: ApiSession,
  reservationId: string,
  input: {
    status: ReservationStatus;
    cancellationReason?: string | null;
    refundStatus?: RefundStatus;
    override?: boolean;
    overrideNote?: string | null;
  },
): Promise<{ reservation: ReservationRecord }> {
  return request<{ reservation: ReservationRecord }>(
    session,
    "POST",
    `/reservations/${reservationId}/status`,
    input,
  );
}

export function deleteReservation(session: ApiSession, reservationId: string): Promise<void> {
  return request<void>(session, "DELETE", `/reservations/${reservationId}`);
}

/** The organisation's formal assignment of a unit or plot to a client. */
export interface AllocationRecord {
  id: string;
  organisationId: string;
  projectId: string;
  enquiryId: string | null;
  stakeholderId: string;
  lifecycleId: string | null;
  unitId: string | null;
  reservationId: string | null;
  allocationLetterDocumentId: string | null;
  allocatedOn: string | null;
  status: AllocationStatus;
  clientVisible: boolean;
  notes: string | null;
  issuedAt: string | null;
  issuedByUserId: string | null;
  acceptedAt: string | null;
  acceptedByUserId: string | null;
  cancelledAt: string | null;
  cancelledByUserId: string | null;
  cancellationReason: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string };
  unit: { id: string; name: string; unitType: UnitType } | null;
  reservation: { id: string; status: ReservationStatus } | null;
}

export interface AllocationInput {
  stakeholderId?: string;
  enquiryId?: string | null;
  lifecycleId?: string | null;
  unitId?: string | null;
  reservationId?: string | null;
  allocationLetterDocumentId?: string | null;
  allocatedOn?: string | null;
  clientVisible?: boolean;
  notes?: string | null;
}

export function fetchProjectAllocations(
  session: ApiSession,
  projectId: string,
): Promise<{ allocations: AllocationRecord[] }> {
  return request<{ allocations: AllocationRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/allocations`,
  );
}

export function createAllocation(
  session: ApiSession,
  projectId: string,
  input: AllocationInput & { stakeholderId: string },
): Promise<{ allocation: AllocationRecord }> {
  return request<{ allocation: AllocationRecord }>(
    session,
    "POST",
    `/projects/${projectId}/allocations`,
    input,
  );
}

export function updateAllocation(
  session: ApiSession,
  allocationId: string,
  input: AllocationInput,
): Promise<{ allocation: AllocationRecord }> {
  return request<{ allocation: AllocationRecord }>(
    session,
    "PATCH",
    `/allocations/${allocationId}`,
    input,
  );
}

export function setAllocationStatus(
  session: ApiSession,
  allocationId: string,
  input: { status: AllocationStatus; cancellationReason?: string | null },
): Promise<{ allocation: AllocationRecord }> {
  return request<{ allocation: AllocationRecord }>(
    session,
    "POST",
    `/allocations/${allocationId}/status`,
    input,
  );
}

export function deleteAllocation(session: ApiSession, allocationId: string): Promise<void> {
  return request<void>(session, "DELETE", `/allocations/${allocationId}`);
}

/** A checklist row over the document register: what is still outstanding. */
export interface TransactionDocumentRecord {
  id: string;
  organisationId: string;
  projectId: string;
  stakeholderId: string | null;
  lifecycleId: string | null;
  reservationId: string | null;
  allocationId: string | null;
  documentId: string | null;
  type: TransactionDocumentType;
  group: TransactionDocumentGroup;
  title: string;
  status: TransactionDocumentStatus;
  clientVisible: boolean;
  dueDate: string | null;
  requestedAt: string | null;
  requestedByUserId: string | null;
  receivedAt: string | null;
  reviewedAt: string | null;
  reviewedByUserId: string | null;
  approvedAt: string | null;
  approvedByUserId: string | null;
  acknowledgedAt: string | null;
  acknowledgedByUserId: string | null;
  rejectedReason: string | null;
  waivedReason: string | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  project: { id: string; name: string; code: string | null };
  stakeholder: { id: string; name: string; email: string } | null;
  reservation: { id: string; status: ReservationStatus } | null;
  allocation: { id: string; status: AllocationStatus } | null;
  document: { id: string; title: string; status: DocumentStatus } | null;
}

export interface TransactionDocumentInput {
  stakeholderId?: string | null;
  lifecycleId?: string | null;
  reservationId?: string | null;
  allocationId?: string | null;
  documentId?: string | null;
  type?: TransactionDocumentType;
  group?: TransactionDocumentGroup;
  title?: string;
  clientVisible?: boolean;
  dueDate?: string | null;
  notes?: string | null;
}

export function fetchProjectTransactionDocuments(
  session: ApiSession,
  projectId: string,
): Promise<{ documents: TransactionDocumentRecord[] }> {
  return request<{ documents: TransactionDocumentRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/transaction-documents`,
  );
}

export function createTransactionDocument(
  session: ApiSession,
  projectId: string,
  input: TransactionDocumentInput & { title: string },
): Promise<{ transactionDocument: TransactionDocumentRecord }> {
  return request<{ transactionDocument: TransactionDocumentRecord }>(
    session,
    "POST",
    `/projects/${projectId}/transaction-documents`,
    input,
  );
}

export function updateTransactionDocument(
  session: ApiSession,
  transactionDocumentId: string,
  input: TransactionDocumentInput,
): Promise<{ transactionDocument: TransactionDocumentRecord }> {
  return request<{ transactionDocument: TransactionDocumentRecord }>(
    session,
    "PATCH",
    `/transaction-documents/${transactionDocumentId}`,
    input,
  );
}

export function setTransactionDocumentStatus(
  session: ApiSession,
  transactionDocumentId: string,
  input: { status: TransactionDocumentStatus; reason?: string | null },
): Promise<{ transactionDocument: TransactionDocumentRecord }> {
  return request<{ transactionDocument: TransactionDocumentRecord }>(
    session,
    "POST",
    `/transaction-documents/${transactionDocumentId}/status`,
    input,
  );
}

export function deleteTransactionDocument(
  session: ApiSession,
  transactionDocumentId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/transaction-documents/${transactionDocumentId}`);
}

/* ------------------------------------------------------------------ */
/* Estate operations: shared assets, service requests, notices,        */
/* service charges, and management transfers                           */
/* ------------------------------------------------------------------ */

/**
 * A shared estate asset: the road, the gate house, the borehole, the communal
 * generator — held in common, so it has no `unitId`. A record with a `unitId`
 * is a private asset inside one household, not a shared one.
 */
export interface EstateAssetRecord {
  id: string;
  projectId: string;
  buildingId: string | null;
  unitId: string | null;
  name: string;
  category: EstateAssetCategory;
  status: EstateAssetStatus;
  location: string | null;
  quantity: number;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  building: { id: string; name: string } | null;
  unit: { id: string; name: string } | null;
}

export interface EstateAssetInput {
  buildingId?: string | null;
  unitId?: string | null;
  name: string;
  category?: EstateAssetCategory;
  status?: EstateAssetStatus;
  location?: string | null;
  quantity?: number;
  notes?: string | null;
}

export function fetchProjectEstateAssets(
  session: ApiSession,
  projectId: string,
  status?: EstateAssetStatus,
): Promise<{ estateAssets: EstateAssetRecord[] }> {
  const query = status ? `?status=${status}` : "";
  return request<{ estateAssets: EstateAssetRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/estate-assets${query}`,
  );
}

export function createEstateAsset(
  session: ApiSession,
  projectId: string,
  input: EstateAssetInput,
): Promise<{ estateAsset: EstateAssetRecord }> {
  return request<{ estateAsset: EstateAssetRecord }>(
    session,
    "POST",
    `/projects/${projectId}/estate-assets`,
    input,
  );
}

export function updateEstateAsset(
  session: ApiSession,
  estateAssetId: string,
  input: Partial<EstateAssetInput>,
): Promise<{ estateAsset: EstateAssetRecord }> {
  return request<{ estateAsset: EstateAssetRecord }>(
    session,
    "PATCH",
    `/estate-assets/${estateAssetId}`,
    input,
  );
}

export function deleteEstateAsset(session: ApiSession, estateAssetId: string): Promise<void> {
  return request<void>(session, "DELETE", `/estate-assets/${estateAssetId}`);
}

/**
 * A job raised against a private unit or a shared estate asset — never both,
 * never neither. The target is what the work is about.
 */
export interface ServiceRequestRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  estateAssetId: string | null;
  stakeholderId: string | null;
  title: string;
  description: string | null;
  category: ServiceRequestCategory;
  priority: ServiceRequestPriority;
  status: ServiceRequestStatus;
  raisedByUserId: string | null;
  assignedToUserId: string | null;
  acknowledgedAt: string | null;
  acknowledgedByUserId: string | null;
  resolvedAt: string | null;
  resolvedByUserId: string | null;
  resolutionNote: string | null;
  closedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  estateAsset: { id: string; name: string; category: EstateAssetCategory } | null;
  stakeholder: { id: string; name: string } | null;
  assignedTo: { id: string; name: string | null; email: string } | null;
  acknowledgedBy: { id: string; name: string | null } | null;
  resolvedBy: { id: string; name: string | null } | null;
}

export interface ServiceRequestInput {
  unitId?: string | null;
  estateAssetId?: string | null;
  stakeholderId?: string | null;
  title: string;
  description?: string | null;
  category?: ServiceRequestCategory;
  priority?: ServiceRequestPriority;
}

export function fetchProjectServiceRequests(
  session: ApiSession,
  projectId: string,
  status?: ServiceRequestStatus,
): Promise<{ serviceRequests: ServiceRequestRecord[]; summary: ServiceRequestSummary }> {
  const query = status ? `?status=${status}` : "";
  return request<{ serviceRequests: ServiceRequestRecord[]; summary: ServiceRequestSummary }>(
    session,
    "GET",
    `/projects/${projectId}/service-requests${query}`,
  );
}

export function createServiceRequest(
  session: ApiSession,
  projectId: string,
  input: ServiceRequestInput,
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/projects/${projectId}/service-requests`,
    input,
  );
}

export function updateServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
  input: Partial<ServiceRequestInput> & { assignedToUserId?: string | null },
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "PATCH",
    `/service-requests/${serviceRequestId}`,
    input,
  );
}

/** Assign a request, or clear the assignee by passing `null`. */
export function assignServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
  assignedToUserId: string | null,
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/service-requests/${serviceRequestId}/assign`,
    { assignedToUserId },
  );
}

export function acknowledgeServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/service-requests/${serviceRequestId}/acknowledge`,
  );
}

/** Record the work done to resolve a request. */
export function resolveServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
  input: { resolutionNote: string },
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/service-requests/${serviceRequestId}/resolve`,
    input,
  );
}

export function closeServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/service-requests/${serviceRequestId}/close`,
  );
}

export function cancelServiceRequest(
  session: ApiSession,
  serviceRequestId: string,
  input: { cancellationReason?: string | null } = {},
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/service-requests/${serviceRequestId}/cancel`,
    input,
  );
}

export function deleteServiceRequest(session: ApiSession, serviceRequestId: string): Promise<void> {
  return request<void>(session, "DELETE", `/service-requests/${serviceRequestId}`);
}

/** A notice an estate publishes to everyone who lives in or holds an interest in it. */
export interface EstateAnnouncementRecord {
  id: string;
  organisationId: string;
  projectId: string;
  title: string;
  body: string;
  category: EstateAnnouncementCategory;
  status: EstateAnnouncementStatus;
  publishedAt: string | null;
  publishedByUserId: string | null;
  archivedAt: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  publishedBy: { id: string; name: string | null } | null;
}

export interface EstateAnnouncementInput {
  title: string;
  body: string;
  category?: EstateAnnouncementCategory;
  status?: EstateAnnouncementStatus;
}

export function fetchProjectEstateAnnouncements(
  session: ApiSession,
  projectId: string,
  status?: EstateAnnouncementStatus,
): Promise<{ estateAnnouncements: EstateAnnouncementRecord[] }> {
  const query = status ? `?status=${status}` : "";
  return request<{ estateAnnouncements: EstateAnnouncementRecord[] }>(
    session,
    "GET",
    `/projects/${projectId}/estate-announcements${query}`,
  );
}

export function createEstateAnnouncement(
  session: ApiSession,
  projectId: string,
  input: EstateAnnouncementInput,
): Promise<{ estateAnnouncement: EstateAnnouncementRecord }> {
  return request<{ estateAnnouncement: EstateAnnouncementRecord }>(
    session,
    "POST",
    `/projects/${projectId}/estate-announcements`,
    input,
  );
}

export function updateEstateAnnouncement(
  session: ApiSession,
  announcementId: string,
  input: Partial<EstateAnnouncementInput>,
): Promise<{ estateAnnouncement: EstateAnnouncementRecord }> {
  return request<{ estateAnnouncement: EstateAnnouncementRecord }>(
    session,
    "PATCH",
    `/estate-announcements/${announcementId}`,
    input,
  );
}

export function publishEstateAnnouncement(
  session: ApiSession,
  announcementId: string,
): Promise<{ estateAnnouncement: EstateAnnouncementRecord }> {
  return request<{ estateAnnouncement: EstateAnnouncementRecord }>(
    session,
    "POST",
    `/estate-announcements/${announcementId}/publish`,
  );
}

export function archiveEstateAnnouncement(
  session: ApiSession,
  announcementId: string,
): Promise<{ estateAnnouncement: EstateAnnouncementRecord }> {
  return request<{ estateAnnouncement: EstateAnnouncementRecord }>(
    session,
    "POST",
    `/estate-announcements/${announcementId}/archive`,
  );
}

export function deleteEstateAnnouncement(
  session: ApiSession,
  announcementId: string,
): Promise<void> {
  return request<void>(session, "DELETE", `/estate-announcements/${announcementId}`);
}

/**
 * A placeholder read model for estate service charges: the period, amount,
 * currency, and due date. It does not compute charges or reconcile payments.
 */
export interface ServiceChargeRecord {
  id: string;
  organisationId: string;
  projectId: string;
  unitId: string | null;
  stakeholderId: string | null;
  periodLabel: string;
  amount: string | null;
  currency: string;
  dueDate: string | null;
  status: ServiceChargeStatus;
  issuedAt: string | null;
  paidAt: string | null;
  notes: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  unit: { id: string; name: string } | null;
  stakeholder: { id: string; name: string } | null;
}

export interface ServiceChargeInput {
  unitId?: string | null;
  stakeholderId?: string | null;
  periodLabel: string;
  amount?: number | string | null;
  currency?: string;
  dueDate?: string | null;
  status?: ServiceChargeStatus;
  notes?: string | null;
}

export function fetchProjectServiceCharges(
  session: ApiSession,
  projectId: string,
  status?: ServiceChargeStatus,
): Promise<{ serviceCharges: ServiceChargeRecord[]; summary: ServiceChargeSummary }> {
  const query = status ? `?status=${status}` : "";
  return request<{ serviceCharges: ServiceChargeRecord[]; summary: ServiceChargeSummary }>(
    session,
    "GET",
    `/projects/${projectId}/service-charges${query}`,
  );
}

export function createServiceCharge(
  session: ApiSession,
  projectId: string,
  input: ServiceChargeInput,
): Promise<{ serviceCharge: ServiceChargeRecord }> {
  return request<{ serviceCharge: ServiceChargeRecord }>(
    session,
    "POST",
    `/projects/${projectId}/service-charges`,
    input,
  );
}

export function updateServiceCharge(
  session: ApiSession,
  serviceChargeId: string,
  input: Partial<ServiceChargeInput>,
): Promise<{ serviceCharge: ServiceChargeRecord }> {
  return request<{ serviceCharge: ServiceChargeRecord }>(
    session,
    "PATCH",
    `/service-charges/${serviceChargeId}`,
    input,
  );
}

export function issueServiceCharge(
  session: ApiSession,
  serviceChargeId: string,
): Promise<{ serviceCharge: ServiceChargeRecord }> {
  return request<{ serviceCharge: ServiceChargeRecord }>(
    session,
    "POST",
    `/service-charges/${serviceChargeId}/issue`,
  );
}

export function payServiceCharge(
  session: ApiSession,
  serviceChargeId: string,
): Promise<{ serviceCharge: ServiceChargeRecord }> {
  return request<{ serviceCharge: ServiceChargeRecord }>(
    session,
    "POST",
    `/service-charges/${serviceChargeId}/pay`,
  );
}

export function voidServiceCharge(
  session: ApiSession,
  serviceChargeId: string,
): Promise<{ serviceCharge: ServiceChargeRecord }> {
  return request<{ serviceCharge: ServiceChargeRecord }>(
    session,
    "POST",
    `/service-charges/${serviceChargeId}/void`,
  );
}

export function deleteServiceCharge(session: ApiSession, serviceChargeId: string): Promise<void> {
  return request<void>(session, "DELETE", `/service-charges/${serviceChargeId}`);
}

/** One step in the checklist that precedes a management transfer. */
export interface ManagementTransferItemRecord {
  id: string;
  transferId: string;
  label: string;
  status: ManagementTransferItemStatus;
  notes: string | null;
  sequence: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

/**
 * The handover of responsibility for an estate's shared assets from one party
 * to the next. A completed transfer is retained, never deleted, so the chain of
 * responsibility is preserved.
 */
export interface ManagementTransferRecord {
  id: string;
  organisationId: string;
  projectId: string;
  type: ManagementTransferType;
  status: ManagementTransferStatus;
  fromPartyName: string;
  toPartyName: string;
  effectiveDate: string | null;
  notes: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancellationReason: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
  items: ManagementTransferItemRecord[];
}

/** A transfer in the list view, carrying its checklist progress. */
export type ManagementTransferListItem = ManagementTransferRecord & {
  checklist: ManagementTransferSummary;
};

export interface ManagementTransferInput {
  type?: ManagementTransferType;
  fromPartyName: string;
  toPartyName: string;
  effectiveDate?: string | null;
  notes?: string | null;
  items?: string[];
}

export function fetchProjectManagementTransfers(
  session: ApiSession,
  projectId: string,
  status?: ManagementTransferStatus,
): Promise<{ managementTransfers: ManagementTransferListItem[] }> {
  const query = status ? `?status=${status}` : "";
  return request<{ managementTransfers: ManagementTransferListItem[] }>(
    session,
    "GET",
    `/projects/${projectId}/management-transfers${query}`,
  );
}

export function createManagementTransfer(
  session: ApiSession,
  projectId: string,
  input: ManagementTransferInput,
): Promise<{ managementTransfer: ManagementTransferRecord }> {
  return request<{ managementTransfer: ManagementTransferRecord }>(
    session,
    "POST",
    `/projects/${projectId}/management-transfers`,
    input,
  );
}

export function updateManagementTransfer(
  session: ApiSession,
  transferId: string,
  input: Partial<ManagementTransferInput>,
): Promise<{ managementTransfer: ManagementTransferRecord }> {
  return request<{ managementTransfer: ManagementTransferRecord }>(
    session,
    "PATCH",
    `/management-transfers/${transferId}`,
    input,
  );
}

export function startManagementTransfer(
  session: ApiSession,
  transferId: string,
): Promise<{ managementTransfer: ManagementTransferRecord }> {
  return request<{ managementTransfer: ManagementTransferRecord }>(
    session,
    "POST",
    `/management-transfers/${transferId}/start`,
  );
}

export function addManagementTransferItem(
  session: ApiSession,
  transferId: string,
  input: { label: string; sequence?: number },
): Promise<{ item: ManagementTransferItemRecord }> {
  return request<{ item: ManagementTransferItemRecord }>(
    session,
    "POST",
    `/management-transfers/${transferId}/items`,
    input,
  );
}

export function updateManagementTransferItem(
  session: ApiSession,
  transferId: string,
  itemId: string,
  input: { label?: string; status?: ManagementTransferItemStatus; notes?: string | null },
): Promise<{ item: ManagementTransferItemRecord }> {
  return request<{ item: ManagementTransferItemRecord }>(
    session,
    "PATCH",
    `/management-transfers/${transferId}/items/${itemId}`,
    input,
  );
}

export function completeManagementTransfer(
  session: ApiSession,
  transferId: string,
  input: { effectiveDate?: string | null } = {},
): Promise<{ managementTransfer: ManagementTransferRecord }> {
  return request<{ managementTransfer: ManagementTransferRecord }>(
    session,
    "POST",
    `/management-transfers/${transferId}/complete`,
    input,
  );
}

export function cancelManagementTransfer(
  session: ApiSession,
  transferId: string,
  input: { cancellationReason?: string | null } = {},
): Promise<{ managementTransfer: ManagementTransferRecord }> {
  return request<{ managementTransfer: ManagementTransferRecord }>(
    session,
    "POST",
    `/management-transfers/${transferId}/cancel`,
    input,
  );
}

export function deleteManagementTransfer(session: ApiSession, transferId: string): Promise<void> {
  return request<void>(session, "DELETE", `/management-transfers/${transferId}`);
}

/* ------------------------------------------------------------------ */
/* Client portal                                                       */
/* ------------------------------------------------------------------ */

/** One of the projects a signed-in client holds an active relationship with. */
export interface PortalProjectRecord {
  id: string;
  projectId: string;
  unitId: string | null;
  name: string;
  email: string;
  relationship: StakeholderRelationship;
  accessGrantedAt: string | null;
  project: {
    id: string;
    name: string;
    code: string | null;
    status: ProjectStatus;
    health: ProjectHealth;
    city: string | null;
    region: string | null;
    country: string | null;
    currency: string;
    targetCompletionDate: string | null;
  };
  unit: { id: string; name: string; unitType: UnitType; status: UnitStatus } | null;
}

/** A document version as the client sees it: metadata only, never the stored key. */
export interface PortalDocumentVersionRecord {
  id: string;
  version: number;
  filename: string;
  contentType: string;
  sizeBytes: number;
  notes: string | null;
  createdAt: string;
}

/** A document as the client sees it: shared, unarchived, and keyless. */
export interface PortalDocumentRecord {
  id: string;
  projectId: string;
  title: string;
  category: DocumentCategory;
  description: string | null;
  status: DocumentStatus;
  approvalStatus: DocumentApprovalStatus;
  expiresOn: string | null;
  sharedWithClient: boolean;
  sharedAt: string | null;
  createdAt: string;
  updatedAt: string;
  versions: PortalDocumentVersionRecord[];
}

/** A project as the client sees it: their relationship plus the shared records. */
export interface PortalProjectView {
  portal: PortalProjectRecord;
  /**
   * Where the relationship stands, from the client's side: the current stage,
   * when it last moved, their unit, and the stage changes the organisation
   * chose to share. `null` until a lifecycle has been opened for the
   * relationship.
   */
  lifecycle: {
    currentStage: ClientLifecycleStage;
    stageChangedAt: string;
    unit: { id: string; name: string } | null;
    stageHistory: ClientStageHistoryRecord[];
  } | null;
  actions: ClientActionRecord[];
  communications: ClientCommunicationRecord[];
  /**
   * The delay notices, on their own, so a moved commitment reads at a glance.
   * They are the subset of `communications` whose category is `DELAY`.
   */
  delayNotices: ClientCommunicationRecord[];
  documentRequests: DocumentRequestRecord[];
  decisions: ClientDecisionRecord[];
  siteUpdates: SiteUpdateRecord[];
  reports: ReportRecord[];
  /**
   * The milestones the organisation has published, each carrying whether its
   * date has slipped. The original committed date is preserved beside the
   * revised one.
   */
  milestones: (MilestoneRecord & { delay: MilestoneDelay })[];
  ledger: PortalLedger;
  issues: ClientIssueRecord[];
  inspections: InspectionRecord[];
  snags: { items: SnagRecord[]; summary: SnagSummary };
  handover: HandoverResponse;
  handoverAppointments: HandoverAppointmentRecord[];
  accessDevices: AccessDeviceRecord[];
  /**
   * After-sales: the warranty cover recorded against the client's unit, each
   * carrying its derived status, and the defect cases raised for or about them.
   */
  warranties: WarrantyPeriodRecord[];
  defects: { items: DefectRecord[]; summary: DefectSummary };
  documents: PortalDocumentRecord[];
  /**
   * The commercial position from the client's side: their own reservations and
   * allocations (a draft or an unshared row never appears) and the checklist
   * rows the organisation chose to share, with a small outstanding/approved
   * summary.
   */
  reservations: ReservationRecord[];
  allocations: AllocationRecord[];
  transactionDocuments: TransactionDocumentRecord[];
  transactionChecklist: TransactionChecklistSummary;
  /**
   * Estate operations from the client's side: the shared estate assets on the
   * project (never a private unit's), the client's own service requests and
   * service-charge statements, and the notices the organisation published.
   */
  estateAssets: EstateAssetRecord[];
  serviceRequests: { items: ServiceRequestRecord[]; summary: ServiceRequestSummary };
  estateAnnouncements: EstateAnnouncementRecord[];
  serviceCharges: { items: ServiceChargeRecord[]; summary: ServiceChargeSummary };
}

export function fetchPortalProjects(
  session: ApiSession,
): Promise<{ projects: PortalProjectRecord[] }> {
  return request<{ projects: PortalProjectRecord[] }>(session, "GET", "/portal/projects");
}

export function fetchPortalProject(
  session: ApiSession,
  projectId: string,
): Promise<PortalProjectView> {
  return request<PortalProjectView>(session, "GET", `/portal/projects/${projectId}`);
}

/** A notification record for the signed-in client: the source of truth, read or not. */
export interface ClientNotificationRecord {
  id: string;
  organisationId: string;
  recipientUserId: string;
  projectId: string | null;
  unitId: string | null;
  lifecycleId: string | null;
  communicationId: string | null;
  actionId: string | null;
  type: ClientNotificationType;
  title: string;
  body: string | null;
  readAt: string | null;
  deliveryState: string;
  createdAt: string;
  project: { id: string; name: string } | null;
}

export function fetchPortalNotifications(
  session: ApiSession,
  options: { unreadOnly?: boolean } = {},
): Promise<{ notifications: ClientNotificationRecord[]; unreadCount: number }> {
  const query = options.unreadOnly ? "?unreadOnly=true" : "";
  return request<{ notifications: ClientNotificationRecord[]; unreadCount: number }>(
    session,
    "GET",
    `/portal/notifications${query}`,
  );
}

export function markPortalNotificationRead(
  session: ApiSession,
  notificationId: string,
): Promise<{ notification: ClientNotificationRecord }> {
  return request<{ notification: ClientNotificationRecord }>(
    session,
    "POST",
    `/portal/notifications/${notificationId}/read`,
  );
}

export function markAllPortalNotificationsRead(session: ApiSession): Promise<{ updated: number }> {
  return request<{ updated: number }>(session, "POST", "/portal/notifications/read-all");
}

/* The actions a client may take on their own records, through the portal. */

export function completePortalAction(
  session: ApiSession,
  projectId: string,
  actionId: string,
): Promise<{ action: ClientActionRecord }> {
  return request<{ action: ClientActionRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/actions/${actionId}/complete`,
  );
}

export function acknowledgePortalCommunication(
  session: ApiSession,
  projectId: string,
  communicationId: string,
): Promise<{ communication: ClientCommunicationRecord }> {
  return request<{ communication: ClientCommunicationRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/communications/${communicationId}/acknowledge`,
  );
}

export function respondToPortalDecision(
  session: ApiSession,
  projectId: string,
  decisionId: string,
  input: { response: Extract<ClientDecisionStatus, "APPROVED" | "REJECTED">; note?: string | null },
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/decisions/${decisionId}/respond`,
    input,
  );
}

export function submitPortalDocumentRequest(
  session: ApiSession,
  projectId: string,
  requestId: string,
): Promise<{ request: DocumentRequestRecord }> {
  return request<{ request: DocumentRequestRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/document-requests/${requestId}/submit`,
  );
}

/** The client acknowledges the revised cost and schedule of a decision they answered. */
export function acknowledgePortalDecision(
  session: ApiSession,
  projectId: string,
  decisionId: string,
): Promise<{ decision: ClientDecisionRecord }> {
  return request<{ decision: ClientDecisionRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/decisions/${decisionId}/acknowledge`,
  );
}

/** The client acknowledges an approved, shared transaction-checklist row. */
export function acknowledgePortalTransactionDocument(
  session: ApiSession,
  projectId: string,
  transactionDocumentId: string,
): Promise<{ transactionDocument: TransactionDocumentRecord }> {
  return request<{ transactionDocument: TransactionDocumentRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/transaction-documents/${transactionDocumentId}/acknowledge`,
  );
}

export function fetchPortalDocumentDownloadUrl(
  session: ApiSession,
  projectId: string,
  documentId: string,
  versionId: string,
): Promise<DocumentDownloadTicket> {
  return request<DocumentDownloadTicket>(
    session,
    "GET",
    `/portal/projects/${projectId}/documents/${documentId}/versions/${versionId}/download`,
  );
}

/* The construction-participation actions a client may take, through the portal. */

/** The client confirms an inspection appointment that is still ahead of them. */
export function confirmPortalInspection(
  session: ApiSession,
  projectId: string,
  inspectionId: string,
): Promise<{ inspection: InspectionRecord }> {
  return request<{ inspection: InspectionRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/inspections/${inspectionId}/confirm`,
  );
}

/** The client asks for a settled inspection to be carried out again. */
export function requestPortalReinspection(
  session: ApiSession,
  projectId: string,
  inspectionId: string,
): Promise<{ inspection: InspectionRecord }> {
  return request<{ inspection: InspectionRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/inspections/${inspectionId}/request-reinspection`,
  );
}

/** The client raises a snag of their own against their unit. */
export function submitPortalSnag(
  session: ApiSession,
  projectId: string,
  input: { title: string; description?: string | null; location?: string | null },
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/snags`,
    input,
  );
}

/** The client confirms the organisation's fix for a snag. */
export function confirmPortalSnag(
  session: ApiSession,
  projectId: string,
  snagId: string,
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/snags/${snagId}/confirm`,
  );
}

/** The client reopens a snag whose fix is not good enough. */
export function reopenPortalSnag(
  session: ApiSession,
  projectId: string,
  snagId: string,
  input: { reopenNote: string },
): Promise<{ snag: SnagRecord }> {
  return request<{ snag: SnagRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/snags/${snagId}/reopen`,
    input,
  );
}

/** The client confirms a handover appointment. */
export function confirmPortalHandoverAppointment(
  session: ApiSession,
  projectId: string,
  appointmentId: string,
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/handover-appointments/${appointmentId}/confirm`,
  );
}

/** The client accepts the handover, or records an exception against it. */
export function acceptPortalHandoverAppointment(
  session: ApiSession,
  projectId: string,
  appointmentId: string,
  input: { exceptionNote?: string | null } = {},
): Promise<{ appointment: HandoverAppointmentRecord }> {
  return request<{ appointment: HandoverAppointmentRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/handover-appointments/${appointmentId}/accept`,
    input,
  );
}

/* The after-sales actions a client may take, through the portal. */

/** The client reports a defect against their own authorised unit. */
export function submitPortalDefect(
  session: ApiSession,
  projectId: string,
  input: { title: string; description?: string | null; location?: string | null },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/defects`,
    input,
  );
}

/** The client confirms the organisation's fix for a defect. */
export function confirmPortalDefect(
  session: ApiSession,
  projectId: string,
  defectId: string,
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/defects/${defectId}/confirm`,
  );
}

/** The client reopens a defect whose fix is not good enough. */
export function reopenPortalDefect(
  session: ApiSession,
  projectId: string,
  defectId: string,
  input: { reopenNote: string },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/defects/${defectId}/reopen`,
    input,
  );
}

/** The client escalates their own defect case. */
export function escalatePortalDefect(
  session: ApiSession,
  projectId: string,
  defectId: string,
  input: { escalationNote: string },
): Promise<{ defect: DefectRecord }> {
  return request<{ defect: DefectRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/defects/${defectId}/escalate`,
    input,
  );
}

/* The estate-operations actions a client may take, through the portal. */

/**
 * The client raises a service request of their own. It targets either their own
 * unit or a shared estate asset — never both, never neither. Passing
 * `estateAssetId` points the request at a shared asset; otherwise it is aimed
 * at the client's own unit.
 */
export function submitPortalServiceRequest(
  session: ApiSession,
  projectId: string,
  input: {
    title: string;
    description?: string | null;
    category: ServiceRequestCategory;
    priority: ServiceRequestPriority;
    estateAssetId?: string | null;
  },
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/service-requests`,
    input,
  );
}

/** The client cancels their own outstanding service request. */
export function cancelPortalServiceRequest(
  session: ApiSession,
  projectId: string,
  serviceRequestId: string,
  input: { cancellationReason?: string | null } = {},
): Promise<{ serviceRequest: ServiceRequestRecord }> {
  return request<{ serviceRequest: ServiceRequestRecord }>(
    session,
    "POST",
    `/portal/projects/${projectId}/service-requests/${serviceRequestId}/cancel`,
    input,
  );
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
