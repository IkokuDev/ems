import type {
  AccessDeviceKind,
  AllocationStatus,
  AssetCategory,
  AssetStatus,
  AuditAction,
  AuditEntityType,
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
  CostCategory,
  CostEntryType,
  DeadlineState,
  DefectCategory,
  DefectSeverity,
  DefectStatus,
  DelayReasonCategory,
  DocumentRequestStatus,
  DocumentApprovalStatus,
  DocumentCategory,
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
  HandoverAppointmentStatus,
  HandoverStatus,
  InspectionStatus,
  InspectionType,
  InvitationStatus,
  ManagementTransferItemStatus,
  ManagementTransferStatus,
  ManagementTransferType,
  MembershipRole,
  MilestoneStatus,
  OccupancyStatus,
  PaymentMethod,
  PaymentState,
  PhaseStatus,
  ProjectHealth,
  ProjectRole,
  ProjectStatus,
  ProjectType,
  RefundStatus,
  ReportKind,
  ReportStatus,
  ReservationStatus,
  ServiceChargeStatus,
  ServiceRequestCategory,
  ServiceRequestPriority,
  ServiceRequestStatus,
  SiteVisitStatus,
  SiteVisitType,
  SnagStatus,
  StakeholderRelationship,
  TaskPriority,
  TaskStatus,
  TransactionDocumentGroup,
  TransactionDocumentStatus,
  TransactionDocumentType,
  UnitStatus,
  UnitType,
  VariationStatus,
  VariationType,
  WarrantyKind,
  WarrantyStatus,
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

export const REPORT_KIND_LABELS: Record<ReportKind, string> = {
  WEEKLY: "Weekly project report",
  MONTHLY: "Monthly portfolio report",
};

export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  DRAFT: "Draft",
  APPROVED: "Approved",
  SHARED: "Shared with client",
};

export const STAKEHOLDER_RELATIONSHIP_LABELS: Record<StakeholderRelationship, string> = {
  HOMEOWNER: "Homeowner",
  OFF_PLAN_BUYER: "Off-plan buyer",
  INVESTOR: "Investor",
  CORPORATE_BUYER: "Corporate buyer",
  LANDOWNER: "Landowner",
  DEVELOPMENT_PARTNER: "Development partner",
  GOVERNMENT_PARTNER: "Government partner",
  CONTRACTOR: "Contractor",
  CONSULTANT: "Consultant",
  AGENT: "Agent",
  OTHER: "Other",
};

export const CLIENT_ISSUE_CATEGORY_LABELS: Record<ClientIssueCategory, string> = {
  QUESTION: "Question",
  REQUEST: "Request",
  DEFECT: "Defect",
  COMPLAINT: "Complaint",
};

export const CLIENT_ISSUE_STATUS_LABELS: Record<ClientIssueStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
};

export const INSPECTION_TYPE_LABELS: Record<InspectionType, string> = {
  STRUCTURAL: "Structural",
  MEP: "Mechanical, electrical & plumbing",
  SNAGGING: "Snagging",
  PRE_HANDOVER: "Pre-handover",
  FINAL: "Final",
};

export const INSPECTION_STATUS_LABELS: Record<InspectionStatus, string> = {
  SCHEDULED: "Scheduled",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  COMPLETED_WITH_SNAGS: "Completed with snags",
  CANCELLED: "Cancelled",
};

export const HANDOVER_STATUS_LABELS: Record<HandoverStatus, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In progress",
  COMPLETE: "Complete",
  NOT_APPLICABLE: "Not applicable",
};

export const SNAG_STATUS_LABELS: Record<SnagStatus, string> = {
  OPEN: "Open",
  RESOLVED: "Resolved",
  CONFIRMED: "Confirmed",
  REOPENED: "Reopened",
};

