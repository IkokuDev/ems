/**
 * Types for the fictional demo dataset used by the presentation experience.
 *
 * This module is web-only and contains no production logic. It exists so the
 * platform can be demonstrated to estate developers, partners, and clients
 * before every production workflow is implemented (see ADR 0003).
 */

export type ProjectStatus = "planning" | "active" | "on_hold" | "completed";
export type ProjectHealth = "on_track" | "at_risk" | "delayed";
export type ProjectType = "residential" | "mixed_use" | "commercial" | "industrial";

export type Department =
  | "Leadership"
  | "Project Management"
  | "Site Operations"
  | "Finance"
  | "Sales & Client Service"
  | "Legal & Compliance"
  | "Design & Engineering";

export type Organisation = {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  headquarters: string;
  foundedYear: number;
  staffCount: number;
  activeProjectCount: number;
};

export type TeamMember = {
  id: string;
  name: string;
  jobTitle: string;
  email: string;
  department: Department;
  baseLocation: string;
  /** Platform-level role, mirroring the membership roles defined in @ems/domain. */
  platformRole: "Owner" | "Admin" | "Manager" | "Member" | "Viewer";
  projectIds: string[];
  responsibilities: string[];
  utilisationPercent: number;
};

export type ProjectLocation = {
  city: string;
  region: string;
  country: string;
  coordinates: { lat: number; lng: number };
};

export type Project = {
  id: string;
  code: string;
  name: string;
  type: ProjectType;
  status: ProjectStatus;
  health: ProjectHealth;
  location: ProjectLocation;
  summary: string;
  managerId: string;
  teamIds: string[];
  startDate: string;
  targetCompletion: string;
  actualCompletion?: string;
  progressPercent: number;
  unitCount: number;
  currency: "NGN";
  budget: number;
  committed: number;
  spent: number;
  forecastToComplete: number;
  clientIds: string[];
};

export type MilestoneStatus = "complete" | "in_progress" | "at_risk" | "delayed" | "not_started";

export type Milestone = {
  id: string;
  projectId: string;
  name: string;
  plannedDate: string;
  actualDate?: string;
  status: MilestoneStatus;
  ownerId: string;
  weightPercent: number;
};

export type TaskStatus = "todo" | "in_progress" | "blocked" | "done";

export type Task = {
  id: string;
  projectId: string;
  milestoneId: string;
  name: string;
  ownerId: string;
  status: TaskStatus;
  plannedStart: string;
  plannedEnd: string;
  actualStart?: string;
  actualEnd?: string;
  dependsOn: string[];
  delayDays: number;
  delayReason?: string;
};

export type SitePhoto = {
  id: string;
  url: string;
  caption: string;
};

export type ProgressUpdate = {
  id: string;
  projectId: string;
  authorId: string;
  date: string;
  title: string;
  summary: string;
  weather: string;
  workforceOnSite: number;
  progressPercent: number;
  sharedWithClient: boolean;
  photos: SitePhoto[];
};

export type ReportKind = "weekly" | "monthly";
export type ReportStatus = "draft" | "in_review" | "approved" | "shared";

export type Report = {
  id: string;
  kind: ReportKind;
  /** Undefined for portfolio-level (organisation-wide) reports. */
  projectId?: string;
  title: string;
  periodLabel: string;
  status: ReportStatus;
  preparedById: string;
  approvedById?: string;
  issuedOn: string;
  highlights: string[];
  metrics: { label: string; value: string }[];
};

export type Unit = {
  id: string;
  projectId: string;
  building: string;
  number: string;
  unitType: string;
  sizeSqm: number;
  status: "off_plan" | "under_construction" | "completed";
  price: number;
};

export type ClientAccount = {
  id: string;
  name: string;
  email: string;
  relationship: "Homeowner" | "Off-plan buyer" | "Investor" | "Corporate buyer";
  projectId: string;
  unitId: string;
  invitationStatus: "invited" | "active";
  accessGrantedOn: string;
};

export type SharedDocument = {
  id: string;
  projectId: string;
  clientId: string;
  title: string;
  category: string;
  version: string;
  uploadedOn: string;
  status: "approved" | "pending_review" | "superseded";
  sizeLabel: string;
};

export type PaymentLedgerEntry = {
  id: string;
  clientId: string;
  label: string;
  dueDate: string;
  amount: number;
  paidAmount: number;
  status: "paid" | "due" | "overdue" | "scheduled";
  reference: string;
};

export type PortalIssue = {
  id: string;
  clientId: string;
  projectId: string;
  title: string;
  category: "Question" | "Defect" | "Request";
  raisedOn: string;
  status: "open" | "in_progress" | "resolved";
  response?: string;
};

export type Inspection = {
  id: string;
  clientId: string;
  unitId: string;
  inspectionType: "Structural" | "MEP" | "Snagging" | "Pre-handover";
  scheduledFor: string;
  status: "scheduled" | "passed" | "completed_with_snags" | "failed";
  inspectorName: string;
  openSnags: number;
};

export type HandoverItem = {
  id: string;
  clientId: string;
  label: string;
  status: "complete" | "in_progress" | "pending";
  owner: string;
};
