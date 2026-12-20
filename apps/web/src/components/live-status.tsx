import type { BadgeProps } from "@ems/ui";
import { Badge } from "@ems/ui";
import type {
  AccessDeviceKind,
  AllocationStatus,
  AssetStatus,
  BuildingStatus,
  ClientActionStatus,
  ClientCommunicationStatus,
  ClientDecisionStatus,
  ClientIssueStatus,
  ClientLifecycleStage,
  DeadlineState,
  DefectStatus,
  DocumentApprovalStatus,
  DocumentRequestStatus,
  DocumentStatus,
  EnquiryStatus,
  EstateAnnouncementStatus,
  EstateAssetStatus,
  HandoverAppointmentStatus,
  HandoverStatus,
  InspectionStatus,
  InvitationStatus,
  ManagementTransferItemStatus,
  ManagementTransferStatus,
  MembershipRole,
  MilestoneStatus,
  OccupancyStatus,
  PaymentState,
  PhaseStatus,
  ProjectHealth,
  ProjectStatus,
  ReportStatus,
  ReservationStatus,
  ServiceChargeStatus,
  ServiceRequestPriority,
  ServiceRequestStatus,
  SiteVisitStatus,
  SnagStatus,
  StakeholderRelationship,
  TaskPriority,
  TaskStatus,
  TransactionDocumentGroup,
  TransactionDocumentStatus,
  UnitStatus,
  WarrantyStatus,
} from "@ems/domain";
import {
  ACCESS_DEVICE_KIND_LABELS,
  ALLOCATION_STATUS_LABELS,
  ASSET_STATUS_LABELS,
  BUILDING_STATUS_LABELS,
  CLIENT_ACTION_STATUS_LABELS,
  CLIENT_COMMUNICATION_STATUS_LABELS,
  CLIENT_DECISION_STATUS_LABELS,
  CLIENT_ISSUE_STATUS_LABELS,
  CLIENT_LIFECYCLE_STAGE_LABELS,
  DEADLINE_STATE_LABELS,
  DEFECT_STATUS_LABELS,
  DOCUMENT_APPROVAL_STATUS_LABELS,
  DOCUMENT_REQUEST_STATUS_LABELS,
  DOCUMENT_STATUS_LABELS,
  ENQUIRY_STATUS_LABELS,
  ESTATE_ANNOUNCEMENT_STATUS_LABELS,
  ESTATE_ASSET_STATUS_LABELS,
  HANDOVER_APPOINTMENT_STATUS_LABELS,
  HANDOVER_STATUS_LABELS,
  INSPECTION_STATUS_LABELS,
  INVITATION_STATUS_LABELS,
  MANAGEMENT_TRANSFER_ITEM_STATUS_LABELS,
  MANAGEMENT_TRANSFER_STATUS_LABELS,
  MEMBERSHIP_ROLE_LABELS,
  MILESTONE_STATUS_LABELS,
  OCCUPANCY_STATUS_LABELS,
  PAYMENT_STATE_LABELS,
  PHASE_STATUS_LABELS,
  PROJECT_HEALTH_LABELS,
  PROJECT_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  RESERVATION_STATUS_LABELS,
  SERVICE_CHARGE_STATUS_LABELS,
  SERVICE_REQUEST_PRIORITY_LABELS,
  SERVICE_REQUEST_STATUS_LABELS,
  SITE_VISIT_STATUS_LABELS,
  SNAG_STATUS_LABELS,
  STAKEHOLDER_RELATIONSHIP_LABELS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  TRANSACTION_DOCUMENT_GROUP_LABELS,
  TRANSACTION_DOCUMENT_STATUS_LABELS,
  UNIT_STATUS_LABELS,
  WARRANTY_STATUS_LABELS,
} from "@/lib/labels";

/**
 * Status badges for live records.
 *
 * The presentation build has its own pill components driven by demo data; these
 * read the API's enum vocabularies instead, so the same record always renders
 * with the same tone on every screen.
 */

type Tone = NonNullable<BadgeProps["tone"]>;

const PROJECT_STATUS_TONES: Record<ProjectStatus, Tone> = {
  PLANNING: "info",
  ACTIVE: "success",
  ON_HOLD: "warning",
  COMPLETED: "neutral",
  CANCELLED: "neutral",
};

