import type {
  AssetCategory,
  AssetStatus,
  AuditAction,
  AuditEntityType,
  BudgetStatus,
  BuildingStatus,
  CostCategory,
  CostEntryType,
  DeadlineState,
  InvitationStatus,
  MembershipRole,
  MilestoneStatus,
  PaymentMethod,
  PaymentState,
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
  WeatherCondition,
} from "@ems/domain";

/**
 * Human-readable labels for the domain vocabularies.
 *
 * The API speaks in enums so that records stay unambiguous; the interface
 * speaks in words. Keeping the mapping in one place stops the same enum being
 * spelt three different ways on three screens.
 */

export const MEMBERSHIP_ROLE_LABELS: Record<MembershipRole, string> = {
  OWNER: "Owner",
  ADMIN: "Administrator",
  MANAGER: "Manager",
  MEMBER: "Team member",
  VIEWER: "Viewer",
  CLIENT: "Client",
  CONTRACTOR: "Contractor",
};

export const PROJECT_ROLE_LABELS: Record<ProjectRole, string> = {
  PROJECT_MANAGER: "Project manager",
  DESIGN_LEAD: "Design lead",
  SITE_SUPERVISOR: "Site supervisor",
  QUANTITY_SURVEYOR: "Quantity surveyor",
  FINANCE: "Finance",
  SALES: "Sales",
  CLIENT_STAKEHOLDER: "Client stakeholder",
  CONSULTANT: "Consultant",
};

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  RESIDENTIAL: "Residential",
  COMMERCIAL: "Commercial",
  MIXED_USE: "Mixed use",
  INDUSTRIAL: "Industrial",
  LOGISTICS: "Logistics",
  RETAIL: "Retail",
  HOSPITALITY: "Hospitality",
  CIVIC: "Civic",
};

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  PLANNING: "Planning",
  ACTIVE: "Active",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const PROJECT_HEALTH_LABELS: Record<ProjectHealth, string> = {
  ON_TRACK: "On track",
  AT_RISK: "At risk",
  DELAYED: "Delayed",
  CRITICAL: "Critical",
};

export const INVITATION_STATUS_LABELS: Record<InvitationStatus, string> = {
  PENDING: "Pending",
  ACCEPTED: "Accepted",
  REVOKED: "Revoked",
  EXPIRED: "Expired",
};

export const PHASE_STATUS_LABELS: Record<PhaseStatus, string> = {
  PLANNED: "Planned",
  IN_PROGRESS: "In progress",
  ON_HOLD: "On hold",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const BUILDING_STATUS_LABELS: Record<BuildingStatus, string> = {
  PLANNED: "Planned",
  UNDER_CONSTRUCTION: "Under construction",
  COMPLETED: "Completed",
  ON_HOLD: "On hold",
};

export const UNIT_TYPE_LABELS: Record<UnitType, string> = {
  APARTMENT: "Apartment",
  DUPLEX: "Duplex",
  TERRACE: "Terrace",
  DETACHED: "Detached house",
  BUNGALOW: "Bungalow",
  OFFICE: "Office",
  SHOP: "Shop",
  WAREHOUSE: "Warehouse",
  PLOT: "Plot",
  OTHER: "Other",
};

export const UNIT_STATUS_LABELS: Record<UnitStatus, string> = {
  AVAILABLE: "Available",
  RESERVED: "Reserved",
  SOLD: "Sold",
  HANDED_OVER: "Handed over",
  NOT_FOR_SALE: "Not for sale",
};

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  STRUCTURE: "Structure",
  MECHANICAL: "Mechanical",
  ELECTRICAL: "Electrical",
  PLUMBING: "Plumbing",
  FINISHES: "Finishes",
  EQUIPMENT: "Equipment",
  INFRASTRUCTURE: "Infrastructure",
  LANDSCAPE: "Landscape",
  OTHER: "Other",
};

export const ASSET_STATUS_LABELS: Record<AssetStatus, string> = {
  PLANNED: "Planned",
  PROCURED: "Procured",
  INSTALLED: "Installed",
  OPERATIONAL: "Operational",
  MAINTENANCE: "In maintenance",
  DECOMMISSIONED: "Decommissioned",
};

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  NOT_STARTED: "Not started",
  IN_PROGRESS: "In progress",
  AT_RISK: "At risk",
  DELAYED: "Delayed",
  COMPLETE: "Complete",
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  TODO: "To do",
  IN_PROGRESS: "In progress",
  BLOCKED: "Blocked",
  DONE: "Done",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  CRITICAL: "Critical",
};

export const DEADLINE_STATE_LABELS: Record<DeadlineState, string> = {
  DONE: "Done",
  OVERDUE: "Overdue",
  BLOCKED: "Blocked",
  DUE_SOON: "Due soon",
  ON_TRACK: "On track",
  UNSCHEDULED: "Unscheduled",
};

