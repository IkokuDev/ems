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

export type HandoverAppointment = {
  id: string;
  clientId: string;
  unitId: string;
  scheduledFor: string;
  location: string;
  status: "proposed" | "confirmed" | "completed" | "exception";
  notes?: string;
};

/**
 * The steps of the fictional client journey shown in presentation mode. Each
 * step names what the internal staff view shows and what the same record looks
 * like in the client portal, so the separation between the two is visible.
 */
export type JourneyStep = {
  number: number;
  title: string;
  description: string;
  /** What the internal developer-staff view shows for this step. */
  internalView: string;
  /** What the client sees through the portal for the same step. */
  clientView: string;
  /** A route to a presentation view that stands in for the internal record. */
  internalHref: string;
  /** The portal anchor that shows the client-facing side. */
  clientAnchor: string;
};

/** A task waiting on the client — the client action centre. */
export type ClientAction = {
  id: string;
  clientId: string;
  title: string;
  actionType:
    | "Review a document"
    | "Approve a decision"
    | "Make a payment"
    | "Confirm handover"
    | "Book an inspection"
    | "Respond to a request"
    | "Complete your details";
  status: "outstanding" | "in_progress" | "completed" | "overdue";
  dueDate: string;
  guidance: string;
};

/**
 * A message on the client communication timeline. An internal note is listed
 * here with `sharedWithClient: false` so the demo can show that the client
 * never sees it.
 */
export type ClientCommunication = {
  id: string;
  clientId: string;
  channel: "Portal message" | "Email" | "Phone note" | "Site meeting";
  category: "Update" | "Notice" | "Request" | "Decision" | "Financial";
  subject: string;
  body: string;
  sentOn: string;
  sentBy: string;
  /** False for an internal note that must never reach the client. */
  sharedWithClient: boolean;
};

export type DelayNotice = {
  id: string;
  clientId: string;
  title: string;
  reason: string;
  originalDate: string;
  revisedDate: string;
  issuedOn: string;
  note: string;
};

export type ClientDecisionOption = {
  label: string;
  costImpact: number;
  timeImpactDays: number;
};

export type ClientDecision = {
  id: string;
  clientId: string;
  title: string;
  decisionType: "Selection" | "Variation" | "Upgrade" | "Layout change";
  status: "presented" | "decided" | "declined" | "expired";
  presentedOn: string;
  decidedOn?: string;
  chosenOption?: string;
  response?: string;
  options: ClientDecisionOption[];
};

export type Variation = {
  id: string;
  clientId: string;
  reference: string;
  title: string;
  description: string;
  costImpact: number;
  timeImpactDays: number;
  status: "proposed" | "approved" | "rejected" | "implemented";
};

export type Snag = {
  id: string;
  clientId: string;
  inspectionType: string;
  sequence: number;
  title: string;
  location: string;
  status: "open" | "in_progress" | "resolved" | "confirmed";
  raisedByClient: boolean;
};

export type DefectReport = {
  id: string;
  clientId: string;
  reference: string;
  title: string;
  category: string;
  severity: "low" | "medium" | "high" | "urgent";
  status: "reported" | "acknowledged" | "in_progress" | "resolved" | "confirmed" | "closed";
  raisedOn: string;
  response?: string;
  resolvedOn?: string;
};

export type Reservation = {
  id: string;
  clientId: string;
  reference: string;
  unitId: string;
  reservedOn: string;
  expiryDate: string;
  depositAmount: number;
  status: "reserved" | "converted" | "expired" | "cancelled";
  salesAgreement: string;
};

/** A required document the client must provide or receive — the checklist view. */
export type DocumentChecklistItem = {
  id: string;
  clientId: string;
  title: string;
  required: boolean;
  status: "received" | "outstanding" | "approved" | "superseded";
  requestedOn: string;
};

export type ServiceRequestView = {
  id: string;
  clientId: string;
  title: string;
  /** Either the client's own unit or a shared estate facility. */
  target: string;
  category: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "submitted" | "acknowledged" | "in_progress" | "resolved" | "closed" | "cancelled";
  raisedOn: string;
  resolutionNote?: string;
};

export type EstateAnnouncementView = {
  id: string;
  projectId: string;
  title: string;
  category: string;
  publishedOn: string;
  body: string;
  status: "draft" | "published" | "archived";
};

export type ServiceChargeView = {
  id: string;
  clientId: string;
  periodLabel: string;
  amount: number;
  currency: "NGN";
  dueDate: string;
  status: "draft" | "issued" | "paid" | "void";
};

export type EstateAssetView = {
  id: string;
  projectId: string;
  name: string;
  category: string;
  location: string;
  status: "planned" | "active" | "maintenance" | "retired";
  /** A shared asset holds no unit; a private one belongs to a household. */
  shared: boolean;
};

export type ManagementTransferView = {
  id: string;
  projectId: string;
  type: string;
  status: "draft" | "in_progress" | "completed" | "cancelled";
  fromParty: string;
  toParty: string;
  effectiveDate: string;
  checklist: {
    label: string;
    status: "pending" | "in_progress" | "complete" | "not_applicable";
  }[];
};