const PROJECT_HEALTH_TONES: Record<ProjectHealth, Tone> = {
  ON_TRACK: "success",
  AT_RISK: "warning",
  DELAYED: "danger",
  CRITICAL: "danger",
};

const INVITATION_STATUS_TONES: Record<InvitationStatus, Tone> = {
  PENDING: "info",
  ACCEPTED: "success",
  REVOKED: "neutral",
  EXPIRED: "warning",
};

const MEMBERSHIP_ROLE_TONES: Record<MembershipRole, Tone> = {
  OWNER: "info",
  ADMIN: "info",
  MANAGER: "neutral",
  MEMBER: "neutral",
  VIEWER: "neutral",
  CLIENT: "warning",
  CONTRACTOR: "warning",
};

const PHASE_STATUS_TONES: Record<PhaseStatus, Tone> = {
  PLANNED: "neutral",
  IN_PROGRESS: "info",
  ON_HOLD: "warning",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const BUILDING_STATUS_TONES: Record<BuildingStatus, Tone> = {
  PLANNED: "neutral",
  UNDER_CONSTRUCTION: "info",
  COMPLETED: "success",
  ON_HOLD: "warning",
};

const UNIT_STATUS_TONES: Record<UnitStatus, Tone> = {
  AVAILABLE: "success",
  RESERVED: "info",
  SOLD: "neutral",
  HANDED_OVER: "neutral",
  NOT_FOR_SALE: "warning",
};

const ASSET_STATUS_TONES: Record<AssetStatus, Tone> = {
  PLANNED: "neutral",
  PROCURED: "info",
  INSTALLED: "info",
  OPERATIONAL: "success",
  MAINTENANCE: "warning",
  DECOMMISSIONED: "neutral",
};

const MILESTONE_STATUS_TONES: Record<MilestoneStatus, Tone> = {
  NOT_STARTED: "neutral",
  IN_PROGRESS: "info",
  AT_RISK: "warning",
  DELAYED: "danger",
  COMPLETE: "success",
};

const TASK_STATUS_TONES: Record<TaskStatus, Tone> = {
  TODO: "neutral",
  IN_PROGRESS: "info",
  BLOCKED: "danger",
  DONE: "success",
};

const TASK_PRIORITY_TONES: Record<TaskPriority, Tone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  CRITICAL: "danger",
};

const DEADLINE_STATE_TONES: Record<DeadlineState, Tone> = {
  DONE: "success",
  OVERDUE: "danger",
  BLOCKED: "warning",
  DUE_SOON: "warning",
  ON_TRACK: "info",
  UNSCHEDULED: "neutral",
};

const REPORT_STATUS_TONES: Record<ReportStatus, Tone> = {
  DRAFT: "neutral",
  APPROVED: "info",
  SHARED: "success",
};

const STAKEHOLDER_RELATIONSHIP_TONES: Record<StakeholderRelationship, Tone> = {
  HOMEOWNER: "info",
  OFF_PLAN_BUYER: "info",
  INVESTOR: "info",
  CORPORATE_BUYER: "info",
  LANDOWNER: "neutral",
  DEVELOPMENT_PARTNER: "neutral",
  GOVERNMENT_PARTNER: "neutral",
  CONTRACTOR: "warning",
  CONSULTANT: "warning",
  AGENT: "warning",
  OTHER: "neutral",
};

const CLIENT_ISSUE_STATUS_TONES: Record<ClientIssueStatus, Tone> = {
  OPEN: "danger",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  CLOSED: "neutral",
};

const INSPECTION_STATUS_TONES: Record<InspectionStatus, Tone> = {
  SCHEDULED: "info",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  COMPLETED_WITH_SNAGS: "warning",
  CANCELLED: "neutral",
};

const HANDOVER_STATUS_TONES: Record<HandoverStatus, Tone> = {
  PENDING: "neutral",
  IN_PROGRESS: "info",
  COMPLETE: "success",
  NOT_APPLICABLE: "neutral",
};

const SNAG_STATUS_TONES: Record<SnagStatus, Tone> = {
  OPEN: "warning",
  RESOLVED: "info",
  CONFIRMED: "success",
  REOPENED: "danger",
};