export const HANDOVER_APPOINTMENT_STATUS_LABELS: Record<HandoverAppointmentStatus, string> = {
  SCHEDULED: "Scheduled",
  CONFIRMED: "Confirmed",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const ACCESS_DEVICE_KIND_LABELS: Record<AccessDeviceKind, string> = {
  KEY: "Key",
  FOB: "Fob",
  CARD: "Card",
  CODE: "Entry code",
  REMOTE: "Remote",
  OTHER: "Other",
};

export const DEFECT_STATUS_LABELS: Record<DefectStatus, string> = {
  REPORTED: "Reported",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CONFIRMED: "Confirmed",
  REOPENED: "Reopened",
  ESCALATED: "Escalated",
  CLOSED: "Closed",
};

export const DEFECT_CATEGORY_LABELS: Record<DefectCategory, string> = {
  STRUCTURAL: "Structural",
  MEP: "Mechanical, electrical & plumbing",
  FINISHING: "Finishing",
  WATERPROOFING: "Waterproofing",
  DOORS_WINDOWS: "Doors & windows",
  ELECTRICAL: "Electrical",
  PLUMBING: "Plumbing",
  EXTERNAL: "External works",
  OTHER: "Other",
};

export const DEFECT_SEVERITY_LABELS: Record<DefectSeverity, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const WARRANTY_KIND_LABELS: Record<WarrantyKind, string> = {
  STRUCTURAL: "Structural",
  MEP: "Mechanical, electrical & plumbing",
  FINISHING: "Finishing",
  COMPREHENSIVE: "Comprehensive",
  OTHER: "Other",
};

export const WARRANTY_STATUS_LABELS: Record<WarrantyStatus, string> = {
  SCHEDULED: "Scheduled",
  ACTIVE: "Active",
  EXPIRED: "Expired",
};

export const CLIENT_LIFECYCLE_STAGE_LABELS: Record<ClientLifecycleStage, string> = {
  LEAD: "Lead",
  QUALIFIED: "Qualified",
  SITE_VISIT_PLANNED: "Site visit planned",
  SITE_VISITED: "Site visited",
  PROPOSAL_SENT: "Proposal sent",
  RESERVED: "Reserved",
  ALLOCATED: "Allocated",
  CONTRACT_PENDING: "Contract pending",
  CONTRACTED: "Contracted",
  IN_PROGRESS: "In progress",
  READY_FOR_INSPECTION: "Ready for inspection",
  INSPECTION_IN_PROGRESS: "Inspection in progress",
  READY_FOR_HANDOVER: "Ready for handover",
  HANDED_OVER: "Handed over",
  DEFECTS_PERIOD: "Defects period",
  ACTIVE_OWNER: "Active owner",
  RESIDENT: "Resident",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

export const CLIENT_ACTION_TYPE_LABELS: Record<ClientActionType, string> = {
  DOCUMENT_UPLOAD: "Upload a document",
  DOCUMENT_ACKNOWLEDGE: "Acknowledge a document",
  PAYMENT_DUE: "Payment due",
  DECISION_RESPONSE: "Respond to a decision",
  INSPECTION_SCHEDULE: "Schedule an inspection",
  SNAG_CONFIRM: "Confirm snag work",
  HANDOVER_STEP: "Complete a handover step",
  QUESTION_RESPONSE: "Answer a question",
  OTHER: "Other",
};

export const CLIENT_ACTION_STATUS_LABELS: Record<ClientActionStatus, string> = {
  OPEN: "Open",
  IN_PROGRESS: "In progress",
  COMPLETE: "Complete",
  CANCELLED: "Cancelled",
};

export const CLIENT_COMMUNICATION_CATEGORY_LABELS: Record<ClientCommunicationCategory, string> = {
  MILESTONE: "Milestone",
  PROGRESS: "Progress",
  DELAY: "Delay notice",
  RESERVATION: "Reservation",
  PAYMENT: "Payment",
  DOCUMENT: "Document",
  INSPECTION: "Inspection",
  HANDOVER: "Handover",
  DECISION: "Decision",
  ANNOUNCEMENT: "Announcement",
  ISSUE: "Issue",
  GENERAL: "General",
};

export const CLIENT_COMMUNICATION_CHANNEL_LABELS: Record<ClientCommunicationChannel, string> = {
  PORTAL: "Portal",
  EMAIL: "Email",
  SMS: "SMS",
  WHATSAPP: "WhatsApp",
  PHONE: "Phone",
  MEETING: "Meeting",
  OTHER: "Other",
};

export const CLIENT_COMMUNICATION_STATUS_LABELS: Record<ClientCommunicationStatus, string> = {
  DRAFT: "Draft",
  IN_REVIEW: "In review",
  APPROVED: "Approved",
  SHARED: "Shared with client",
  REVOKED: "Revoked",
};

export const DELAY_REASON_LABELS: Record<DelayReasonCategory, string> = {
  WEATHER: "Weather",
  MATERIALS: "Materials",
  LABOUR: "Labour",
  APPROVALS: "Approvals",
  FUNDING: "Funding",
  DESIGN: "Design",
  CLIENT_REQUEST: "Client request",
  CONTRACTOR: "Contractor",
  SITE: "Site conditions",
  OTHER: "Other",
};

export const CLIENT_NOTIFICATION_TYPE_LABELS: Record<ClientNotificationType, string> = {
  ACTION_ASSIGNED: "Action assigned",
  ACTION_DUE: "Action due",
  COMMUNICATION_SHARED: "Communication shared",
  STAGE_CHANGED: "Stage changed",
  DOCUMENT_REQUESTED: "Document requested",
  DECISION_REQUESTED: "Decision requested",
  ISSUE_RESPONDED: "Issue responded to",
  OTHER: "Other",
};

export const DOCUMENT_REQUEST_STATUS_LABELS: Record<DocumentRequestStatus, string> = {
  REQUESTED: "Requested",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  ACCEPTED: "Accepted",
  REJECTED: "Rejected",
  CANCELLED: "Cancelled",
};

export const CLIENT_DECISION_TYPE_LABELS: Record<ClientDecisionType, string> = {
  FINISH_SELECTION: "Finish selection",
  SPECIFICATION: "Specification",
  UPGRADE: "Upgrade",
  LAYOUT: "Layout",
  CLIENT_VARIATION: "Client variation",
  DEVELOPER_NOTICE: "Developer notice",
  OTHER: "Other",
};

export const CLIENT_DECISION_STATUS_LABELS: Record<ClientDecisionStatus, string> = {
  DRAFT: "Draft",
  AWAITING_RESPONSE: "Awaiting response",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  EXPIRED: "Expired",
  WITHDRAWN: "Withdrawn",
};

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  CONTRACT: "Contract",
  DRAWING: "Drawing",
  PERMIT: "Permit",
  CERTIFICATE: "Certificate",
  APPROVAL: "Approval",
  REPORT: "Report",
  PHOTO: "Photograph",
  FINANCIAL: "Financial",
  LEGAL: "Legal",
  CORRESPONDENCE: "Correspondence",
  OTHER: "Other",
};

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  SUPERSEDED: "Superseded",
  ARCHIVED: "Archived",
};

