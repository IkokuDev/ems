import type {
  InvitationStatus,
  MembershipRole,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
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
