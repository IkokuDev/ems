import Link from "next/link";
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
  HandoverStatusBadge,
  InspectionStatusBadge,
  IssueStatusBadge,
  PaymentStateBadge,
  ProjectHealthBadge,
  ProjectStatusBadge,
  ReportStatusBadge,
  StakeholderRelationshipBadge,
  UnitStatusBadge,
} from "@/components/live-status";
import { fetchPortalProject, fetchPortalProjects } from "@/lib/api";
import { formatCurrency, formatCurrencyFull, formatDate, formatNumber } from "@/lib/format";
import {
  CLIENT_ISSUE_CATEGORY_LABELS,
  DOCUMENT_CATEGORY_LABELS,
  INSPECTION_TYPE_LABELS,
  REPORT_KIND_LABELS,
  UNIT_TYPE_LABELS,
} from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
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
  const view = await fetchPortalProject(session, selected.projectId);
  const { portal, siteUpdates, reports, ledger, issues, inspections, handover, documents } = view;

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
                </TableRow>
              </TableHead>
              <TableBody>
                {inspections.map((inspection) => (
                  <TableRow key={inspection.id}>
                    <TableCell>
                      <p className="text-sm font-medium text-slate-800">
                        {INSPECTION_TYPE_LABELS[inspection.inspectionType]}
                      </p>
                      <p className="text-xs text-slate-500">
                        {inspection.unit ? inspection.unit.name : (inspection.inspectorName ?? "—")}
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
                  </TableRow>
                ))}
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
    </div>
  );
}
