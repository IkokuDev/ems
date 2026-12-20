import { Fragment } from "react";
import Link from "next/link";
import { groupTransactionDocuments } from "@ems/domain";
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
  cn,
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { PageHeader } from "@/components/page-header";
import {
  AccessDeviceKindBadge,
  AllocationStatusBadge,
  ClientActionStatusBadge,
  ClientCommunicationStatusBadge,
  ClientDecisionStatusBadge,
  ClientStageBadge,
  DefectStatusBadge,
  DocumentRequestStatusBadge,
  EstateAnnouncementStatusBadge,
  EstateAssetStatusBadge,
  HandoverAppointmentStatusBadge,
  HandoverStatusBadge,
  InspectionStatusBadge,
  IssueStatusBadge,
  MilestoneStatusBadge,
  PaymentStateBadge,
  ProjectHealthBadge,
  ProjectStatusBadge,
  ReportStatusBadge,
  ReservationStatusBadge,
  ServiceChargeStatusBadge,
  ServiceRequestStatusBadge,
  SnagStatusBadge,
  StakeholderRelationshipBadge,
  TransactionDocumentGroupBadge,
  TransactionDocumentStatusBadge,
  UnitStatusBadge,
  WarrantyStatusBadge,
} from "@/components/live-status";
import {
  decimalToNumber,
  fetchPortalNotifications,
  fetchPortalProject,
  fetchPortalProjects,
} from "@/lib/api";
import { formatCurrency, formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import {
  CLIENT_ACTION_TYPE_LABELS,
  CLIENT_COMMUNICATION_CATEGORY_LABELS,
  CLIENT_DECISION_TYPE_LABELS,
  CLIENT_ISSUE_CATEGORY_LABELS,
  DEFECT_CATEGORY_LABELS,
  DEFECT_SEVERITY_LABELS,
  DELAY_REASON_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  ESTATE_ANNOUNCEMENT_CATEGORY_LABELS,
  ESTATE_ASSET_CATEGORY_LABELS,
  INSPECTION_TYPE_LABELS,
  REFUND_STATUS_LABELS,
  REPORT_KIND_LABELS,
  SERVICE_REQUEST_CATEGORY_LABELS,
  SERVICE_REQUEST_PRIORITY_LABELS,
  TRANSACTION_DOCUMENT_TYPE_LABELS,
  UNIT_TYPE_LABELS,
  WARRANTY_KIND_LABELS,
} from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AcceptHandoverAppointmentForm,
  AcknowledgeCommunicationButton,
  AcknowledgeDecisionButton,
  AcknowledgeTransactionDocumentButton,
  CancelPortalServiceRequestButton,
  CompletePortalActionButton,
  ConfirmDefectButton,
  ConfirmHandoverAppointmentButton,
  ConfirmInspectionButton,
  ConfirmSnagButton,
  EscalateDefectForm,
  MarkAllNotificationsReadButton,
  MarkNotificationReadButton,
  ReopenDefectForm,
  ReopenSnagForm,
  RequestReinspectionButton,
  RespondToDecisionForm,
  SubmitDefectForm,
  SubmitDocumentRequestButton,
  SubmitPortalServiceRequestForm,
  SubmitSnagForm,
} from "../_live/portal-forms";
import { PortalDocumentDownloadButton } from "../_live/document-forms";

/**
 * The live client portal.
 *
 * A client sees only the projects they hold an active relationship with, and
 * within a project only the site updates and reports the organisation has
 * explicitly shared. Nothing else is fetched, so nothing else can be shown.
 */
