import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  Card,
  ProgressBar,
  SectionHeading,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { PageHeader } from "@/components/page-header";
import { getProject } from "@/demo";
import { DemoClientRelations } from "./demo-client-relations";
import {
  AccessDeviceKindBadge,
  AllocationStatusBadge,
  ClientActionStatusBadge,
  ClientCommunicationStatusBadge,
  ClientDecisionStatusBadge,
  ClientStageBadge,
  DefectStatusBadge,
  DocumentRequestStatusBadge,
  EnquiryStatusBadge,
  HandoverAppointmentStatusBadge,
  HandoverStatusBadge,
  InspectionStatusBadge,
  IssueStatusBadge,
  ReservationStatusBadge,
  SiteVisitStatusBadge,
  SnagStatusBadge,
  TransactionDocumentGroupBadge,
  TransactionDocumentStatusBadge,
  WarrantyStatusBadge,
} from "@/components/live-status";
import {
  fetchMembers,
  fetchProject,
  fetchProjectAccessDevices,
  fetchProjectAllocations,
  fetchProjectClientActions,
  fetchProjectClientCommunications,
  fetchProjectClientDecisions,
  fetchProjectClientEnquiries,
  fetchProjectClientLifecycles,
  fetchProjectDefects,
  fetchProjectDocumentRequests,
  fetchProjectDocuments,
  fetchProjectHandover,
  fetchProjectHandoverAppointments,
  fetchProjectInspections,
  fetchProjectIssues,
  fetchProjectReservations,
  fetchProjectSiteVisits,
  fetchProjectSnags,
  fetchProjectStructure,
  fetchProjectTransactionDocuments,
  fetchProjectWarranties,
  fetchStakeholders,
  isApiError,
} from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import {
  CLIENT_ACTION_TYPE_LABELS,
  CLIENT_COMMUNICATION_CATEGORY_LABELS,
  CLIENT_DECISION_TYPE_LABELS,
  CLIENT_ISSUE_CATEGORY_LABELS,
  DEFECT_CATEGORY_LABELS,
  DEFECT_SEVERITY_LABELS,
  DELAY_REASON_LABELS,
  ENQUIRY_CLIENT_TYPE_LABELS,
  ENQUIRY_PROFILE_LABELS,
  ENQUIRY_SOURCE_LABELS,
  INSPECTION_TYPE_LABELS,
  RESERVATION_STATUS_LABELS,
  SITE_VISIT_TYPE_LABELS,
  TRANSACTION_DOCUMENT_TYPE_LABELS,
  WARRANTY_KIND_LABELS,
} from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  CreateClientActionForm,
  ClientActionControls,
  CreateClientDecisionForm,
  CreateDocumentRequestForm,
  ChangeStageForm,
  CommunicationWorkflow,
  DecisionWorkflow,
  DraftCommunicationForm,
  OpenLifecycleForm,
  ReviewDocumentRequestForm,
} from "../../../_live/client-engagement-forms";
import {
  AddHandoverStepForm,
  AddTransactionDocumentForm,
  AcknowledgeDefectButton,
  AssignDefectForm,
  AssignSnagForm,
  CancelHandoverAppointmentButton,
  ClassifyDefectForm,
  CloseDefectButton,
  CompleteHandoverAppointmentButton,
  CreateAccessDeviceForm,
  CreateAllocationForm,
  CreateDefectForm,
  CreateHandoverAppointmentForm,
  CreateReservationForm,
  CreateSnagForm,
  CreateWarrantyForm,
  DeleteAccessDeviceButton,
  DeleteAllocationButton,
  DeleteDefectButton,
  DeleteEnquiryButton,
  DeleteHandoverAppointmentButton,
  DeleteHandoverStepButton,
  DeleteInspectionButton,
  DeleteIssueButton,
  DeleteReservationButton,
  DeleteSiteVisitButton,
  DeleteSnagButton,
  DeleteTransactionDocumentButton,
  DeleteWarrantyButton,
  EscalateDefectForm,
  IssueAccessDeviceButton,
  RaiseIssueForm,
  RecordEnquiryForm,
  RecordSiteVisitForm,
  ResolveDefectForm,
  ResolveSnagForm,
  RespondDefectForm,
  RespondToIssueForm,
  ReturnAccessDeviceButton,
  ScheduleInspectionForm,
  UpdateAccessDeviceForm,
  UpdateAllocationStatusForm,
  UpdateDefectForm,
  UpdateEnquiryStatusForm,
  UpdateHandoverAppointmentForm,
  UpdateHandoverStepForm,
  UpdateInspectionForm,
  UpdateReservationStatusForm,
  UpdateSiteVisitForm,
  UpdateSnagForm,
  UpdateTransactionDocumentStatusForm,
  UpdateWarrantyForm,
} from "../../../_live/client-relations-forms";
import type {
  EvidenceOption,
  InspectionOption,
  UnitOption,
  WarrantyOption,
} from "../../../_live/client-relations-forms";