const HANDOVER_APPOINTMENT_STATUS_TONES: Record<HandoverAppointmentStatus, Tone> = {
  SCHEDULED: "info",
  CONFIRMED: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const ACCESS_DEVICE_KIND_TONES: Record<AccessDeviceKind, Tone> = {
  KEY: "info",
  FOB: "info",
  CARD: "info",
  CODE: "neutral",
  REMOTE: "neutral",
  OTHER: "neutral",
};

const DEFECT_STATUS_TONES: Record<DefectStatus, Tone> = {
  REPORTED: "warning",
  ACKNOWLEDGED: "info",
  IN_PROGRESS: "info",
  RESOLVED: "info",
  CONFIRMED: "success",
  REOPENED: "danger",
  ESCALATED: "danger",
  CLOSED: "neutral",
};

const WARRANTY_STATUS_TONES: Record<WarrantyStatus, Tone> = {
  SCHEDULED: "info",
  ACTIVE: "success",
  EXPIRED: "neutral",
};

const PAYMENT_STATE_TONES: Record<PaymentState, Tone> = {
  PAID: "success",
  PART_PAID: "info",
  OUTSTANDING: "warning",
};

const DOCUMENT_STATUS_TONES: Record<DocumentStatus, Tone> = {
  DRAFT: "neutral",
  ACTIVE: "info",
  SUPERSEDED: "warning",
  ARCHIVED: "neutral",
};

const DOCUMENT_APPROVAL_STATUS_TONES: Record<DocumentApprovalStatus, Tone> = {
  NOT_REQUIRED: "neutral",
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

const CLIENT_LIFECYCLE_STAGE_TONES: Record<ClientLifecycleStage, Tone> = {
  LEAD: "neutral",
  QUALIFIED: "info",
  SITE_VISIT_PLANNED: "info",
  SITE_VISITED: "info",
  PROPOSAL_SENT: "info",
  RESERVED: "warning",
  ALLOCATED: "warning",
  CONTRACT_PENDING: "warning",
  CONTRACTED: "info",
  IN_PROGRESS: "info",
  READY_FOR_INSPECTION: "info",
  INSPECTION_IN_PROGRESS: "info",
  READY_FOR_HANDOVER: "warning",
  HANDED_OVER: "success",
  DEFECTS_PERIOD: "info",
  ACTIVE_OWNER: "success",
  RESIDENT: "success",
  CLOSED: "neutral",
  CANCELLED: "neutral",
};

const CLIENT_ACTION_STATUS_TONES: Record<ClientActionStatus, Tone> = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  COMPLETE: "success",
  CANCELLED: "neutral",
};

const CLIENT_COMMUNICATION_STATUS_TONES: Record<ClientCommunicationStatus, Tone> = {
  DRAFT: "neutral",
  IN_REVIEW: "warning",
  APPROVED: "info",
  SHARED: "success",
  REVOKED: "neutral",
};

const DOCUMENT_REQUEST_STATUS_TONES: Record<DocumentRequestStatus, Tone> = {
  REQUESTED: "warning",
  SUBMITTED: "info",
  UNDER_REVIEW: "info",
  ACCEPTED: "success",
  REJECTED: "danger",
  CANCELLED: "neutral",
};

const CLIENT_DECISION_STATUS_TONES: Record<ClientDecisionStatus, Tone> = {
  DRAFT: "neutral",
  AWAITING_RESPONSE: "warning",
  APPROVED: "success",
  REJECTED: "danger",
  EXPIRED: "neutral",
  WITHDRAWN: "neutral",
};

const ENQUIRY_STATUS_TONES: Record<EnquiryStatus, Tone> = {
  NEW: "info",
  QUALIFYING: "warning",
  QUALIFIED: "success",
  CONVERTED: "success",
  LOST: "neutral",
  ARCHIVED: "neutral",
};

const SITE_VISIT_STATUS_TONES: Record<SiteVisitStatus, Tone> = {
  REQUESTED: "warning",
  SCHEDULED: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
  NO_SHOW: "danger",
};

const RESERVATION_STATUS_TONES: Record<ReservationStatus, Tone> = {
  DRAFT: "neutral",
  ACTIVE: "warning",
  EXPIRED: "danger",
  CANCELLED: "neutral",
  CONVERTED: "success",
};

const ALLOCATION_STATUS_TONES: Record<AllocationStatus, Tone> = {
  DRAFT: "neutral",
  ISSUED: "info",
  ACCEPTED: "success",
  CANCELLED: "neutral",
};

const TRANSACTION_DOCUMENT_STATUS_TONES: Record<TransactionDocumentStatus, Tone> = {
  OUTSTANDING: "warning",
  REQUESTED: "info",
  RECEIVED: "info",
  UNDER_REVIEW: "info",
  APPROVED: "success",
  REJECTED: "danger",
  WAIVED: "neutral",
};

const ESTATE_ASSET_STATUS_TONES: Record<EstateAssetStatus, Tone> = {
  PLANNED: "neutral",
  ACTIVE: "success",
  MAINTENANCE: "warning",
  RETIRED: "neutral",
};

const OCCUPANCY_STATUS_TONES: Record<OccupancyStatus, Tone> = {
  OWNER_OCCUPIER: "success",
  TENANT: "info",
  VACANT: "neutral",
  ABSENTEE_OWNER: "warning",
  OTHER: "neutral",
};

const SERVICE_REQUEST_STATUS_TONES: Record<ServiceRequestStatus, Tone> = {
  SUBMITTED: "warning",
  ACKNOWLEDGED: "info",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  CLOSED: "neutral",
  CANCELLED: "neutral",
};

const SERVICE_REQUEST_PRIORITY_TONES: Record<ServiceRequestPriority, Tone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "warning",
  URGENT: "danger",
};