export const DOCUMENT_APPROVAL_STATUS_LABELS: Record<DocumentApprovalStatus, string> = {
  NOT_REQUIRED: "Not required",
  PENDING: "Pending",
  APPROVED: "Approved",
  REJECTED: "Rejected",
};

export const ENQUIRY_SOURCE_LABELS: Record<EnquirySource, string> = {
  WALK_IN: "Walk-in",
  REFERRAL: "Referral",
  WEBSITE: "Website",
  SOCIAL_MEDIA: "Social media",
  ADVERTISEMENT: "Advertisement",
  EVENT: "Event",
  AGENT: "Agent",
  RETURNING_CLIENT: "Returning client",
  CORPORATE: "Corporate",
  OTHER: "Other",
};

export const ENQUIRY_CLIENT_TYPE_LABELS: Record<EnquiryClientType, string> = {
  INDIVIDUAL: "Individual",
  COUPLE: "Couple",
  CORPORATE: "Corporate",
  INSTITUTIONAL: "Institutional",
  GOVERNMENT: "Government",
  OTHER: "Other",
};

export const ENQUIRY_INTENDED_USE_LABELS: Record<EnquiryIntendedUse, string> = {
  HOME: "Home",
  INVESTMENT: "Investment",
  LAND: "Land",
  BUSINESS: "Business",
  CORPORATE: "Corporate",
  CUSTOM_BUILD: "Custom build",
  OTHER: "Other",
};

export const ENQUIRY_PROFILE_LABELS: Record<EnquiryProfile, string> = {
  LOCAL: "Local",
  DIASPORA: "Diaspora",
  CORPORATE: "Corporate",
  INSTITUTIONAL: "Institutional",
  OTHER: "Other",
};

export const ENQUIRY_STATUS_LABELS: Record<EnquiryStatus, string> = {
  NEW: "New",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  CONVERTED: "Converted",
  LOST: "Lost",
  ARCHIVED: "Archived",
};

export const SITE_VISIT_TYPE_LABELS: Record<SiteVisitType, string> = {
  PHYSICAL: "Physical",
  VIRTUAL: "Virtual",
};