export async function LivePortal({ projectId }: { projectId?: string }) {
  const session = await requireLiveSession();

  if (!hasPermission(session, "portal:read")) {
    return <AccessNotice scope="the client portal" />;
  }

  const { projects } = await fetchPortalProjects(session);
  const first = projects[0];

  if (!first) {
    return (
      <div className="flex flex-col gap-8">
        <PageHeader
          eyebrow="Client portal"
          title="Your developments"
          description="The portal shows the projects you have been given access to, and only the records shared with you."
        />
        <Card className="text-sm text-slate-600">
          No projects are linked to your account yet. If you expected to see a development here, ask
          your contact at the organisation to grant you portal access.
        </Card>
      </div>
    );
  }

  const selected = projects.find((candidate) => candidate.projectId === projectId) ?? first;
  const [view, notifications] = await Promise.all([
    fetchPortalProject(session, selected.projectId),
    fetchPortalNotifications(session),
  ]);
  const {
    portal,
    lifecycle,
    actions,
    communications,
    delayNotices,
    documentRequests,
    decisions,
    siteUpdates,
    reports,
    milestones,
    ledger,
    issues,
    inspections,
    snags,
    warranties,
    defects,
    handover,
    handoverAppointments,
    accessDevices,
    documents,
    reservations,
    allocations,
    transactionDocuments,
    transactionChecklist,
    estateAssets,
    serviceRequests,
    estateAnnouncements,
    serviceCharges,
  } = view;

  // Read the checklist as grouped stages rather than one long list.
  const transactionSections = groupTransactionDocuments(transactionDocuments);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Client portal"
        title="Your developments"
        description="Everything here is a record the organisation has shared with you. Internal cost, procurement, and other clients' records are never shown."
      />

      {projects.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {projects.map((candidate) => {
            const active = candidate.projectId === portal.projectId;
            return (
              <Link
                key={candidate.id}
                href={`/portal?project=${candidate.projectId}`}
                className={cn(
                  "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
                )}
              >
                {candidate.project.name}
              </Link>
            );
          })}
        </div>
      ) : null}

      <Card className="flex flex-col gap-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{portal.project.name}</h2>
            <p className="mt-1 text-sm text-slate-600">
              {[portal.project.city, portal.project.region, portal.project.country]
                .filter(Boolean)
                .join(", ") || "Location to be confirmed"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              You are recorded as {portal.name} &middot; access granted{" "}
              {portal.accessGrantedAt ? formatDate(portal.accessGrantedAt.slice(0, 10)) : "—"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StakeholderRelationshipBadge relationship={portal.relationship} />
            <ProjectStatusBadge status={portal.project.status} />
            <ProjectHealthBadge health={portal.project.health} />
          </div>
        </div>

        {portal.unit ? (
          <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">Your unit</p>
              <p className="text-sm font-semibold text-slate-900">{portal.unit.name}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Type</p>
              <p className="text-sm font-semibold text-slate-900">
                {UNIT_TYPE_LABELS[portal.unit.unitType]}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <div className="mt-0.5">
                <UnitStatusBadge status={portal.unit.status} />
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-500">Target completion</p>
              <p className="text-sm font-semibold text-slate-900">
                {portal.project.targetCompletionDate
                  ? formatDate(portal.project.targetCompletionDate.slice(0, 10))
                  : "To be confirmed"}
              </p>
            </div>
          </div>
        ) : null}
      </Card>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Shared updates"
          value={formatNumber(siteUpdates.length)}
          hint="Progress shared with you"
        />
        <StatCard
          label="Shared reports"
          value={formatNumber(reports.length)}
          hint="Approved and issued to you"
        />
        <StatCard
          label="Project status"
          value={portal.project.status.replace("_", " ").toLowerCase()}
          hint="Current stage"
        />
        <StatCard
          label="Your relationship"
          value={portal.relationship.replace(/_/g, " ").toLowerCase()}
          hint="How you are recorded"
        />
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionHeading
            eyebrow="Notifications"
            title="Your notifications"
            description="A record of the updates the organisation has shared with you, newest first."
          />
          {notifications.unreadCount > 0 ? <MarkAllNotificationsReadButton /> : null}
        </div>

        <Card className="flex flex-col gap-3">
          {notifications.notifications.length === 0 ? (
            <p className="text-sm text-slate-600">
              You have no notifications yet. When the organisation shares an update with you it will
              appear here.
            </p>
          ) : (
            <>
              {notifications.unreadCount > 0 ? (
                <p className="text-xs text-slate-500">
                  {formatNumber(notifications.unreadCount)} unread
                </p>
              ) : null}
              <ul className="flex flex-col gap-3">
                {notifications.notifications.map((notification) => (
                  <li
                    key={notification.id}
                    className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div>
                      <p
                        className={cn(
                          "text-sm",
                          notification.readAt
                            ? "font-medium text-slate-600"
                            : "font-semibold text-slate-900",
                        )}
                      >
                        {notification.title}
                      </p>
                      {notification.body ? (
                        <p className="mt-0.5 text-xs text-slate-500">{notification.body}</p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-slate-400">
                        {formatDate(notification.createdAt.slice(0, 10))}
                        {notification.project ? ` · ${notification.project.name}` : ""}
                      </p>
                    </div>
                    {notification.readAt ? (
                      <span className="whitespace-nowrap text-xs text-slate-400">Read</span>
                    ) : (
                      <MarkNotificationReadButton notificationId={notification.id} />
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </section>

      {lifecycle ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Your journey"
            title="Where things stand"
            description="Your relationship with the organisation, and the changes it has chosen to share with you."
          />

          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <ClientStageBadge stage={lifecycle.currentStage} />
                {lifecycle.unit ? (
                  <span className="text-sm text-slate-600">Unit {lifecycle.unit.name}</span>
                ) : null}
              </div>
              <span className="text-xs text-slate-500">
                Last moved {formatDate(lifecycle.stageChangedAt.slice(0, 10))}
              </span>
            </div>

            {lifecycle.stageHistory.length === 0 ? (
              <p className="text-sm text-slate-600">
                No stage changes have been shared with you yet.
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {lifecycle.stageHistory.map((entry) => (
                  <li
                    key={entry.id}
                    className="border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <ClientStageBadge stage={entry.newStage} />
                      <span className="text-xs text-slate-500">
                        {formatDate(entry.changedAt.slice(0, 10))}
                      </span>
                    </div>
                    {entry.note ? (
                      <p className="mt-1 text-sm text-slate-600">{entry.note}</p>
                    ) : null}
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </section>
      ) : null}

      {milestones.length > 0 ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Delivery schedule"
            title="Key milestones"
            description="The milestones the organisation has published to you. Where a date has moved, the original commitment is kept beside the revised one."
          />

          <Card className="p-0">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Milestone</TableHeaderCell>
                  <TableHeaderCell>Planned</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {milestones.map((milestone) => (
                  <Fragment key={milestone.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{milestone.name}</p>
                        {milestone.phase ? (
                          <p className="mt-1 text-xs text-slate-500">{milestone.phase.name}</p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {milestone.plannedDate
                          ? formatDate(milestone.plannedDate.slice(0, 10))
                          : "To be confirmed"}
                        {milestone.delay.delayed && milestone.delay.daysSlipped > 0 ? (
                          <span className="ml-2 text-xs text-amber-700">
                            ({milestone.delay.daysSlipped} day(s) later)
                          </span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <MilestoneStatusBadge status={milestone.status} />
                      </TableCell>
                    </TableRow>
                    {milestone.delay.delayed ? (
                      <TableRow className="bg-amber-50/70">
                        <TableCell colSpan={3}>
                          <p className="text-xs text-amber-900">
                            Originally committed{" "}
                            {milestone.delay.originalDate
                              ? formatDate(milestone.delay.originalDate.slice(0, 10))
                              : "—"}
                            , now revised to{" "}
                            {milestone.delay.revisedDate
                              ? formatDate(milestone.delay.revisedDate.slice(0, 10))
                              : "—"}
                            .
                          </p>
                        </TableCell>
                      </TableRow>
                    ) : null}
                  </Fragment>
                ))}
              </TableBody>
            </Table>
          </Card>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Your to-do"
          title="Actions for you"
          description="The things the organisation needs from you. Mark one as done once you have completed it."
        />

        {actions.length === 0 ? (
          <Card className="text-sm text-slate-600">Nothing is waiting on you at the moment.</Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {actions.map((action) => (
              <Card key={action.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{action.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {CLIENT_ACTION_TYPE_LABELS[action.type]}
                      {action.dueDate ? ` · due ${formatDate(action.dueDate.slice(0, 10))}` : ""}
                    </p>
                  </div>
                  <ClientActionStatusBadge status={action.status} />
                </div>
                {action.description ? (
                  <p className="text-sm text-slate-600">{action.description}</p>
                ) : null}
                {action.status === "OPEN" || action.status === "IN_PROGRESS" ? (
                  <div className="flex justify-end">
                    <CompletePortalActionButton
                      projectId={portal.projectId}
                      actionId={action.id}
                      label="Mark as done"
                    />
                  </div>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Messages"
          title="Messages from the organisation"
          description="Only messages the organisation has approved and shared appear here. Where a date changed, you will see the original and the revised commitment together."
        />

        {communications.length === 0 ? (
          <Card className="text-sm text-slate-600">No messages have been shared with you yet.</Card>
        ) : (
          <div className="flex flex-col gap-4">
            {communications.map((message) => (
              <Card key={message.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{message.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {CLIENT_COMMUNICATION_CATEGORY_LABELS[message.category]} ·{" "}
                      {formatDate(message.createdAt.slice(0, 10))}
                    </p>
                  </div>
                  <ClientCommunicationStatusBadge status={message.status} />
                </div>

                <p className="whitespace-pre-line text-sm text-slate-600">{message.body}</p>

                {message.originalCommitmentDate || message.revisedCommitmentDate ? (
                  <div className="flex flex-col gap-1 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    {message.originalCommitmentDate ? (
                      <p>
                        Originally committed:{" "}
                        {formatDate(message.originalCommitmentDate.slice(0, 10))}
                      </p>
                    ) : null}
                    {message.revisedCommitmentDate ? (
                      <p>Revised to: {formatDate(message.revisedCommitmentDate.slice(0, 10))}</p>
                    ) : null}
                    {message.delayReason ? (
                      <p>Reason: {DELAY_REASON_LABELS[message.delayReason]}</p>
                    ) : null}
                  </div>
                ) : null}

                {message.requiresAcknowledgement ? (
                  message.acknowledgedAt ? (
                    <p className="text-xs text-emerald-700">
                      Acknowledged {formatDate(message.acknowledgedAt.slice(0, 10))}
                    </p>
                  ) : (
                    <div className="flex justify-end">
                      <AcknowledgeCommunicationButton
                        projectId={portal.projectId}
                        communicationId={message.id}
                      />
                    </div>
                  )
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      {delayNotices.length > 0 ? (
        <section className="flex flex-col gap-4">
          <SectionHeading
            eyebrow="Delays"
            title="Changes to committed dates"
            description="Every delay the organisation has shared with you. The date first committed is preserved beside the revised one."
          />

          <div className="flex flex-col gap-4">
            {delayNotices.map((notice) => (
              <Card key={notice.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{notice.subject}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatDate(notice.createdAt.slice(0, 10))}
                    </p>
                  </div>
                  <ClientCommunicationStatusBadge status={notice.status} />
                </div>

                <p className="whitespace-pre-line text-sm text-slate-600">{notice.body}</p>

                <div className="flex flex-col gap-1 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  {notice.originalCommitmentDate ? (
                    <p>
                      Originally committed: {formatDate(notice.originalCommitmentDate.slice(0, 10))}
                    </p>
                  ) : null}
                  {notice.revisedCommitmentDate ? (
                    <p>Revised to: {formatDate(notice.revisedCommitmentDate.slice(0, 10))}</p>
                  ) : null}
                  {notice.delayReason ? (
                    <p>Reason: {DELAY_REASON_LABELS[notice.delayReason]}</p>
                  ) : null}
                </div>

                {notice.requiresAcknowledgement ? (
                  notice.acknowledgedAt ? (
                    <p className="text-xs text-emerald-700">
                      Acknowledged {formatDate(notice.acknowledgedAt.slice(0, 10))}
                    </p>
                  ) : (
                    <div className="flex justify-end">
                      <AcknowledgeCommunicationButton
                        projectId={portal.projectId}
                        communicationId={notice.id}
                      />
                    </div>
                  )
                ) : null}
              </Card>
            ))}
          </div>
        </section>
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Documents"
          title="Documents requested from you"
          description="Files the organisation has asked you to provide. Once you have supplied one, mark it as submitted so it can be reviewed."
        />

        <Card className="p-0">
          {documentRequests.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No documents have been requested from you.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Request</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {documentRequests.map((documentRequest) => (
                  <Fragment key={documentRequest.id}>
                    <TableRow>
                      <TableCell>
                        <p className="font-medium text-slate-800">{documentRequest.title}</p>
                        {documentRequest.description ? (
                          <p className="mt-1 max-w-prose text-sm text-slate-500">
                            {documentRequest.description}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {documentRequest.category
                          ? DOCUMENT_CATEGORY_LABELS[documentRequest.category]
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {documentRequest.dueDate
                          ? formatDate(documentRequest.dueDate.slice(0, 10))
                          : "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <DocumentRequestStatusBadge status={documentRequest.status} />
                      </TableCell>
                    </TableRow>
                    {documentRequest.status === "REQUESTED" ||
                    documentRequest.status === "REJECTED" ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={4}>
                          <p className="text-xs text-slate-500">
                            {documentRequest.status === "REJECTED"
                              ? "The organisation asked you to supply this again."
                              : "When you have supplied this, let the organisation know."}
                          </p>
                          <div className="mt-2 flex justify-end">
                            <SubmitDocumentRequestButton
                              projectId={portal.projectId}
                              requestId={documentRequest.id}
                            />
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
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Decisions"
          title="Decisions for you"
          description="Choices the organisation has asked you to make. A decision you have answered is kept here for your records."
        />

        {decisions.length === 0 ? (
          <Card className="text-sm text-slate-600">There are no decisions waiting for you.</Card>
        ) : (
          <div className="flex flex-col gap-4">
            {decisions.map((decision) => (
              <Card key={decision.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{decision.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {CLIENT_DECISION_TYPE_LABELS[decision.type]}
                      {decision.expiresAt
                        ? ` · respond by ${formatDate(decision.expiresAt.slice(0, 10))}`
                        : ""}
                    </p>
                  </div>
                  <ClientDecisionStatusBadge status={decision.status} />
                </div>

                {decision.description ? (
                  <p className="text-sm text-slate-600">{decision.description}</p>
                ) : null}

                {decision.costImpact || decision.scheduleImpactDays ? (
                  <div className="flex flex-wrap gap-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    {decision.costImpact ? <span>Cost impact: {decision.costImpact}</span> : null}
                    {decision.scheduleImpactDays ? (
                      <span>Schedule impact: {decision.scheduleImpactDays} day(s)</span>
                    ) : null}
                  </div>
                ) : null}

                {decision.decisionNote ? (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">Your note: </span>
                    {decision.decisionNote}
                  </p>
                ) : null}

                {decision.status === "AWAITING_RESPONSE" ? (
                  <RespondToDecisionForm projectId={portal.projectId} decisionId={decision.id} />
                ) : null}

                {decision.status === "APPROVED" || decision.status === "REJECTED" ? (
                  decision.acknowledgedAt ? (
                    <p className="text-xs text-emerald-700">
                      Cost and schedule impact acknowledged{" "}
                      {formatDate(decision.acknowledgedAt.slice(0, 10))}
                    </p>
                  ) : (
                    <div className="flex flex-col items-end gap-1">
                      <p className="text-xs text-slate-500">
                        Please confirm you have seen the revised cost and schedule above.
                      </p>
                      <AcknowledgeDecisionButton
                        projectId={portal.projectId}
                        decisionId={decision.id}
                      />
                    </div>
                  )
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Your reservation"
          title="Your reserved unit"
          description="A reservation holds a unit or plot for you until it is converted to an allocation. Only the reservations the organisation has shared with you appear here."
        />

        {reservations.length === 0 ? (
          <Card className="text-sm text-slate-600">
            You do not have a reservation shared with you at the moment.
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {reservations.map((reservation) => (
              <Card key={reservation.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {reservation.unit ? reservation.unit.name : "Unit to be confirmed"}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Reserved{" "}
                      {reservation.reservationDate
                        ? formatDate(reservation.reservationDate.slice(0, 10))
                        : "—"}
                      {reservation.expiresAt
                        ? ` · expires ${formatDate(reservation.expiresAt.slice(0, 10))}`
                        : ""}
                    </p>
                  </div>
                  <ReservationStatusBadge status={reservation.status} />
                </div>

                <div className="grid gap-4 rounded-xl bg-slate-50 p-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">Reservation amount</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {reservation.reservationAmount
                        ? formatCurrencyFull(
                            Number(reservation.reservationAmount),
                            reservation.currency,
                          )
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Approved price</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {reservation.approvedPrice
                        ? formatCurrencyFull(
                            Number(reservation.approvedPrice),
                            reservation.currency,
                          )
                        : "—"}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Refund</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {REFUND_STATUS_LABELS[reservation.refundStatus]}
                    </p>
                  </div>
                </div>

                {reservation.status === "EXPIRED" ? (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    This reservation has expired. Contact the organisation if you would like to
                    renew it.
                  </p>
                ) : null}

                {reservation.status === "CANCELLED" && reservation.cancellationReason ? (
                  <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span className="font-medium text-slate-700">Cancelled: </span>
                    {reservation.cancellationReason}
                  </p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Your allocation"
          title="Your allocated unit"
          description="An allocation is the organisation's formal assignment of a unit or plot to you, and is distinct from a reservation."
        />

        {allocations.length === 0 ? (
          <Card className="text-sm text-slate-600">No unit has been allocated to you yet.</Card>
        ) : (
          <Card className="p-0">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Unit</TableHeaderCell>
                  <TableHeaderCell>Allocated</TableHeaderCell>
                  <TableHeaderCell>Issued</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {allocations.map((allocation) => (
                  <TableRow key={allocation.id}>
                    <TableCell>
                      <p className="font-medium text-slate-800">
                        {allocation.unit ? allocation.unit.name : "Unit to be confirmed"}
                      </p>
                      {allocation.notes ? (
                        <p className="mt-1 max-w-prose text-sm text-slate-500">
                          {allocation.notes}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {allocation.allocatedOn
                        ? formatDate(allocation.allocatedOn.slice(0, 10))
                        : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {allocation.issuedAt ? formatDate(allocation.issuedAt.slice(0, 10)) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <AllocationStatusBadge status={allocation.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Paperwork"
          title="Transaction checklist"
          description="The documents that make up your purchase, and where each one stands. Rows the organisation has not shared with you are not shown."
        />

        {transactionDocuments.length === 0 ? (
          <Card className="text-sm text-slate-600">
            No transaction documents have been shared with you yet.
          </Card>
        ) : (
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Progress</h2>
              <span className="text-xs text-slate-500">
                {formatNumber(transactionChecklist.approved)} of{" "}
                {formatNumber(transactionChecklist.total)} settled
              </span>
            </div>
            {transactionChecklist.total > 0 ? (
              <ProgressBar
                value={Math.round(
                  (transactionChecklist.approved / transactionChecklist.total) * 100,
                )}
                tone="success"
                label="Transaction progress"
              />
            ) : null}

            <div className="flex flex-col gap-6">
              {transactionSections.map((section) => (
                <div key={section.group} className="flex flex-col gap-2">
                  <TransactionDocumentGroupBadge group={section.group} />
                  <Table>
                    <TableHead>
                      <TableRow>
                        <TableHeaderCell>Document</TableHeaderCell>
                        <TableHeaderCell>Type</TableHeaderCell>
                        <TableHeaderCell>Due</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>&nbsp;</TableHeaderCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {section.documents.map((document) => (
                        <TableRow key={document.id}>
                          <TableCell className="text-sm font-medium text-slate-800">
                            {document.title}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-slate-600">
                            {TRANSACTION_DOCUMENT_TYPE_LABELS[document.type]}
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-sm text-slate-600">
                            {document.dueDate ? formatDate(document.dueDate.slice(0, 10)) : "—"}
                          </TableCell>
                          <TableCell className="whitespace-nowrap">
                            <TransactionDocumentStatusBadge status={document.status} />
                          </TableCell>
                          <TableCell className="whitespace-nowrap text-right">
                            {document.status === "APPROVED" ? (
                              document.acknowledgedAt ? (
                                <span className="text-xs text-emerald-700">
                                  Acknowledged {formatDate(document.acknowledgedAt.slice(0, 10))}
                                </span>
                              ) : (
                                <AcknowledgeTransactionDocumentButton
                                  projectId={portal.projectId}
                                  transactionDocumentId={document.id}
                                />
                              )
                            ) : null}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ))}
            </div>
          </Card>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Progress"
          title="Site updates shared with you"
          description="Each update was filed by the site team and explicitly shared, so it is the organisation's own account of progress."
        />

        {siteUpdates.length === 0 ? (
          <Card className="text-sm text-slate-600">
            No site updates have been shared with you yet.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {siteUpdates.map((update) => (
              <Card key={update.id} className="flex flex-col gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{update.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDate(update.updateDate.slice(0, 10))}
                    {update.progressPercent !== null
                      ? ` · ${update.progressPercent}% complete`
                      : ""}
                  </p>
                </div>
                <p className="text-sm text-slate-600">{update.summary}</p>
                <p className="text-xs text-slate-400">
                  Filed by{" "}
                  {update.author ? (update.author.name ?? update.author.email) : "the site team"}
                </p>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Reports"
          title="Reports shared with you"
          description="Only reports that have been approved internally and issued to you appear here."
        />

        <Card className="p-0">
          {reports.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No reports have been shared with you yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Report</TableHeaderCell>
                  <TableHeaderCell>Kind</TableHeaderCell>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>
                      <p className="font-medium text-slate-800">{report.title}</p>
                      <p className="mt-1 max-w-prose text-sm text-slate-500">{report.summary}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {REPORT_KIND_LABELS[report.kind]}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {report.periodLabel}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <ReportStatusBadge status={report.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Documents"
          title="Documents shared with you"
          description="Only documents the organisation has approved and issued to you appear here. Each version can be downloaded through a private, temporary link."
        />

        {documents.length === 0 ? (
          <Card className="text-sm text-slate-600">
            No documents have been shared with you yet.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {documents.map((document) => (
              <Card key={document.id} className="flex flex-col gap-3">
                <div>
                  <p className="text-sm font-semibold text-slate-900">{document.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {DOCUMENT_CATEGORY_LABELS[document.category]}
                    {document.sharedAt
                      ? ` · shared ${formatDate(document.sharedAt.slice(0, 10))}`
                      : ""}
                  </p>
                </div>
                {document.description ? (
                  <p className="text-sm text-slate-600">{document.description}</p>
                ) : null}
                {document.expiresOn ? (
                  <p className="text-xs text-slate-500">
                    Expires {formatDate(document.expiresOn.slice(0, 10))}
                  </p>
                ) : null}
                {document.versions.length === 0 ? (
                  <p className="text-xs text-slate-500">No file is attached yet.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {document.versions.map((version) => (
                      <li
                        key={version.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2"
                      >
                        <span className="text-sm text-slate-700">
                          <span className="font-medium">v{version.version}</span> ·{" "}
                          {version.filename}
                        </span>
                        <PortalDocumentDownloadButton
                          projectId={document.projectId}
                          documentId={document.id}
                          versionId={version.id}
                          version={version.version}
                          filename={version.filename}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Payment ledger</h2>
            <span className="text-xs text-slate-500">
              {formatCurrencyFull(ledger.received)} of {formatCurrencyFull(ledger.scheduledTotal)}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-4 rounded-xl bg-slate-50 p-4">
            <div>
              <p className="text-xs text-slate-500">Scheduled</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatCurrency(ledger.scheduledTotal)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Received</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatCurrency(ledger.received)}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className="text-sm font-semibold text-slate-900">
                {formatCurrency(ledger.outstanding)}
              </p>
            </div>
          </div>
          {ledger.entries.length === 0 ? (
            <p className="text-sm text-slate-600">
              No payment milestones have been set out for your unit yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Instalment</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {ledger.entries.map((entry) => (
                  <TableRow key={entry.id}>
                    <TableCell className="text-sm font-medium text-slate-800">
                      {entry.label}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {entry.dueDate ? formatDate(entry.dueDate) : "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {formatCurrencyFull(entry.amount)}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <PaymentStateBadge state={entry.state} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Questions and issues</h2>
            <span className="text-xs text-slate-500">{issues.length} raised</span>
          </div>
          {issues.length === 0 ? (
            <p className="text-sm text-slate-600">
              You have not raised any questions or issues yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {issues.map((issue) => (
                <li
                  key={issue.id}
                  className="border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{issue.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {CLIENT_ISSUE_CATEGORY_LABELS[issue.category]} · raised{" "}
                        {formatDate(issue.createdAt.slice(0, 10))}
                      </p>
                    </div>
                    <IssueStatusBadge status={issue.status} />
                  </div>
                  {issue.body ? <p className="mt-1 text-sm text-slate-600">{issue.body}</p> : null}
                  {issue.response ? (
                    <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <span className="font-medium text-slate-700">Response: </span>
                      {issue.response}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Inspections</h2>
            <span className="text-xs text-slate-500">{inspections.length} scheduled</span>
          </div>
          {inspections.length === 0 ? (
            <p className="text-sm text-slate-600">
              No inspections have been scheduled for you yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Inspection</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell>Snags</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>&nbsp;</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {inspections.map((inspection) => {
                  const settled =
                    inspection.status === "COMPLETED" ||
                    inspection.status === "COMPLETED_WITH_SNAGS" ||
                    inspection.status === "CANCELLED";

                  return (
                    <TableRow key={inspection.id}>
                      <TableCell>
                        <p className="text-sm font-medium text-slate-800">
                          {INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                        </p>
                        <p className="text-xs text-slate-500">
                          {inspection.unit
                            ? inspection.unit.name
                            : (inspection.inspectorName ?? "—")}
                        </p>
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
                      <TableCell className="whitespace-nowrap text-right">
                        {!settled && !inspection.clientConfirmedAt ? (
                          <ConfirmInspectionButton
                            projectId={portal.projectId}
                            inspectionId={inspection.id}
                          />
                        ) : inspection.clientConfirmedAt ? (
                          <span className="text-xs text-emerald-700">
                            Confirmed {formatDate(inspection.clientConfirmedAt.slice(0, 10))}
                          </span>
                        ) : inspection.clientRequestedReinspectionAt ? (
                          <span className="text-xs text-slate-500">Reinspection requested</span>
                        ) : (
                          <RequestReinspectionButton
                            projectId={portal.projectId}
                            inspectionId={inspection.id}
                          />
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Handover checklist</h2>
            <span className="text-xs text-slate-500">
              {handover.summary.complete} of {handover.summary.total} complete
            </span>
          </div>
          {handover.summary.total > 0 ? (
            <ProgressBar
              value={handover.summary.percentComplete}
              tone="success"
              label="Handover progress"
            />
          ) : null}
          {handover.items.length === 0 ? (
            <p className="text-sm text-slate-600">
              Your handover checklist has not been prepared yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {handover.items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">{item.label}</p>
                    {item.owner ? (
                      <p className="text-xs text-slate-500">Owner: {item.owner}</p>
                    ) : null}
                  </div>
                  <HandoverStatusBadge status={item.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Snagging"
          title="Snags on your unit"
          description="Defects you or the organisation have recorded. Once the organisation has fixed one, confirm it; if it is not resolved, reopen it with a note."
        />

        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <SnagStatusBadge status="OPEN" />
              <span className="text-xs text-slate-500">
                {formatNumber(snags.summary.open)} open
              </span>
              <SnagStatusBadge status="RESOLVED" />
              <span className="text-xs text-slate-500">
                {formatNumber(snags.summary.resolved)} awaiting your confirmation
              </span>
            </div>
            <span className="text-xs text-slate-500">
              {formatNumber(snags.summary.confirmed)} confirmed
            </span>
          </div>

          {snags.items.length === 0 ? (
            <p className="text-sm text-slate-600">No snags have been recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {snags.items.map((snag) => (
                <li
                  key={snag.id}
                  className="flex flex-col gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {snag.sequence}. {snag.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {snag.location ? `${snag.location} · ` : ""}
                        raised {formatDate(snag.createdAt.slice(0, 10))}
                        {snag.raisedByClient ? " · by you" : ""}
                      </p>
                    </div>
                    <SnagStatusBadge status={snag.status} />
                  </div>

                  {snag.description ? (
                    <p className="text-sm text-slate-600">{snag.description}</p>
                  ) : null}

                  {snag.resolvedAt ? (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">
                        Resolved {formatDate(snag.resolvedAt.slice(0, 10))}
                      </p>
                      {snag.resolutionNote ? <p className="mt-1">{snag.resolutionNote}</p> : null}
                    </div>
                  ) : null}

                  {snag.reopenNote ? (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <span className="font-medium">Reopened: </span>
                      {snag.reopenNote}
                    </p>
                  ) : null}

                  {snag.status === "RESOLVED" ? (
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-xs text-slate-500">
                        Confirm the fix, or reopen it if anything is still outstanding.
                      </p>
                      <div className="flex flex-wrap items-start justify-end gap-3">
                        <ConfirmSnagButton projectId={portal.projectId} snagId={snag.id} />
                      </div>
                      <div className="w-full max-w-md">
                        <ReopenSnagForm projectId={portal.projectId} snagId={snag.id} />
                      </div>
                    </div>
                  ) : snag.status === "CONFIRMED" && snag.confirmedAt ? (
                    <p className="text-xs text-emerald-700">
                      You confirmed this {formatDate(snag.confirmedAt.slice(0, 10))}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Raise a new snag</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">
              Tell the team about something that needs attention on your unit.
            </p>
            <SubmitSnagForm projectId={portal.projectId} />
          </div>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Handover"
          title="Handover appointments"
          description="The dated sessions at which your unit is handed over. Confirm the appointment, then accept the handover or record an exception against it."
        />

        {handoverAppointments.length === 0 ? (
          <Card className="text-sm text-slate-600">
            No handover appointment has been arranged for you yet.
          </Card>
        ) : (
          <div className="flex flex-col gap-4">
            {handoverAppointments.map((appointment) => (
              <Card key={appointment.id} className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      {appointment.unit ? appointment.unit.name : "Your unit"}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {appointment.scheduledFor
                        ? formatDate(appointment.scheduledFor.slice(0, 10))
                        : "Date to be confirmed"}
                      {appointment.location ? ` · ${appointment.location}` : ""}
                    </p>
                  </div>
                  <HandoverAppointmentStatusBadge status={appointment.status} />
                </div>

                {appointment.notes ? (
                  <p className="text-sm text-slate-600">{appointment.notes}</p>
                ) : null}

                {appointment.exceptionNote ? (
                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <span className="font-medium">Your exception: </span>
                    {appointment.exceptionNote}
                  </p>
                ) : null}

                {appointment.status === "SCHEDULED" ? (
                  <div className="flex justify-end">
                    <ConfirmHandoverAppointmentButton
                      projectId={portal.projectId}
                      appointmentId={appointment.id}
                    />
                  </div>
                ) : null}

                {appointment.status === "CONFIRMED" ? (
                  <AcceptHandoverAppointmentForm
                    projectId={portal.projectId}
                    appointmentId={appointment.id}
                  />
                ) : null}

                {appointment.status === "COMPLETED" && appointment.acceptedAt ? (
                  <p className="text-xs text-emerald-700">
                    Accepted {formatDate(appointment.acceptedAt.slice(0, 10))}
                  </p>
                ) : null}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Access"
          title="Keys and access devices"
          description="The keys, fobs, cards, or codes issued to you for your unit, and whether each one has been returned."
        />

        <Card className="p-0">
          {accessDevices.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No keys or access devices have been issued to you.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Device</TableHeaderCell>
                  <TableHeaderCell>Reference</TableHeaderCell>
                  <TableHeaderCell>Issued</TableHeaderCell>
                  <TableHeaderCell>Returned</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {accessDevices.map((device) => (
                  <TableRow key={device.id}>
                    <TableCell>
                      <p className="font-medium text-slate-800">{device.label}</p>
                      <div className="mt-1">
                        <AccessDeviceKindBadge kind={device.kind} />
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {device.reference ?? "—"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {device.issuedAt
                        ? formatDate(device.issuedAt.slice(0, 10))
                        : "Not yet issued"}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {device.returnedAt ? formatDate(device.returnedAt.slice(0, 10)) : "Held"}
                    </TableCell>
                  </TableRow>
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
          description="The warranty cover the organisation has recorded for your unit, and the defect cases raised against it. Once a case is fixed, confirm it; if anything is still outstanding, reopen or escalate it."
        />

        <Card className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold text-slate-900">Warranty cover</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Cover recorded against you or your unit. A cover is active between its start and end
              dates.
            </p>
          </div>

          {warranties.length === 0 ? (
            <p className="text-sm text-slate-600">
              No warranty cover has been recorded for your unit yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {warranties.map((warranty) => (
                <li
                  key={warranty.id}
                  className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-800">{warranty.label}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {WARRANTY_KIND_LABELS[warranty.kind]}
                      {warranty.unit ? ` · ${warranty.unit.name}` : ""}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {warranty.startDate ? formatDate(warranty.startDate.slice(0, 10)) : "Not set"}
                      {" – "}
                      {warranty.endDate ? formatDate(warranty.endDate.slice(0, 10)) : "Open-ended"}
                    </p>
                  </div>
                  <WarrantyStatusBadge status={warranty.status} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              <DefectStatusBadge status="REPORTED" />
              <span className="text-xs text-slate-500">
                {formatNumber(defects.summary.reported)} reported
              </span>
              <DefectStatusBadge status="IN_PROGRESS" />
              <span className="text-xs text-slate-500">
                {formatNumber(defects.summary.inProgress)} being worked on
              </span>
              <DefectStatusBadge status="RESOLVED" />
              <span className="text-xs text-slate-500">
                {formatNumber(defects.summary.resolved)} awaiting your confirmation
              </span>
            </div>
            <span className="text-xs text-slate-500">
              {formatNumber(defects.summary.outstanding)} outstanding
            </span>
          </div>

          {defects.items.length === 0 ? (
            <p className="text-sm text-slate-600">No defect cases have been recorded yet.</p>
          ) : (
            <ul className="flex flex-col gap-4">
              {defects.items.map((defect) => (
                <li
                  key={defect.id}
                  className="flex flex-col gap-3 border-b border-slate-100 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-800">
                        {defect.reference ? `${defect.reference}. ` : ""}
                        {defect.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {defect.location ? `${defect.location} · ` : ""}
                        raised {formatDate(defect.createdAt.slice(0, 10))}
                        {defect.raisedByClient ? " · by you" : ""}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {DEFECT_CATEGORY_LABELS[defect.category]} ·{" "}
                        {DEFECT_SEVERITY_LABELS[defect.severity]}
                        {defect.warranty ? ` · ${defect.warranty.label}` : ""}
                      </p>
                    </div>
                    <DefectStatusBadge status={defect.status} />
                  </div>

                  {defect.description ? (
                    <p className="text-sm text-slate-600">{defect.description}</p>
                  ) : null}

                  {defect.responseNote ? (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">Organisation response</p>
                      <p className="mt-1">{defect.responseNote}</p>
                    </div>
                  ) : null}

                  {defect.resolvedAt ? (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">
                        Resolved {formatDate(defect.resolvedAt.slice(0, 10))}
                      </p>
                      {defect.resolutionNote ? (
                        <p className="mt-1">{defect.resolutionNote}</p>
                      ) : null}
                      {defect.evidence ? (
                        <p className="mt-1">Evidence: {defect.evidence.title}</p>
                      ) : null}
                    </div>
                  ) : null}

                  {defect.reopenNote ? (
                    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      <span className="font-medium">Reopened: </span>
                      {defect.reopenNote}
                    </p>
                  ) : null}

                  {defect.escalationNote ? (
                    <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-900">
                      <span className="font-medium">Escalated: </span>
                      {defect.escalationNote}
                    </p>
                  ) : null}

                  {defect.status === "RESOLVED" ? (
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-xs text-slate-500">
                        Confirm the fix, reopen it if anything is still outstanding, or escalate it
                        if it needs attention from the organisation.
                      </p>
                      <div className="flex flex-wrap items-start justify-end gap-3">
                        <ConfirmDefectButton projectId={portal.projectId} defectId={defect.id} />
                      </div>
                      <div className="grid w-full max-w-md gap-3">
                        <ReopenDefectForm projectId={portal.projectId} defectId={defect.id} />
                        <EscalateDefectForm projectId={portal.projectId} defectId={defect.id} />
                      </div>
                    </div>
                  ) : defect.status === "CONFIRMED" && defect.confirmedAt ? (
                    <div className="flex flex-col items-end gap-2">
                      <p className="text-xs text-emerald-700">
                        You confirmed this {formatDate(defect.confirmedAt.slice(0, 10))}
                      </p>
                      <div className="w-full max-w-md">
                        <ReopenDefectForm projectId={portal.projectId} defectId={defect.id} />
                      </div>
                    </div>
                  ) : defect.status === "CLOSED" && defect.closedAt ? (
                    <p className="text-xs text-slate-500">
                      Closed {formatDate(defect.closedAt.slice(0, 10))}
                    </p>
                  ) : defect.status !== "ESCALATED" ? (
                    <div className="w-full max-w-md">
                      <EscalateDefectForm projectId={portal.projectId} defectId={defect.id} />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Report a defect</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">
              Tell the team about a fault in your unit that needs attention after handover.
            </p>
            <SubmitDefectForm projectId={portal.projectId} />
          </div>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Estate operations"
          title="Shared facilities, notices, and service requests"
          description="The shared assets held in common on this development, the notices the organisation has published, and your own service requests and statements."
        />

        <Card className="flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Shared facilities</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              The roads, gates, and services held in common. These belong to the development as a
              whole, not to any one unit.
            </p>
          </div>
          {estateAssets.length === 0 ? (
            <p className="text-sm text-slate-600">No shared facilities have been recorded yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Facility</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell>Location</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {estateAssets.map((asset) => (
                  <TableRow key={asset.id}>
                    <TableCell className="font-medium text-slate-900">{asset.name}</TableCell>
                    <TableCell>{ESTATE_ASSET_CATEGORY_LABELS[asset.category]}</TableCell>
                    <TableCell>{asset.location ?? "—"}</TableCell>
                    <TableCell>
                      <EstateAssetStatusBadge status={asset.status} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        <Card className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Notices</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Announcements the organisation has published for everyone on this development.
            </p>
          </div>
          {estateAnnouncements.length === 0 ? (
            <p className="text-sm text-slate-600">There are no notices at the moment.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {estateAnnouncements.map((announcement) => (
                <li
                  key={announcement.id}
                  className="flex flex-col gap-1 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900">{announcement.title}</p>
                    <EstateAnnouncementStatusBadge status={announcement.status} />
                  </div>
                  <p className="text-xs text-slate-500">
                    {ESTATE_ANNOUNCEMENT_CATEGORY_LABELS[announcement.category]}
                    {announcement.publishedAt
                      ? ` · published ${formatDate(announcement.publishedAt.slice(0, 10))}`
                      : ""}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-sm text-slate-600">
                    {announcement.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex flex-col gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Your service requests</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Maintenance and service issues you have raised, and what has happened since.
            </p>
          </div>
          {serviceRequests.items.length === 0 ? (
            <p className="text-sm text-slate-600">You have not raised any service requests yet.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {serviceRequests.items.map((request) => (
                <li
                  key={request.id}
                  className="flex flex-col gap-2 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{request.title}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {request.estateAsset
                          ? `Shared facility: ${request.estateAsset.name}`
                          : request.unit
                            ? `Your unit: ${request.unit.name}`
                            : "Your unit"}
                        {" · "}
                        {SERVICE_REQUEST_CATEGORY_LABELS[request.category]}
                        {" · "}
                        {SERVICE_REQUEST_PRIORITY_LABELS[request.priority]} priority
                        {" · "}
                        raised {formatDate(request.createdAt.slice(0, 10))}
                      </p>
                    </div>
                    <ServiceRequestStatusBadge status={request.status} />
                  </div>
                  {request.description ? (
                    <p className="text-sm text-slate-600">{request.description}</p>
                  ) : null}
                  {request.resolutionNote ? (
                    <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      <p className="font-medium text-slate-700">Organisation response</p>
                      <p className="mt-1">{request.resolutionNote}</p>
                    </div>
                  ) : null}
                  {request.status === "SUBMITTED" || request.status === "ACKNOWLEDGED" ? (
                    <div className="flex justify-end">
                      <CancelPortalServiceRequestButton
                        projectId={portal.projectId}
                        serviceRequestId={request.id}
                      />
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-sm font-semibold text-slate-900">Raise a service request</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">
              Tell the team about something that needs attention — at your unit, or on a shared
              facility.
            </p>
            <SubmitPortalServiceRequestForm
              projectId={portal.projectId}
              estateAssets={estateAssets.map((asset) => ({ id: asset.id, name: asset.name }))}
            />
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Your service-charge statements</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Statements issued to you for estate services. This is a record of what has been issued;
              payment is arranged with the organisation.
            </p>
          </div>
          {serviceCharges.items.length === 0 ? (
            <p className="text-sm text-slate-600">You have no service-charge statements yet.</p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Amount</TableHeaderCell>
                  <TableHeaderCell>Due</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {serviceCharges.items.map((charge) => {
                  const amount = decimalToNumber(charge.amount);
                  return (
                    <TableRow key={charge.id}>
                      <TableCell className="font-medium text-slate-900">
                        {charge.periodLabel}
                      </TableCell>
                      <TableCell>
                        {amount === null ? "—" : formatCurrencyFull(amount, charge.currency)}
                      </TableCell>
                      <TableCell>
                        {charge.dueDate ? formatDate(charge.dueDate.slice(0, 10)) : "—"}
                      </TableCell>
                      <TableCell>
                        <ServiceChargeStatusBadge status={charge.status} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