const ESTATE_ANNOUNCEMENT_STATUS_TONES: Record<EstateAnnouncementStatus, Tone> = {
  DRAFT: "neutral",
  PUBLISHED: "success",
  ARCHIVED: "neutral",
};

const SERVICE_CHARGE_STATUS_TONES: Record<ServiceChargeStatus, Tone> = {
  DRAFT: "neutral",
  ISSUED: "warning",
  PAID: "success",
  VOID: "neutral",
};

const MANAGEMENT_TRANSFER_STATUS_TONES: Record<ManagementTransferStatus, Tone> = {
  DRAFT: "neutral",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "neutral",
};

const MANAGEMENT_TRANSFER_ITEM_STATUS_TONES: Record<ManagementTransferItemStatus, Tone> = {
  PENDING: "warning",
  IN_PROGRESS: "info",
  COMPLETE: "success",
  NOT_APPLICABLE: "neutral",
};

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={PROJECT_STATUS_TONES[status]}>{PROJECT_STATUS_LABELS[status]}</Badge>;
}

export function ProjectHealthBadge({ health }: { health: ProjectHealth }) {
  return <Badge tone={PROJECT_HEALTH_TONES[health]}>{PROJECT_HEALTH_LABELS[health]}</Badge>;
}

export function InvitationStatusBadge({ status }: { status: InvitationStatus }) {
  return <Badge tone={INVITATION_STATUS_TONES[status]}>{INVITATION_STATUS_LABELS[status]}</Badge>;
}

export function MembershipRoleBadge({ role }: { role: MembershipRole }) {
  return <Badge tone={MEMBERSHIP_ROLE_TONES[role]}>{MEMBERSHIP_ROLE_LABELS[role]}</Badge>;
}

export function PhaseStatusBadge({ status }: { status: PhaseStatus }) {
  return <Badge tone={PHASE_STATUS_TONES[status]}>{PHASE_STATUS_LABELS[status]}</Badge>;
}

export function BuildingStatusBadge({ status }: { status: BuildingStatus }) {
  return <Badge tone={BUILDING_STATUS_TONES[status]}>{BUILDING_STATUS_LABELS[status]}</Badge>;
}

export function UnitStatusBadge({ status }: { status: UnitStatus }) {
  return <Badge tone={UNIT_STATUS_TONES[status]}>{UNIT_STATUS_LABELS[status]}</Badge>;
}

export function AssetStatusBadge({ status }: { status: AssetStatus }) {
  return <Badge tone={ASSET_STATUS_TONES[status]}>{ASSET_STATUS_LABELS[status]}</Badge>;
}

export function MilestoneStatusBadge({ status }: { status: MilestoneStatus }) {
  return <Badge tone={MILESTONE_STATUS_TONES[status]}>{MILESTONE_STATUS_LABELS[status]}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={TASK_STATUS_TONES[status]}>{TASK_STATUS_LABELS[status]}</Badge>;
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={TASK_PRIORITY_TONES[priority]}>{TASK_PRIORITY_LABELS[priority]}</Badge>;
}