export const SITE_VISIT_STATUS_LABELS: Record<SiteVisitStatus, string> = {
  REQUESTED: "Requested",
  SCHEDULED: "Scheduled",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No show",
};

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  DRAFT: "Draft",
  ACTIVE: "Active",
  EXPIRED: "Expired",
  CANCELLED: "Cancelled",
  CONVERTED: "Converted",
};

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  NOT_APPLICABLE: "Not applicable",
  PENDING: "Pending",
  PARTIAL: "Partially refunded",
  REFUNDED: "Refunded",
};

export const ALLOCATION_STATUS_LABELS: Record<AllocationStatus, string> = {
  DRAFT: "Draft",
  ISSUED: "Issued",
  ACCEPTED: "Accepted",
  CANCELLED: "Cancelled",
};

export const TRANSACTION_DOCUMENT_TYPE_LABELS: Record<TransactionDocumentType, string> = {
  RESERVATION_FORM: "Reservation form",
  RESERVATION_RECEIPT: "Reservation receipt",
  ALLOCATION_LETTER: "Allocation letter",
  OFFER: "Offer",
  SALE_AGREEMENT: "Sale agreement",
  OFF_PLAN_AGREEMENT: "Off-plan agreement",
  LEASE: "Lease",
  PAYMENT_SCHEDULE: "Payment schedule",
  IDENTITY: "Identity document",
  TITLE: "Title",
  SPECIFICATION: "Specification",
  DEED: "Deed",
  OTHER: "Other",
};

export const TRANSACTION_DOCUMENT_STATUS_LABELS: Record<TransactionDocumentStatus, string> = {
  OUTSTANDING: "Outstanding",
  REQUESTED: "Requested",
  RECEIVED: "Received",
  UNDER_REVIEW: "Under review",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  WAIVED: "Waived",
};

export const TRANSACTION_DOCUMENT_GROUP_LABELS: Record<TransactionDocumentGroup, string> = {
  PRE_SALE: "Before the sale",
  AGREEMENT: "Agreement",
  PAYMENT: "Payment",
  IDENTITY: "Identity",
  TITLE: "Title",
  COMPLIANCE: "Compliance",
  HANDOVER: "Handover",
  OTHER: "Other paperwork",
};

export const ESTATE_ASSET_CATEGORY_LABELS: Record<EstateAssetCategory, string> = {
  AMENITY: "Amenity",
  UTILITY: "Utility",
  ROAD: "Road",
  LANDSCAPE: "Landscape",
  SECURITY: "Security",
  COMMUNAL_BUILDING: "Communal building",
  DRAINAGE: "Drainage",
  OTHER: "Other",
};

export const ESTATE_ASSET_STATUS_LABELS: Record<EstateAssetStatus, string> = {
  PLANNED: "Planned",
  ACTIVE: "Active",
  MAINTENANCE: "In maintenance",
  RETIRED: "Retired",
};

export const OCCUPANCY_STATUS_LABELS: Record<OccupancyStatus, string> = {
  OWNER_OCCUPIER: "Owner-occupier",
  TENANT: "Tenant",
  VACANT: "Vacant",
  ABSENTEE_OWNER: "Absentee owner",
  OTHER: "Other",
};

export const SERVICE_REQUEST_CATEGORY_LABELS: Record<ServiceRequestCategory, string> = {
  PLUMBING: "Plumbing",
  ELECTRICAL: "Electrical",
  CLEANING: "Cleaning",
  SECURITY: "Security",
  LANDSCAPING: "Landscaping",
  WASTE: "Waste",
  COMMON_AREA_REPAIR: "Common-area repair",
  UTILITIES: "Utilities",
  OTHER: "Other",
};

export const SERVICE_REQUEST_PRIORITY_LABELS: Record<ServiceRequestPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