export const metadata = {
  title: "Client relations — Estate Developer–Client Platform",
};

/**
 * A project's client-relations screen.
 *
 * This is the staff side of the portal: the questions a client has raised, the
 * inspections carried out on their unit, and their handover checklist. A
 * client reads the same records through the portal, scoped to their own
 * relationship. The presentation build renders the internal view of the
 * fictional client journey; the live build reads the organisation's records.
 */
export default async function ClientRelationsPage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    const { projectId } = await params;
    if (!getProject(projectId)) {
      redirect("/dashboard");
    }
    return <DemoClientRelations projectId={projectId} />;
  }

  return <LiveClientRelations params={params} />;
}

async function LiveClientRelations({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "client:read")) {
    return <AccessNotice scope="client relations" />;
  }

  const canManage = hasPermission(session, "client:manage");

  const { project } = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });

  const [
    { stakeholders },
    { issues },
    { inspections },
    handover,
    { lifecycles },
    { actions },
    { communications },
    { requests: documentRequests },
    { decisions },
    { enquiries },
    { siteVisits },
    { reservations },
    { allocations },
    { documents: transactionDocuments },
    snagResponse,
    { appointments: handoverAppointments },
    { accessDevices },
    { warranties },
    defectResponse,
  ] = await Promise.all([
    fetchStakeholders(session, projectId),
    fetchProjectIssues(session, projectId),
    fetchProjectInspections(session, projectId),
    fetchProjectHandover(session, projectId),
    fetchProjectClientLifecycles(session, projectId),
    fetchProjectClientActions(session, projectId),
    fetchProjectClientCommunications(session, projectId),
    fetchProjectDocumentRequests(session, projectId),
    fetchProjectClientDecisions(session, projectId),
    fetchProjectClientEnquiries(session, projectId),
    fetchProjectSiteVisits(session, projectId),
    fetchProjectReservations(session, projectId),
    fetchProjectAllocations(session, projectId),
    fetchProjectTransactionDocuments(session, projectId),
    fetchProjectSnags(session, projectId),
    fetchProjectHandoverAppointments(session, projectId),
    fetchProjectAccessDevices(session, projectId),
    fetchProjectWarranties(session, projectId),
    fetchProjectDefects(session, projectId),
  ]);

  const snags = snagResponse.snags;
  const snagSummary = snagResponse.summary;
  const defects = defectResponse.defects;
  const defectSummary = defectResponse.summary;

  const warrantyOptions: WarrantyOption[] = warranties.map((warranty) => ({
    id: warranty.id,
    label: warranty.label,
  }));

  const structure = canManage ? await fetchProjectStructure(session, projectId) : null;
  const units: UnitOption[] = (structure?.structure.units ?? []).map((unit) => ({
    id: unit.id,
    name: unit.name,
  }));

  // The people a snag can be assigned to, and the documents that can stand as
  // evidence for a fix. Both are read only when the viewer holds the permission.
  const assignees: UnitOption[] = hasPermission(session, "member:read")
    ? (await fetchMembers(session)).members.map((member) => ({
        id: member.userId,
        name: member.user.name ?? member.user.email,
      }))
    : [];

  const evidence: EvidenceOption[] = hasPermission(session, "document:read")
    ? (await fetchProjectDocuments(session, projectId)).documents.map((document) => ({
        id: document.id,
        title: document.title,
      }))
    : [];

  const inspectionOptions: InspectionOption[] = inspections.map((inspection) => ({
    id: inspection.id,
    label: `${INSPECTION_TYPE_LABELS[inspection.inspectionType]}${inspection.unit ? ` · ${inspection.unit.name}` : ""}`,
  }));

  const clientName = (stakeholderId: string | null): string => {
    if (!stakeholderId) {
      return "Unassigned";
    }
    return stakeholders.find((entry) => entry.id === stakeholderId)?.name ?? "Unknown client";
  };

  const openIssues = issues.filter(
    (issue) => issue.status === "OPEN" || issue.status === "IN_PROGRESS",
  );
  const scheduledInspections = inspections.filter(
    (inspection) => inspection.status === "SCHEDULED" || inspection.status === "IN_PROGRESS",
  );
  const openEnquiries = enquiries.filter(
    (enquiry) => enquiry.status === "NEW" || enquiry.status === "QUALIFYING",
  );
  const activeReservations = reservations.filter((reservation) => reservation.status === "ACTIVE");
  const checklistApproved = transactionDocuments.filter(
    (transactionDocument) => transactionDocument.status === "APPROVED",
  ).length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${project.id}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to {project.name}
        </Link>
      </div>

      <PageHeader
        eyebrow="Client relations"
        title={project.name}
        description="The questions clients have raised, the inspections on their units, and their handover checklists. Everything here is scoped to this project and this organisation."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open issues"
          value={formatNumber(openIssues.length)}
          hint={`${formatNumber(issues.length)} raised in total`}
        />
        <StatCard
          label="Inspections open"
          value={formatNumber(scheduledInspections.length)}
          hint={`${formatNumber(inspections.length)} recorded`}
        />
        <StatCard
          label="Handover"
          value={`${handover.summary.percentComplete}%`}
          hint={`${handover.summary.complete} of ${handover.summary.total} steps complete`}
        />
        <StatCard
          label="Clients"
          value={formatNumber(stakeholders.length)}
          hint="On this project"
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Prospects"
          value={formatNumber(openEnquiries.length)}
          hint={`${formatNumber(enquiries.length)} enquiries in total`}
        />
        <StatCard
          label="Active reservations"
          value={formatNumber(activeReservations.length)}
          hint={`${formatNumber(reservations.length)} holds recorded`}
        />
        <StatCard
          label="Allocations"
          value={formatNumber(allocations.length)}
          hint={`${formatNumber(checklistApproved)} of ${formatNumber(transactionDocuments.length)} checklist items approved`}
        />
      </section>

      {canManage ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Log an issue"
            title="Record a question or issue for a client"
            description="Use this when a client raises something off the portal, so their record stays complete."
          />
          {stakeholders.length === 0 ? (
            <Card className="text-sm text-slate-600">
              Add a client to this project on the{" "}
              <Link href="/clients" className="font-medium text-brand-700 hover:underline">
                client register
              </Link>{" "}
              first.
            </Card>
          ) : (
            <Card>
              <RaiseIssueForm projectId={project.id} stakeholders={stakeholders} />
            </Card>
          )}
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Issues"
          title="Questions and issues"
          description="A client sees only their own issues through the portal. Answers recorded here appear against the client's issue."
        />

        <Card className="p-0">
          {issues.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No issues have been raised yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Issue</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Raised</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {issues.map((issue) => (
                  <Fragment key={issue.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{issue.title}</p>
                        {issue.body ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">{issue.body}</p>
                        ) : null}
                        {issue.response ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-600">
                            Response: {issue.response}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(issue.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {CLIENT_ISSUE_CATEGORY_LABELS[issue.category]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <IssueStatusBadge status={issue.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatDate(issue.createdAt.slice(0, 10))}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteIssueButton
                            projectId={project.id}
                            issueId={issue.id}
                            title={issue.title}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Respond to {issue.title}
                            </summary>
                            <div className="mt-3">
                              <RespondToIssueForm projectId={project.id} issue={issue} />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Inspections"
          title="Inspections"
          description="An inspection is tied to a unit and optionally to the client it concerns. A clean completion cannot leave open snags behind."
        />

        {canManage ? (
          <Card>
            <ScheduleInspectionForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {inspections.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No inspections have been recorded yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Inspection</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Snags</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {inspections.map((inspection) => (
                  <Fragment key={inspection.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                        </p>
                        {inspection.inspectorName ? (
                          <p className="text-xs text-slate-500">{inspection.inspectorName}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {inspection.unit ? inspection.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(inspection.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {inspection.scheduledFor
                          ? formatDate(inspection.scheduledFor.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {formatNumber(inspection.openSnags)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <InspectionStatusBadge status={inspection.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteInspectionButton
                            projectId={project.id}
                            inspectionId={inspection.id}
                            label={INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Update this inspection
                            </summary>
                            <div className="mt-3">
                              <UpdateInspectionForm
                                projectId={project.id}
                                inspection={inspection}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Handover"
          title="Handover checklist"
          description="The steps a client works through before they take possession. Not-applicable steps are excluded from the progress shown to the client."
        />

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {handover.summary.complete} of {handover.summary.total} steps complete
            </span>
            <span className="text-xs text-slate-400">
              {handover.summary.outstanding} outstanding
            </span>
          </div>
          {handover.summary.total > 0 ? (
            <ProgressBar
              value={handover.summary.percentComplete}
              tone="success"
              label="Handover progress"
            />
          ) : null}
        </Card>

        {canManage ? (
          <Card>
            <AddHandoverStepForm projectId={project.id} stakeholders={stakeholders} />
          </Card>
        ) : null}

        <Card className="flex flex-col gap-3">
          {handover.items.length === 0 ? (
            <p className="text-sm text-slate-500">
              The checklist has no steps yet.
              {canManage ? " Add the first one above." : ""}
            </p>
          ) : (
            handover.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-slate-800">
                      {item.sequence}. {item.label}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.owner ? `Owner: ${item.owner}` : "No owner recorded"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <HandoverStatusBadge status={item.status} />
                    {canManage ? (
                      <DeleteHandoverStepButton
                        projectId={project.id}
                        handoverItemId={item.id}
                        label={item.label}
                      />
                    ) : null}
                  </div>
                </div>

                {canManage ? <UpdateHandoverStepForm projectId={project.id} item={item} /> : null}
              </div>
            ))
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Snagging"
          title="Snags"
          description="Defects raised at an inspection or by a client, and the two-sided record of fixing them. A client confirms a fix or reopens the snag."
        />

        {canManage ? (
          <Card>
            <CreateSnagForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
              inspections={inspectionOptions}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {snags.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No snags have been recorded yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Snag</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Assigned</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {snags.map((snag) => (
                  <Fragment key={snag.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {snag.sequence}. {snag.title}
                        </p>
                        {snag.location ? (
                          <p className="text-xs text-slate-500">{snag.location}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {snag.unit ? snag.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(snag.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <SnagStatusBadge status={snag.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {snag.assignedTo
                          ? (snag.assignedTo.name ?? snag.assignedTo.email)
                          : "Unassigned"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteSnagButton
                            projectId={project.id}
                            snagId={snag.id}
                            label={`snag ${snag.sequence}`}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <div className="flex flex-col gap-4">
                            <UpdateSnagForm projectId={project.id} snag={snag} />
                            <AssignSnagForm
                              projectId={project.id}
                              snag={snag}
                              assignees={assignees}
                            />
                            {snag.status === "OPEN" || snag.status === "REOPENED" ? (
                              <ResolveSnagForm
                                projectId={project.id}
                                snag={snag}
                                evidence={evidence}
                              />
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span>{formatNumber(snagSummary.open)} open</span>
          <span>·</span>
          <span>{formatNumber(snagSummary.resolved)} awaiting client confirmation</span>
          <span>·</span>
          <span>{formatNumber(snagSummary.confirmed)} confirmed</span>
          <span>·</span>
          <span>{formatNumber(snagSummary.outstanding)} outstanding</span>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Handover"
          title="Handover appointments"
          description="The dated sessions at which a unit is handed over. A client confirms the appointment, then accepts the handover or records an exception against it."
        />

        {canManage ? (
          <Card>
            <CreateHandoverAppointmentForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {handoverAppointments.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No handover appointments have been arranged.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Scheduled</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {handoverAppointments.map((appointment) => (
                  <Fragment key={appointment.id}>
                    <TableRow>
                      <TableCell className="text-sm font-medium text-slate-800">
                        {appointment.unit ? appointment.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(appointment.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {appointment.scheduledFor
                          ? formatDate(appointment.scheduledFor.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {appointment.location ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <HandoverAppointmentStatusBadge status={appointment.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="align-top">
                          <div className="flex flex-wrap items-start justify-end gap-2">
                            {appointment.status === "CONFIRMED" ? (
                              <CompleteHandoverAppointmentButton
                                projectId={project.id}
                                appointmentId={appointment.id}
                              />
                            ) : null}
                            {appointment.status === "SCHEDULED" ||
                            appointment.status === "CONFIRMED" ? (
                              <CancelHandoverAppointmentButton
                                projectId={project.id}
                                appointmentId={appointment.id}
                              />
                            ) : null}
                            <DeleteHandoverAppointmentButton
                              projectId={project.id}
                              appointmentId={appointment.id}
                              label="appointment"
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {appointment.exceptionNote ? (
                      <TableRow className="bg-amber-50/70">
                        <TableCell colSpan={canManage ? 6 : 5}>
                          <p className="text-xs text-amber-900">
                            <span className="font-medium">Accepted with exception: </span>
                            {appointment.exceptionNote}
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : null}

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <UpdateHandoverAppointmentForm
                            projectId={project.id}
                            appointment={appointment}
                          />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Access"
          title="Keys and access devices"
          description="The keys, fobs, cards, or codes issued to a client, and the record of each one being issued and returned."
        />

        {canManage ? (
          <Card>
            <CreateAccessDeviceForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {accessDevices.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No keys or access devices have been recorded.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Device</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Reference</TableHeaderCell>
                  <TableHeaderCell>Issued</TableHeaderCell>
                  <TableHeaderCell>Returned</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {accessDevices.map((device) => (
                  <Fragment key={device.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{device.label}</p>
                        <div className="mt-1">
                          <AccessDeviceKindBadge kind={device.kind} />
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {device.unit ? device.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(device.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {device.reference ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {device.issuedAt ? formatDate(device.issuedAt.slice(0, 10)) : "Not issued"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {device.returnedAt ? formatDate(device.returnedAt.slice(0, 10)) : "Held"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="align-top">
                          <div className="flex flex-wrap items-start justify-end gap-2">
                            {!device.issuedAt ? (
                              <IssueAccessDeviceButton
                                projectId={project.id}
                                accessDeviceId={device.id}
                              />
                            ) : null}
                            {device.issuedAt && !device.returnedAt ? (
                              <ReturnAccessDeviceButton
                                projectId={project.id}
                                accessDeviceId={device.id}
                              />
                            ) : null}
                            <DeleteAccessDeviceButton
                              projectId={project.id}
                              accessDeviceId={device.id}
                              label={device.label}
                            />
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <UpdateAccessDeviceForm projectId={project.id} device={device} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="After-sales"
          title="Warranty cover and defect cases"
          description="The warranty cover recorded against a unit or client, and the after-sales defect cases raised against it. A client reports a defect through the portal, and the organisation classifies, works, and settles each case."
        />

        {canManage ? (
          <Card>
            <CreateWarrantyForm projectId={project.id} units={units} stakeholders={stakeholders} />
          </Card>
        ) : null}

        <Card className="p-0">
          {warranties.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No warranty cover has been recorded.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Warranty</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {warranties.map((warranty) => (
                  <Fragment key={warranty.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{warranty.label}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {WARRANTY_KIND_LABELS[warranty.kind]}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {warranty.unit ? warranty.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(warranty.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {warranty.startDate
                          ? formatDate(warranty.startDate.slice(0, 10))
                          : "Not set"}
                        {" – "}
                        {warranty.endDate ? formatDate(warranty.endDate.slice(0, 10)) : "Open"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <WarrantyStatusBadge status={warranty.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteWarrantyButton
                            projectId={project.id}
                            warrantyId={warranty.id}
                            label={warranty.label}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <UpdateWarrantyForm projectId={project.id} warranty={warranty} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {canManage ? (
          <Card>
            <CreateDefectForm
              projectId={project.id}
              units={units}
              stakeholders={stakeholders}
              warranties={warrantyOptions}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {defects.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No defect cases have been recorded.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Defect</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Assigned</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {defects.map((defect) => (
                  <Fragment key={defect.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {defect.reference ? `${defect.reference}. ` : ""}
                          {defect.title}
                        </p>
                        {defect.location ? (
                          <p className="text-xs text-slate-500">{defect.location}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {defect.unit ? defect.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {clientName(defect.stakeholderId)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        <p>{DEFECT_CATEGORY_LABELS[defect.category]}</p>
                        <p className="text-xs text-slate-500">
                          {DEFECT_SEVERITY_LABELS[defect.severity]}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <DefectStatusBadge status={defect.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {defect.assignedTo
                          ? (defect.assignedTo.name ?? defect.assignedTo.email)
                          : "Unassigned"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteDefectButton
                            projectId={project.id}
                            defectId={defect.id}
                            label={defect.reference ?? defect.title}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <div className="flex flex-col gap-4">
                            <UpdateDefectForm projectId={project.id} defect={defect} />
                            <ClassifyDefectForm projectId={project.id} defect={defect} />
                            <AssignDefectForm
                              projectId={project.id}
                              defect={defect}
                              assignees={assignees}
                            />
                            <div className="flex flex-wrap items-start gap-4">
                              {defect.status === "REPORTED" || defect.status === "ESCALATED" ? (
                                <AcknowledgeDefectButton
                                  projectId={project.id}
                                  defectId={defect.id}
                                />
                              ) : null}
                              {defect.status === "CONFIRMED" ? (
                                <CloseDefectButton projectId={project.id} defectId={defect.id} />
                              ) : null}
                            </div>
                            {defect.status === "ACKNOWLEDGED" ||
                            defect.status === "IN_PROGRESS" ||
                            defect.status === "REOPENED" ? (
                              <>
                                <RespondDefectForm projectId={project.id} defect={defect} />
                                <ResolveDefectForm
                                  projectId={project.id}
                                  defect={defect}
                                  evidence={evidence}
                                />
                              </>
                            ) : null}
                            {defect.status !== "CLOSED" && defect.status !== "ESCALATED" ? (
                              <EscalateDefectForm projectId={project.id} defect={defect} />
                            ) : null}
                          </div>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
          <span>{formatNumber(defectSummary.reported)} reported</span>
          <span>·</span>
          <span>{formatNumber(defectSummary.inProgress)} in progress</span>
          <span>·</span>
          <span>{formatNumber(defectSummary.resolved)} awaiting client confirmation</span>
          <span>·</span>
          <span>{formatNumber(defectSummary.escalated)} escalated</span>
          <span>·</span>
          <span>{formatNumber(defectSummary.outstanding)} outstanding</span>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Client lifecycle"
          title="Where each relationship stands"
          description="A lifecycle is per relationship, so the same person can be a prospect on one project and an owner on another. Each move is validated and written to an append-only history."
        />

        {canManage ? (
          <Card>
            <OpenLifecycleForm projectId={project.id} stakeholders={stakeholders} units={units} />
          </Card>
        ) : null}

        {lifecycles.length === 0 ? (
          <Card className="text-sm text-slate-500">No client lifecycles have been opened yet.</Card>
        ) : (
          <div className="flex flex-col gap-4">
            {lifecycles.map((lifecycle) => (
              <Card key={lifecycle.id} className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {lifecycle.stakeholder.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {lifecycle.unit ? lifecycle.unit.name : "No unit linked"} · stage changed{" "}
                      {formatDate(lifecycle.stageChangedAt.slice(0, 10))}
                    </p>
                    {lifecycle.nextAction ? (
                      <p className="mt-1 text-sm text-slate-600">
                        Next: {lifecycle.nextAction}
                        {lifecycle.nextActionDue
                          ? ` · due ${formatDate(lifecycle.nextActionDue.slice(0, 10))}`
                          : ""}
                      </p>
                    ) : null}
                  </div>
                  <ClientStageBadge stage={lifecycle.currentStage} />
                </div>

                {canManage ? (
                  <details>
                    <summary className="cursor-pointer text-xs font-medium text-slate-600">
                      Change stage
                    </summary>
                    <div className="mt-3">
                      <ChangeStageForm projectId={project.id} lifecycle={lifecycle} />
                    </div>
                  </details>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Client actions"
          title="Work the client is asked to do"
          description="Only actions marked visible to the client appear in their portal; everything else stays internal."
        />

        {canManage ? (
          <Card>
            <CreateClientActionForm
              projectId={project.id}
              stakeholders={stakeholders}
              lifecycles={lifecycles}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {actions.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No client actions have been created yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Action</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Type</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Visibility</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {actions.map((action) => (
                  <Fragment key={action.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{action.title}</p>
                        {action.description ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            {action.description}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {action.stakeholder.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {CLIENT_ACTION_TYPE_LABELS[action.type]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {action.dueDate ? formatDate(action.dueDate.slice(0, 10)) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {action.visibility === "CLIENT" ? "Client" : "Internal"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <ClientActionStatusBadge status={action.status} />
                      </TableCell>
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <ClientActionControls projectId={project.id} action={action} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Communication"
          title="Messages to the client"
          description="A message is a draft until it is approved and shared. Drafts never reach the client's portal, whoever authored them, and every transition is audited."
        />

        {canManage ? (
          <Card>
            <DraftCommunicationForm
              projectId={project.id}
              stakeholders={stakeholders}
              lifecycles={lifecycles}
            />
          </Card>
        ) : null}

        {communications.length === 0 ? (
          <Card className="text-sm text-slate-500">No messages have been drafted yet.</Card>
        ) : (
          <div className="flex flex-col gap-4">
            {communications.map((communication) => (
              <Card key={communication.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{communication.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {communication.stakeholder.name} ·{" "}
                      {CLIENT_COMMUNICATION_CATEGORY_LABELS[communication.category]} ·{" "}
                      {communication.visibility === "CLIENT"
                        ? "Visible to client"
                        : "Internal only"}
                    </p>
                  </div>
                  <ClientCommunicationStatusBadge status={communication.status} />
                </div>

                <p className="max-w-prose whitespace-pre-line text-sm text-slate-600">
                  {communication.body}
                </p>

                {communication.revisedCommitmentDate ? (
                  <p className="text-xs text-slate-500">
                    Commitment{" "}
                    {communication.originalCommitmentDate
                      ? formatDate(communication.originalCommitmentDate.slice(0, 10))
                      : "—"}{" "}
                    → {formatDate(communication.revisedCommitmentDate.slice(0, 10))}
                    {communication.delayReason
                      ? ` · ${DELAY_REASON_LABELS[communication.delayReason]}`
                      : ""}
                  </p>
                ) : null}

                {communication.requiresAcknowledgement ? (
                  <p className="text-xs text-slate-500">
                    Acknowledgement{" "}
                    {communication.acknowledgedAt
                      ? `received ${formatDate(communication.acknowledgedAt.slice(0, 10))}`
                      : "requested"}
                  </p>
                ) : null}

                {canManage ? (
                  <CommunicationWorkflow projectId={project.id} communication={communication} />
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Document requests"
          title="Documents requested from the client"
          description="A request is issued to the client and reviewed here. A client sees only their own requests, through their own relationship."
        />

        {canManage ? (
          <Card>
            <CreateDocumentRequestForm
              projectId={project.id}
              stakeholders={stakeholders}
              lifecycles={lifecycles}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {documentRequests.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No documents have been requested yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Request</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documentRequests.map((request) => (
                  <Fragment key={request.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{request.title}</p>
                        {request.description ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            {request.description}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {request.stakeholder.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {request.dueDate ? formatDate(request.dueDate.slice(0, 10)) : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <DocumentRequestStatusBadge status={request.status} />
                      </TableCell>
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={4}>
                          <ReviewDocumentRequestForm projectId={project.id} request={request} />
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Decisions"
          title="Choices put to the client"
          description="A decision is drafted internally and published to the client only when the organisation is ready to ask."
        />

        {canManage ? (
          <Card>
            <CreateClientDecisionForm
              projectId={project.id}
              stakeholders={stakeholders}
              lifecycles={lifecycles}
            />
          </Card>
        ) : null}

        {decisions.length === 0 ? (
          <Card className="text-sm text-slate-500">No decisions have been recorded yet.</Card>
        ) : (
          <div className="flex flex-col gap-4">
            {decisions.map((decision) => (
              <Card key={decision.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{decision.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {decision.stakeholder.name} · {CLIENT_DECISION_TYPE_LABELS[decision.type]}
                      {decision.costImpact ? ` · cost ${decision.costImpact}` : ""}
                      {decision.scheduleImpactDays
                        ? ` · ${decision.scheduleImpactDays} day(s)`
                        : ""}
                    </p>
                  </div>
                  <ClientDecisionStatusBadge status={decision.status} />
                </div>

                {decision.description ? (
                  <p className="max-w-prose text-sm text-slate-600">{decision.description}</p>
                ) : null}

                {decision.decisionNote ? (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">Client note: </span>
                    {decision.decisionNote}
                  </p>
                ) : null}

                {canManage ? <DecisionWorkflow projectId={project.id} decision={decision} /> : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Prospects"
          title="Enquiries before they are clients"
          description="An enquiry is a prospect you are still qualifying, with a next action and a follow-up date. Converting one links it to a client relationship; nothing here is ownership."
        />

        {canManage ? (
          <Card>
            <RecordEnquiryForm
              projectId={project.id}
              currency={project.currency}
              stakeholders={stakeholders}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {enquiries.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">No enquiries have been recorded yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Prospect</TableHeaderCell>
                  <TableHeaderCell>Source</TableHeaderCell>
                  <TableHeaderCell>Budget</TableHeaderCell>
                  <TableHeaderCell>Next action</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {enquiries.map((enquiry) => (
                  <Fragment key={enquiry.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{enquiry.contactName}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {ENQUIRY_CLIENT_TYPE_LABELS[enquiry.clientType]} ·{" "}
                          {ENQUIRY_PROFILE_LABELS[enquiry.profile]}
                          {enquiry.contactEmail ? ` · ${enquiry.contactEmail}` : ""}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {ENQUIRY_SOURCE_LABELS[enquiry.source]}
                        {enquiry.referralName ? (
                          <span className="block text-xs text-slate-400">
                            {enquiry.referralName}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {enquiry.budgetMinAmount || enquiry.budgetMaxAmount
                          ? `${enquiry.budgetMinAmount ? formatCurrencyFull(Number(enquiry.budgetMinAmount), enquiry.currency) : "—"} – ${enquiry.budgetMaxAmount ? formatCurrencyFull(Number(enquiry.budgetMaxAmount), enquiry.currency) : "—"}`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {enquiry.nextAction ? (
                          <p className="max-w-prose">{enquiry.nextAction}</p>
                        ) : (
                          <p className="text-slate-400">No next action recorded</p>
                        )}
                        {enquiry.followUpDate ? (
                          <p className="mt-1 text-xs text-slate-400">
                            Follow up {formatDate(enquiry.followUpDate.slice(0, 10))}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <EnquiryStatusBadge status={enquiry.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteEnquiryButton
                            projectId={project.id}
                            enquiryId={enquiry.id}
                            label={enquiry.contactName}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Qualify {enquiry.contactName}
                            </summary>
                            <div className="mt-3">
                              <UpdateEnquiryStatusForm
                                projectId={project.id}
                                enquiry={enquiry}
                                stakeholders={stakeholders}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Site visits"
          title="Viewings, in person or virtual"
          description="A visit can be physical or a remote walkthrough, tied to a unit and optionally to the client. A virtual buyer keeps the same record as one who walked the site."
        />

        {canManage ? (
          <Card>
            <RecordSiteVisitForm projectId={project.id} units={units} stakeholders={stakeholders} />
          </Card>
        ) : null}

        <Card className="p-0">
          {siteVisits.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No site visits have been recorded yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Visit</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Schedule</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {siteVisits.map((visit) => (
                  <Fragment key={visit.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">
                          {SITE_VISIT_TYPE_LABELS[visit.type]}
                        </p>
                        {visit.plotReference ? (
                          <p className="mt-1 text-xs text-slate-500">{visit.plotReference}</p>
                        ) : null}
                        {visit.meetingLink ? (
                          <a
                            href={visit.meetingLink}
                            className="mt-1 block text-xs font-medium text-brand-700 hover:underline"
                            target="_blank"
                            rel="noreferrer"
                          >
                            Join remotely
                          </a>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {visit.stakeholder ? visit.stakeholder.name : "Unassigned"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {visit.unit ? visit.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {visit.confirmedDate
                          ? `Confirmed ${formatDate(visit.confirmedDate.slice(0, 10))}`
                          : visit.requestedDate
                            ? `Requested ${formatDate(visit.requestedDate.slice(0, 10))}`
                            : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <SiteVisitStatusBadge status={visit.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteSiteVisitButton
                            projectId={project.id}
                            visitId={visit.id}
                            label={SITE_VISIT_TYPE_LABELS[visit.type]}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={6}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Update this visit
                            </summary>
                            <div className="mt-3">
                              <UpdateSiteVisitForm projectId={project.id} visit={visit} />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Reservations"
          title="Time-limited holds on a unit"
          description="A reservation is a hold, not ownership: it records an amount, an agreed price, an expiry, and a refund trail. Two active holds on the same unit are refused unless an authorised override is recorded."
        />

        {canManage ? (
          <Card>
            <CreateReservationForm
              projectId={project.id}
              currency={project.currency}
              stakeholders={stakeholders}
              units={units}
              enquiries={enquiries}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {reservations.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No reservations have been created yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Expires</TableHeaderCell>
                  <TableHeaderCell>Visibility</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {reservations.map((reservation) => (
                  <Fragment key={reservation.id}>
                    <TableRow>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {reservation.stakeholder.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {reservation.unit ? reservation.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {reservation.reservationAmount
                          ? formatCurrencyFull(
                              Number(reservation.reservationAmount),
                              reservation.currency,
                            )
                          : "—"}
                        {reservation.approvedPrice ? (
                          <span className="block text-xs text-slate-400">
                            Price{" "}
                            {formatCurrencyFull(
                              Number(reservation.approvedPrice),
                              reservation.currency,
                            )}
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {reservation.expiresAt
                          ? formatDate(reservation.expiresAt.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {reservation.clientVisible ? "Client" : "Internal"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <ReservationStatusBadge status={reservation.status} />
                        {reservation.overrideByUserId ? (
                          <span className="mt-1 block text-xs text-amber-700">
                            Override applied
                          </span>
                        ) : null}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteReservationButton
                            projectId={project.id}
                            reservationId={reservation.id}
                            label={
                              reservation.unit
                                ? reservation.unit.name
                                : reservation.stakeholder.name
                            }
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Activate, expire, cancel, or convert this reservation
                            </summary>
                            <div className="mt-3">
                              <UpdateReservationStatusForm
                                projectId={project.id}
                                reservation={reservation}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Allocations"
          title="Formal assignment of a unit"
          description="An allocation is the organisation's decision to assign a unit or plot to a client — distinct from a reservation, which is only a hold. Issuing and acceptance are recorded with their own timestamps."
        />

        {canManage ? (
          <Card>
            <CreateAllocationForm
              projectId={project.id}
              stakeholders={stakeholders}
              units={units}
              reservations={reservations}
            />
          </Card>
        ) : null}

        <Card className="p-0">
          {allocations.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No allocations have been recorded yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Reservation</TableHeaderCell>
                  <TableHeaderCell>Allocated</TableHeaderCell>
                  <TableHeaderCell>Visibility</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {allocations.map((allocation) => (
                  <Fragment key={allocation.id}>
                    <TableRow>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {allocation.stakeholder.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {allocation.unit ? allocation.unit.name : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {allocation.reservation
                          ? RESERVATION_STATUS_LABELS[allocation.reservation.status]
                          : "Direct"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {allocation.allocatedOn
                          ? formatDate(allocation.allocatedOn.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {allocation.clientVisible ? "Client" : "Internal"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <AllocationStatusBadge status={allocation.status} />
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteAllocationButton
                            projectId={project.id}
                            allocationId={allocation.id}
                            label={
                              allocation.unit ? allocation.unit.name : allocation.stakeholder.name
                            }
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Issue, accept, or cancel this allocation
                            </summary>
                            <div className="mt-3">
                              <UpdateAllocationStatusForm
                                projectId={project.id}
                                allocation={allocation}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Transaction checklist"
          title="Documents the transaction still needs"
          description="A checklist row tracks a document through review: outstanding, received, approved, or waived. Items marked visible appear in the client's portal with their status."
        />

        {canManage ? (
          <Card>
            <AddTransactionDocumentForm projectId={project.id} stakeholders={stakeholders} />
          </Card>
        ) : null}

        <Card className="p-0">
          {transactionDocuments.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">The transaction checklist is empty.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Item</TableHeaderCell>
                  <TableHeaderCell>Stage</TableHeaderCell>
                  <TableHeaderCell>Client</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Visibility</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Acknowledged</TableHeaderCell>
                  {canManage ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {transactionDocuments.map((transactionDocument) => (
                  <Fragment key={transactionDocument.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{transactionDocument.title}</p>
                        <p className="mt-1 text-xs text-slate-500">
                          {TRANSACTION_DOCUMENT_TYPE_LABELS[transactionDocument.type]}
                        </p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <TransactionDocumentGroupBadge group={transactionDocument.group} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {transactionDocument.stakeholder
                          ? transactionDocument.stakeholder.name
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {transactionDocument.dueDate
                          ? formatDate(transactionDocument.dueDate.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {transactionDocument.clientVisible ? "Client" : "Internal"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <TransactionDocumentStatusBadge status={transactionDocument.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {transactionDocument.acknowledgedAt
                          ? formatDate(transactionDocument.acknowledgedAt.slice(0, 10))
                          : "—"}
                      </TableCell>
                      {canManage ? (
                        <TableCell className="text-right align-top">
                          <DeleteTransactionDocumentButton
                            projectId={project.id}
                            transactionDocumentId={transactionDocument.id}
                            label={transactionDocument.title}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canManage ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={8}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Move {transactionDocument.title} along
                            </summary>
                            <div className="mt-3">
                              <UpdateTransactionDocumentStatusForm
                                projectId={project.id}
                                transactionDocument={transactionDocument}
                              />
                            </div>
                          </details>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