export function DeadlineBadge({ state }: { state: DeadlineState }) {
  return <Badge tone={DEADLINE_STATE_TONES[state]}>{DEADLINE_STATE_LABELS[state]}</Badge>;
}

export function ReportStatusBadge({ status }: { status: ReportStatus }) {
  return <Badge tone={REPORT_STATUS_TONES[status]}>{REPORT_STATUS_LABELS[status]}</Badge>;
}

export function StakeholderRelationshipBadge({
  relationship,
}: {
  relationship: StakeholderRelationship;
}) {
  return (
    <Badge tone={STAKEHOLDER_RELATIONSHIP_TONES[relationship]}>
      {STAKEHOLDER_RELATIONSHIP_LABELS[relationship]}
    </Badge>
  );
}

export function PortalAccessBadge({ hasAccess }: { hasAccess: boolean }) {
  return <Badge tone={hasAccess ? "success" : "neutral"}>{hasAccess ? "Active" : "None"}</Badge>;
}

export function IssueStatusBadge({ status }: { status: ClientIssueStatus }) {
  return (
    <Badge tone={CLIENT_ISSUE_STATUS_TONES[status]}>{CLIENT_ISSUE_STATUS_LABELS[status]}</Badge>
  );
}

export function InspectionStatusBadge({ status }: { status: InspectionStatus }) {
  return <Badge tone={INSPECTION_STATUS_TONES[status]}>{INSPECTION_STATUS_LABELS[status]}</Badge>;
}

export function HandoverStatusBadge({ status }: { status: HandoverStatus }) {
  return <Badge tone={HANDOVER_STATUS_TONES[status]}>{HANDOVER_STATUS_LABELS[status]}</Badge>;
}

export function SnagStatusBadge({ status }: { status: SnagStatus }) {
  return <Badge tone={SNAG_STATUS_TONES[status]}>{SNAG_STATUS_LABELS[status]}</Badge>;
}