export const WEATHER_CONDITION_LABELS: Record<WeatherCondition, string> = {
  CLEAR: "Clear",
  CLOUDY: "Cloudy",
  RAIN: "Rain",
  HEAVY_RAIN: "Heavy rain",
  WIND: "Wind",
  HEAT: "Heat",
  OTHER: "Other",
};

export const BUDGET_STATUS_LABELS: Record<BudgetStatus, string> = {
  DRAFT: "Draft",
  APPROVED: "Approved",
};

export const COST_ENTRY_TYPE_LABELS: Record<CostEntryType, string> = {
  COMMITTED: "Committed",
  ACTUAL: "Actual",
};

export const COST_CATEGORY_LABELS: Record<CostCategory, string> = {
  LAND: "Land",
  DESIGN: "Design",
  CONSTRUCTION: "Construction",
  MATERIALS: "Materials",
  LABOUR: "Labour",
  EQUIPMENT: "Equipment",
  PROFESSIONAL_FEES: "Professional fees",
  PERMITS: "Permits and approvals",
  MARKETING: "Marketing",
  FINANCE: "Finance",
  CONTINGENCY: "Contingency",
  OTHER: "Other",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  BANK_TRANSFER: "Bank transfer",
  CARD: "Card",
  CASH: "Cash",
  CHEQUE: "Cheque",
  OTHER: "Other",
};

export const PAYMENT_STATE_LABELS: Record<PaymentState, string> = {
  PAID: "Paid",
  PART_PAID: "Part paid",
  OUTSTANDING: "Outstanding",
};

export const VARIATION_TYPE_LABELS: Record<VariationType, string> = {
  ADDITION: "Addition",
  OMISSION: "Omission",
};

export const VARIATION_STATUS_LABELS: Record<VariationStatus, string> = {
  DRAFT: "Draft",
  SUBMITTED: "Submitted",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const AUDIT_ACTION_LABELS: Record<AuditAction, string> = {
  "organisation.registered": "Organisation registered",
  "organisation.updated": "Organisation updated",
  "member.invited": "Member invited",
  "member.invitation_revoked": "Invitation revoked",
  "member.invitation_accepted": "Invitation accepted",
  "member.role_changed": "Member role changed",
  "member.removed": "Member removed",
  "project.created": "Project created",
  "project.updated": "Project updated",
  "project.archived": "Project archived",
  "project.member_assigned": "Project member assigned",
  "project.member_removed": "Project member removed",
  "phase.created": "Phase created",
  "phase.updated": "Phase updated",
  "phase.deleted": "Phase deleted",
  "building.created": "Building created",
  "building.updated": "Building updated",
  "building.deleted": "Building deleted",
  "unit.created": "Unit created",
  "unit.updated": "Unit updated",
  "unit.deleted": "Unit deleted",
  "asset.created": "Asset created",
  "asset.updated": "Asset updated",
  "asset.deleted": "Asset deleted",
  "milestone.created": "Milestone created",
  "milestone.updated": "Milestone updated",
  "milestone.deleted": "Milestone deleted",
  "task.created": "Task created",
  "task.updated": "Task updated",
  "task.deleted": "Task deleted",
  "task.dependency_added": "Dependency added",
  "task.dependency_removed": "Dependency removed",
  "site_update.created": "Site update filed",
  "site_update.updated": "Site update edited",
  "site_update.deleted": "Site update removed",
  "site_update.shared_with_client": "Site update shared with client",
  "budget.created": "Budget created",
  "budget.updated": "Budget updated",
  "budget.approved": "Budget approved",
  "budget.deleted": "Budget deleted",
  "budget_line.added": "Budget line added",
  "budget_line.updated": "Budget line updated",
  "budget_line.removed": "Budget line removed",
  "cost_entry.created": "Cost entry recorded",
  "cost_entry.updated": "Cost entry updated",
  "cost_entry.deleted": "Cost entry removed",
  "payment_milestone.created": "Payment milestone added",
  "payment_milestone.updated": "Payment milestone updated",
  "payment_milestone.deleted": "Payment milestone removed",
  "payment.recorded": "Payment recorded",
  "payment.updated": "Payment updated",
  "payment.deleted": "Payment removed",
  "variation.created": "Variation raised",
  "variation.updated": "Variation updated",
  "variation.submitted": "Variation submitted",
  "variation.approved": "Variation approved",
  "variation.rejected": "Variation rejected",
  "variation.deleted": "Variation removed",
};

export const AUDIT_ENTITY_TYPE_LABELS: Record<AuditEntityType, string> = {
  organisation: "Organisation",
  organisation_membership: "Membership",
  invitation: "Invitation",
  project: "Project",
  project_membership: "Project membership",
  project_phase: "Phase",
  building: "Building",
  unit: "Unit",
  asset: "Asset",
  milestone: "Milestone",
  task: "Task",
  site_update: "Site update",
  budget: "Budget",
  budget_line: "Budget line",
  cost_entry: "Cost entry",
  payment_milestone: "Payment milestone",
  payment: "Payment",
  variation: "Variation",
};
