import type { BadgeProps } from "@ems/ui";
import { Badge } from "@ems/ui";
import type {
  ClientAction,
  ClientDecision,
  DefectReport,
  DocumentChecklistItem,
  EstateAnnouncementView,
  EstateAssetView,
  Inspection,
  ManagementTransferView,
  MilestoneStatus,
  PortalIssue,
  ProjectHealth,
  ProjectStatus,
  ReportStatus,
  Reservation,
  ServiceChargeView,
  ServiceRequestView,
  SharedDocument,
  Snag,
  TaskStatus,
  Unit,
} from "@/demo";

type Tone = NonNullable<BadgeProps["tone"]>;

function Pill({ tone, children }: { tone: Tone; children: string }) {
  return <Badge tone={tone}>{children}</Badge>;
}

export function ProjectStatusPill({ status }: { status: ProjectStatus }) {
  const map: Record<ProjectStatus, { tone: Tone; label: string }> = {
    planning: { tone: "info", label: "Planning" },
    active: { tone: "success", label: "Active" },
    on_hold: { tone: "warning", label: "On hold" },
    completed: { tone: "neutral", label: "Completed" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ProjectHealthPill({ health }: { health: ProjectHealth }) {
  const map: Record<ProjectHealth, { tone: Tone; label: string }> = {
    on_track: { tone: "success", label: "On track" },
    at_risk: { tone: "warning", label: "At risk" },
    delayed: { tone: "danger", label: "Delayed" },
  };
  const entry = map[health];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function MilestoneStatusPill({ status }: { status: MilestoneStatus }) {
  const map: Record<MilestoneStatus, { tone: Tone; label: string }> = {
    complete: { tone: "success", label: "Complete" },
    in_progress: { tone: "info", label: "In progress" },
    at_risk: { tone: "warning", label: "At risk" },
    delayed: { tone: "danger", label: "Delayed" },
    not_started: { tone: "neutral", label: "Not started" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function TaskStatusPill({ status }: { status: TaskStatus }) {
  const map: Record<TaskStatus, { tone: Tone; label: string }> = {
    todo: { tone: "neutral", label: "To do" },
    in_progress: { tone: "info", label: "In progress" },
    blocked: { tone: "danger", label: "Blocked" },
    done: { tone: "success", label: "Done" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ReportStatusPill({ status }: { status: ReportStatus }) {
  const map: Record<ReportStatus, { tone: Tone; label: string }> = {
    draft: { tone: "neutral", label: "Draft" },
    in_review: { tone: "warning", label: "In review" },
    approved: { tone: "info", label: "Approved" },
    shared: { tone: "success", label: "Shared" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function DocumentStatusPill({ status }: { status: SharedDocument["status"] }) {
  const map: Record<SharedDocument["status"], { tone: Tone; label: string }> = {
    approved: { tone: "success", label: "Approved" },
    pending_review: { tone: "warning", label: "Pending review" },
    superseded: { tone: "neutral", label: "Superseded" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function PaymentStatusPill({
  status,
}: {
  status: "paid" | "due" | "overdue" | "scheduled";
}) {
  const map: Record<"paid" | "due" | "overdue" | "scheduled", { tone: Tone; label: string }> = {
    paid: { tone: "success", label: "Paid" },
    due: { tone: "info", label: "Due" },
    overdue: { tone: "danger", label: "Overdue" },
    scheduled: { tone: "neutral", label: "Scheduled" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function IssueStatusPill({ status }: { status: PortalIssue["status"] }) {
  const map: Record<PortalIssue["status"], { tone: Tone; label: string }> = {
    open: { tone: "danger", label: "Open" },
    in_progress: { tone: "info", label: "In progress" },
    resolved: { tone: "success", label: "Resolved" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function InspectionStatusPill({ status }: { status: Inspection["status"] }) {
  const map: Record<Inspection["status"], { tone: Tone; label: string }> = {
    scheduled: { tone: "info", label: "Scheduled" },
    passed: { tone: "success", label: "Passed" },
    completed_with_snags: { tone: "warning", label: "Snags open" },
    failed: { tone: "danger", label: "Failed" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function HandoverStatusPill({ status }: { status: "complete" | "in_progress" | "pending" }) {
  const map: Record<"complete" | "in_progress" | "pending", { tone: Tone; label: string }> = {
    complete: { tone: "success", label: "Complete" },
    in_progress: { tone: "info", label: "In progress" },
    pending: { tone: "neutral", label: "Pending" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function UnitStatusPill({ status }: { status: Unit["status"] }) {
  const map: Record<Unit["status"], { tone: Tone; label: string }> = {
    off_plan: { tone: "info", label: "Off-plan" },
    under_construction: { tone: "warning", label: "Under construction" },
    completed: { tone: "success", label: "Completed" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function DelayPill({ days }: { days: number }) {
  if (days <= 0) return <Badge tone="success">On schedule</Badge>;
  return <Badge tone="danger">{`${days} day${days === 1 ? "" : "s"} late`}</Badge>;
}

export function ClientActionStatusPill({ status }: { status: ClientAction["status"] }) {
  const map: Record<ClientAction["status"], { tone: Tone; label: string }> = {
    outstanding: { tone: "warning", label: "Outstanding" },
    in_progress: { tone: "info", label: "In progress" },
    completed: { tone: "success", label: "Completed" },
    overdue: { tone: "danger", label: "Overdue" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ReservationStatusPill({ status }: { status: Reservation["status"] }) {
  const map: Record<Reservation["status"], { tone: Tone; label: string }> = {
    reserved: { tone: "warning", label: "Reserved" },
    converted: { tone: "success", label: "Converted" },
    expired: { tone: "danger", label: "Expired" },
    cancelled: { tone: "neutral", label: "Cancelled" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function DocumentChecklistStatusPill({
  status,
}: {
  status: DocumentChecklistItem["status"];
}) {
  const map: Record<DocumentChecklistItem["status"], { tone: Tone; label: string }> = {
    received: { tone: "info", label: "Received" },
    outstanding: { tone: "warning", label: "Outstanding" },
    approved: { tone: "success", label: "Approved" },
    superseded: { tone: "neutral", label: "Superseded" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function DecisionStatusPill({ status }: { status: ClientDecision["status"] }) {
  const map: Record<ClientDecision["status"], { tone: Tone; label: string }> = {
    presented: { tone: "warning", label: "Awaiting decision" },
    decided: { tone: "success", label: "Decided" },
    declined: { tone: "neutral", label: "Declined" },
    expired: { tone: "danger", label: "Expired" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function SnagStatusPill({ status }: { status: Snag["status"] }) {
  const map: Record<Snag["status"], { tone: Tone; label: string }> = {
    open: { tone: "danger", label: "Open" },
    in_progress: { tone: "info", label: "In progress" },
    resolved: { tone: "success", label: "Resolved" },
    confirmed: { tone: "success", label: "Confirmed" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function DefectStatusPill({ status }: { status: DefectReport["status"] }) {
  const map: Record<DefectReport["status"], { tone: Tone; label: string }> = {
    reported: { tone: "warning", label: "Reported" },
    acknowledged: { tone: "info", label: "Acknowledged" },
    in_progress: { tone: "info", label: "In progress" },
    resolved: { tone: "success", label: "Resolved" },
    confirmed: { tone: "success", label: "Confirmed" },
    closed: { tone: "neutral", label: "Closed" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ServiceRequestStatusPill({ status }: { status: ServiceRequestView["status"] }) {
  const map: Record<ServiceRequestView["status"], { tone: Tone; label: string }> = {
    submitted: { tone: "warning", label: "Submitted" },
    acknowledged: { tone: "info", label: "Acknowledged" },
    in_progress: { tone: "info", label: "In progress" },
    resolved: { tone: "success", label: "Resolved" },
    closed: { tone: "success", label: "Closed" },
    cancelled: { tone: "neutral", label: "Cancelled" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ServiceChargeStatusPill({ status }: { status: ServiceChargeView["status"] }) {
  const map: Record<ServiceChargeView["status"], { tone: Tone; label: string }> = {
    draft: { tone: "neutral", label: "Draft" },
    issued: { tone: "warning", label: "Issued" },
    paid: { tone: "success", label: "Paid" },
    void: { tone: "neutral", label: "Void" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function EstateAssetStatusPill({ status }: { status: EstateAssetView["status"] }) {
  const map: Record<EstateAssetView["status"], { tone: Tone; label: string }> = {
    planned: { tone: "info", label: "Planned" },
    active: { tone: "success", label: "Active" },
    maintenance: { tone: "warning", label: "Maintenance" },
    retired: { tone: "neutral", label: "Retired" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function ManagementTransferStatusPill({
  status,
}: {
  status: ManagementTransferView["status"];
}) {
  const map: Record<ManagementTransferView["status"], { tone: Tone; label: string }> = {
    draft: { tone: "neutral", label: "Draft" },
    in_progress: { tone: "info", label: "In progress" },
    completed: { tone: "success", label: "Completed" },
    cancelled: { tone: "neutral", label: "Cancelled" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}

export function AnnouncementStatusPill({ status }: { status: EstateAnnouncementView["status"] }) {
  const map: Record<EstateAnnouncementView["status"], { tone: Tone; label: string }> = {
    draft: { tone: "neutral", label: "Draft" },
    published: { tone: "success", label: "Published" },
    archived: { tone: "neutral", label: "Archived" },
  };
  const entry = map[status];
  return <Pill tone={entry.tone}>{entry.label}</Pill>;
}