export function HandoverAppointmentStatusBadge({ status }: { status: HandoverAppointmentStatus }) {
  return (
    <Badge tone={HANDOVER_APPOINTMENT_STATUS_TONES[status]}>
      {HANDOVER_APPOINTMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function AccessDeviceKindBadge({ kind }: { kind: AccessDeviceKind }) {
  return <Badge tone={ACCESS_DEVICE_KIND_TONES[kind]}>{ACCESS_DEVICE_KIND_LABELS[kind]}</Badge>;
}

export function DefectStatusBadge({ status }: { status: DefectStatus }) {
  return <Badge tone={DEFECT_STATUS_TONES[status]}>{DEFECT_STATUS_LABELS[status]}</Badge>;
}

export function WarrantyStatusBadge({ status }: { status: WarrantyStatus }) {
  return <Badge tone={WARRANTY_STATUS_TONES[status]}>{WARRANTY_STATUS_LABELS[status]}</Badge>;
}

export function PaymentStateBadge({ state }: { state: PaymentState }) {
  return <Badge tone={PAYMENT_STATE_TONES[state]}>{PAYMENT_STATE_LABELS[state]}</Badge>;
}

export function DocumentStatusBadge({ status }: { status: DocumentStatus }) {
  return <Badge tone={DOCUMENT_STATUS_TONES[status]}>{DOCUMENT_STATUS_LABELS[status]}</Badge>;
}

export function DocumentApprovalStatusBadge({ status }: { status: DocumentApprovalStatus }) {
  return (
    <Badge tone={DOCUMENT_APPROVAL_STATUS_TONES[status]}>
      {DOCUMENT_APPROVAL_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ClientStageBadge({ stage }: { stage: ClientLifecycleStage }) {
  return (
    <Badge tone={CLIENT_LIFECYCLE_STAGE_TONES[stage]}>{CLIENT_LIFECYCLE_STAGE_LABELS[stage]}</Badge>
  );
}

export function ClientActionStatusBadge({ status }: { status: ClientActionStatus }) {
  return (
    <Badge tone={CLIENT_ACTION_STATUS_TONES[status]}>{CLIENT_ACTION_STATUS_LABELS[status]}</Badge>
  );
}

export function ClientCommunicationStatusBadge({ status }: { status: ClientCommunicationStatus }) {
  return (
    <Badge tone={CLIENT_COMMUNICATION_STATUS_TONES[status]}>
      {CLIENT_COMMUNICATION_STATUS_LABELS[status]}
    </Badge>
  );
}

export function DocumentRequestStatusBadge({ status }: { status: DocumentRequestStatus }) {
  return (
    <Badge tone={DOCUMENT_REQUEST_STATUS_TONES[status]}>
      {DOCUMENT_REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ClientDecisionStatusBadge({ status }: { status: ClientDecisionStatus }) {
  return (
    <Badge tone={CLIENT_DECISION_STATUS_TONES[status]}>
      {CLIENT_DECISION_STATUS_LABELS[status]}
    </Badge>
  );
}

export function EnquiryStatusBadge({ status }: { status: EnquiryStatus }) {
  return <Badge tone={ENQUIRY_STATUS_TONES[status]}>{ENQUIRY_STATUS_LABELS[status]}</Badge>;
}

export function SiteVisitStatusBadge({ status }: { status: SiteVisitStatus }) {
  return <Badge tone={SITE_VISIT_STATUS_TONES[status]}>{SITE_VISIT_STATUS_LABELS[status]}</Badge>;
}

export function ReservationStatusBadge({ status }: { status: ReservationStatus }) {
  return <Badge tone={RESERVATION_STATUS_TONES[status]}>{RESERVATION_STATUS_LABELS[status]}</Badge>;
}

export function AllocationStatusBadge({ status }: { status: AllocationStatus }) {
  return <Badge tone={ALLOCATION_STATUS_TONES[status]}>{ALLOCATION_STATUS_LABELS[status]}</Badge>;
}

export function TransactionDocumentStatusBadge({ status }: { status: TransactionDocumentStatus }) {
  return (
    <Badge tone={TRANSACTION_DOCUMENT_STATUS_TONES[status]}>
      {TRANSACTION_DOCUMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function TransactionDocumentGroupBadge({ group }: { group: TransactionDocumentGroup }) {
  return <Badge tone="neutral">{TRANSACTION_DOCUMENT_GROUP_LABELS[group]}</Badge>;
}

export function EstateAssetStatusBadge({ status }: { status: EstateAssetStatus }) {
  return (
    <Badge tone={ESTATE_ASSET_STATUS_TONES[status]}>{ESTATE_ASSET_STATUS_LABELS[status]}</Badge>
  );
}

export function OccupancyStatusBadge({ status }: { status: OccupancyStatus }) {
  return <Badge tone={OCCUPANCY_STATUS_TONES[status]}>{OCCUPANCY_STATUS_LABELS[status]}</Badge>;
}

export function ServiceRequestStatusBadge({ status }: { status: ServiceRequestStatus }) {
  return (
    <Badge tone={SERVICE_REQUEST_STATUS_TONES[status]}>
      {SERVICE_REQUEST_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ServiceRequestPriorityBadge({ priority }: { priority: ServiceRequestPriority }) {
  return (
    <Badge tone={SERVICE_REQUEST_PRIORITY_TONES[priority]}>
      {SERVICE_REQUEST_PRIORITY_LABELS[priority]}
    </Badge>
  );
}

export function EstateAnnouncementStatusBadge({ status }: { status: EstateAnnouncementStatus }) {
  return (
    <Badge tone={ESTATE_ANNOUNCEMENT_STATUS_TONES[status]}>
      {ESTATE_ANNOUNCEMENT_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ServiceChargeStatusBadge({ status }: { status: ServiceChargeStatus }) {
  return (
    <Badge tone={SERVICE_CHARGE_STATUS_TONES[status]}>{SERVICE_CHARGE_STATUS_LABELS[status]}</Badge>
  );
}

export function ManagementTransferStatusBadge({ status }: { status: ManagementTransferStatus }) {
  return (
    <Badge tone={MANAGEMENT_TRANSFER_STATUS_TONES[status]}>
      {MANAGEMENT_TRANSFER_STATUS_LABELS[status]}
    </Badge>
  );
}

export function ManagementTransferItemStatusBadge({
  status,
}: {
  status: ManagementTransferItemStatus;
}) {
  return (
    <Badge tone={MANAGEMENT_TRANSFER_ITEM_STATUS_TONES[status]}>
      {MANAGEMENT_TRANSFER_ITEM_STATUS_LABELS[status]}
    </Badge>
  );
}