export const SERVICE_REQUEST_STATUS_LABELS: Record<ServiceRequestStatus, string> = {
  SUBMITTED: "Submitted",
  ACKNOWLEDGED: "Acknowledged",
  IN_PROGRESS: "In progress",
  RESOLVED: "Resolved",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

export const ESTATE_ANNOUNCEMENT_CATEGORY_LABELS: Record<EstateAnnouncementCategory, string> = {
  GENERAL: "General",
  MAINTENANCE: "Maintenance",
  UTILITY_OUTAGE: "Utility outage",
  SECURITY: "Security",
  EVENT: "Event",
  FEE: "Fee",
  OTHER: "Other",
};

export const ESTATE_ANNOUNCEMENT_STATUS_LABELS: Record<EstateAnnouncementStatus, string> = {
  DRAFT: "Draft",
  PUBLISHED: "Published",
  ARCHIVED: "Archived",
};

export const SERVICE_CHARGE_STATUS_LABELS: Record<ServiceChargeStatus, string> = {
  DRAFT: "Draft",
  ISSUED: "Issued",
  PAID: "Paid",
  VOID: "Void",
};

export const MANAGEMENT_TRANSFER_TYPE_LABELS: Record<ManagementTransferType, string> = {
  DEVELOPER_TO_ASSOCIATION: "Developer to association",
  DEVELOPER_TO_MANAGER: "Developer to manager",
  ASSOCIATION_TO_MANAGER: "Association to manager",
  MANAGER_TO_MANAGER: "Manager to manager",
  OTHER: "Other",
};

export const MANAGEMENT_TRANSFER_STATUS_LABELS: Record<ManagementTransferStatus, string> = {
  DRAFT: "Draft",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

export const MANAGEMENT_TRANSFER_ITEM_STATUS_LABELS: Record<ManagementTransferItemStatus, string> =
  {
    PENDING: "Pending",
    IN_PROGRESS: "In progress",
    COMPLETE: "Complete",
    NOT_APPLICABLE: "Not applicable",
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
  "report_template.created": "Report template created",
  "report_template.updated": "Report template updated",
  "report_template.deleted": "Report template removed",
  "report.created": "Report generated",
  "report.updated": "Report updated",
  "report.approved": "Report approved",
  "report.shared": "Report shared with client",
  "report.unshared": "Report sharing withdrawn",
  "report.deleted": "Report removed",
  "stakeholder.created": "Stakeholder added",
  "stakeholder.updated": "Stakeholder updated",
  "stakeholder.deleted": "Stakeholder removed",
  "stakeholder.access_granted": "Portal access granted",
  "stakeholder.access_revoked": "Portal access withdrawn",
  "client_issue.created": "Issue raised",
  "client_issue.updated": "Issue updated",
  "client_issue.responded": "Issue answered",
  "client_issue.deleted": "Issue removed",
  "inspection.created": "Inspection scheduled",
  "inspection.updated": "Inspection updated",
  "inspection.confirmed": "Inspection confirmed by client",
  "inspection.reinspection_requested": "Reinspection requested",
  "inspection.deleted": "Inspection removed",
  "snag.created": "Snag raised",
  "snag.updated": "Snag updated",
  "snag.resolved": "Snag resolved",
  "snag.confirmed": "Snag confirmed by client",
  "snag.reopened": "Snag reopened",
  "snag.deleted": "Snag removed",
  "handover_item.created": "Handover step added",
  "handover_item.updated": "Handover step updated",
  "handover_item.deleted": "Handover step removed",
  "handover_appointment.created": "Handover appointment booked",
  "handover_appointment.updated": "Handover appointment updated",
  "handover_appointment.confirmed": "Handover appointment confirmed",
  "handover_appointment.completed": "Handover appointment completed",
  "handover_appointment.cancelled": "Handover appointment cancelled",
  "handover_appointment.accepted": "Handover accepted by client",
  "handover_appointment.deleted": "Handover appointment removed",
  "access_device.created": "Access device recorded",
  "access_device.updated": "Access device updated",
  "access_device.issued": "Access device issued",
  "access_device.returned": "Access device returned",
  "access_device.deleted": "Access device removed",
  "defect.created": "Defect reported",
  "defect.updated": "Defect updated",
  "defect.acknowledged": "Defect acknowledged",
  "defect.assigned": "Defect assigned",
  "defect.responded": "Defect responded to",
  "defect.resolved": "Defect resolved",
  "defect.confirmed": "Defect confirmed by client",
  "defect.reopened": "Defect reopened",
  "defect.escalated": "Defect escalated",
  "defect.closed": "Defect closed",
  "defect.deleted": "Defect removed",
  "warranty.created": "Warranty period recorded",
  "warranty.updated": "Warranty period updated",
  "warranty.deleted": "Warranty period removed",
  "document.created": "Document registered",
  "document.updated": "Document updated",
  "document.version_added": "Document version uploaded",
  "document.approved": "Document approved",
  "document.rejected": "Document rejected",
  "document.shared": "Document shared with client",
  "document.unshared": "Document sharing withdrawn",
  "document.deleted": "Document removed",
  "client_lifecycle.created": "Client lifecycle opened",
  "client_lifecycle.updated": "Client lifecycle updated",
  "client_stage.changed": "Client stage changed",
  "client_action.created": "Client action raised",
  "client_action.updated": "Client action updated",
  "client_action.completed": "Client action completed",
  "client_communication.created": "Communication drafted",
  "client_communication.updated": "Communication updated",
  "client_communication.approved": "Communication approved",
  "client_communication.shared": "Communication shared with client",
  "client_communication.revoked": "Communication withdrawn",
  "client_communication.acknowledged": "Communication acknowledged",
  "client_notification.created": "Notification recorded",
  "client_notification.read": "Notification read",
  "document_request.created": "Document requested",
  "document_request.updated": "Document request updated",
  "document_request.submitted": "Document request submitted",
  "document_request.reviewed": "Document request reviewed",
  "client_decision.created": "Client decision raised",
  "client_decision.updated": "Client decision updated",
  "client_decision.responded": "Client decision answered",
  "client_decision.acknowledged": "Client decision cost & schedule acknowledged",
  "enquiry.created": "Enquiry logged",
  "enquiry.updated": "Enquiry updated",
  "enquiry.converted": "Enquiry converted",
  "site_visit.created": "Site visit recorded",
  "site_visit.updated": "Site visit updated",
  "site_visit.scheduled": "Site visit scheduled",
  "site_visit.completed": "Site visit completed",
  "site_visit.cancelled": "Site visit cancelled",
  "reservation.created": "Reservation created",
  "reservation.updated": "Reservation updated",
  "reservation.activated": "Reservation activated",
  "reservation.cancelled": "Reservation cancelled",
  "reservation.converted": "Reservation converted",
  "reservation.override_applied": "Reservation override applied",
  "allocation.created": "Allocation created",
  "allocation.updated": "Allocation updated",
  "allocation.issued": "Allocation issued",
  "allocation.accepted": "Allocation accepted",
  "allocation.cancelled": "Allocation cancelled",
  "transaction_document.created": "Transaction document added",
  "transaction_document.updated": "Transaction document updated",
  "transaction_document.status_changed": "Transaction document status changed",
  "transaction_document.acknowledged": "Transaction document acknowledged",
  "transaction_document.deleted": "Transaction document removed",
  "estate_asset.created": "Estate asset added",
  "estate_asset.updated": "Estate asset updated",
  "estate_asset.deleted": "Estate asset removed",
  "service_request.created": "Service request raised",
  "service_request.updated": "Service request updated",
  "service_request.assigned": "Service request assigned",
  "service_request.acknowledged": "Service request acknowledged",
  "service_request.resolved": "Service request resolved",
  "service_request.closed": "Service request closed",
  "service_request.cancelled": "Service request cancelled",
  "service_request.deleted": "Service request removed",
  "estate_announcement.created": "Announcement drafted",
  "estate_announcement.updated": "Announcement updated",
  "estate_announcement.published": "Announcement published",
  "estate_announcement.archived": "Announcement archived",
  "estate_announcement.deleted": "Announcement removed",
  "service_charge.created": "Service charge recorded",
  "service_charge.updated": "Service charge updated",
  "service_charge.issued": "Service charge issued",
  "service_charge.paid": "Service charge paid",
  "service_charge.voided": "Service charge voided",
  "service_charge.deleted": "Service charge removed",
  "management_transfer.created": "Management transfer created",
  "management_transfer.updated": "Management transfer updated",
  "management_transfer.item_updated": "Management transfer step updated",
  "management_transfer.completed": "Management transfer completed",
  "management_transfer.cancelled": "Management transfer cancelled",
  "management_transfer.deleted": "Management transfer removed",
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
  report_template: "Report template",
  report: "Report",
  stakeholder: "Stakeholder",
  client_issue: "Client issue",
  inspection: "Inspection",
  snag: "Snag",
  handover_item: "Handover step",
  handover_appointment: "Handover appointment",
  access_device: "Access device",
  defect: "Defect",
  warranty: "Warranty",
  document: "Document",
  document_version: "Document version",
  approval: "Approval",
  client_lifecycle: "Client lifecycle",
  client_stage_history: "Client stage history",
  client_action: "Client action",
  client_communication: "Client communication",
  client_notification: "Client notification",
  document_request: "Document request",
  client_decision: "Client decision",
  client_enquiry: "Enquiry",
  site_visit: "Site visit",
  reservation: "Reservation",
  allocation: "Allocation",
  transaction_document: "Transaction document",
  estate_asset: "Estate asset",
  service_request: "Service request",
  estate_announcement: "Announcement",
  service_charge: "Service charge",
  management_transfer: "Management transfer",
};
