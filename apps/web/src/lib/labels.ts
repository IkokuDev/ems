import type {
  AssetCategory,
  AssetStatus,
  BuildingStatus,
  DeadlineState,
  InvitationStatus,
  MembershipRole,
  MilestoneStatus,
  PhaseStatus,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
  TaskPriority,
  TaskStatus,
  UnitStatus,
  UnitType,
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
