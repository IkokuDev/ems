import Link from "next/link";
import {
  Card,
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
import { ReportStatusBadge } from "@/components/live-status";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import { ReportStatusPill } from "@/components/status-pill";
import { getProject, getReports, teamMemberName } from "@/demo";
import { fetchReports, fetchReportTemplates } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { REPORT_KIND_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddReportTemplateForm,
  DeleteReportTemplateButton,
  EditReportTemplateForm,
} from "../_live/report-forms";

export const metadata = {
  title: "Reports — Estate Developer–Client Platform",
};

/**
 * The reports index.
 *
 * The presentation build renders fictional demo reports. The live build reads
 * the organisation's real reports and report templates, which the API scopes to
 * the caller's tenant. A generated report is project-scoped; the template that
 * shapes it is reusable across the portfolio.
 */
export default function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoReportsPage searchParams={searchParams} />;
  }

  return <LiveReports />;
}

/* ------------------------------------------------------------------ */
/* Live build                                                          */
/* ------------------------------------------------------------------ */

async function LiveReports() {
  const session = await requireLiveSession();

  if (!hasPermission(session, "report:read")) {
    return <AccessNotice scope="reports" />;
  }

  const [{ reports }, { reportTemplates }] = await Promise.all([
    fetchReports(session),
    fetchReportTemplates(session),
  ]);

  const canManageTemplates = hasPermission(session, "report:generate");
  const draftCount = reports.filter((report) => report.status === "DRAFT").length;
  const approvedCount = reports.filter((report) => report.status === "APPROVED").length;
  const sharedCount = reports.filter((report) => report.sharedWithClient).length;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Reports"
        title="Reporting"
        description="Every report across the portfolio, and the reusable templates that shape them. A report is only visible to a client once it has been approved and shared."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reports" value={reports.length} hint="Across the portfolio" />
        <StatCard label="Drafts" value={draftCount} hint="Awaiting approval" />
        <StatCard label="Approved" value={approvedCount} hint="Signed off internally" />
        <StatCard label="Shared" value={sharedCount} hint="Issued to clients" />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title="All reports"
          description="Reports are prepared against a project. Open a project to prepare a new report or move one through its approval."
        />

        <Card className="p-0">
          {reports.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No reports have been prepared yet. Open a project to prepare the first one.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Report</TableHeaderCell>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Kind</TableHeaderCell>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Prepared</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((report) => (
                  <TableRow key={report.id}>
                    <TableCell>
                      <Link
                        href={`/projects/${report.projectId}/reports`}
                        className="font-medium text-slate-900 hover:text-brand-700"
                      >
                        {report.title}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {report.project.name}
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
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {report.preparedBy
                        ? (report.preparedBy.name ?? report.preparedBy.email)
                        : "—"}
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
          eyebrow="Templates"
          title="Report templates"
          description="Templates are reusable across the portfolio. They describe what a report should cover, so every project reports consistently."
        />

        <Card className="p-0">
          {reportTemplates.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No templates yet. Create one to standardise reporting.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Template</TableHeaderCell>
                  <TableHeaderCell>Kind</TableHeaderCell>
                  <TableHeaderCell>Sections</TableHeaderCell>
                  <TableHeaderCell>Active</TableHeaderCell>
                  {canManageTemplates ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {reportTemplates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell>
                      <p className="font-medium text-slate-800">{template.name}</p>
                      {template.description ? (
                        <p className="mt-1 max-w-prose text-sm text-slate-500">
                          {template.description}
                        </p>
                      ) : null}
                      {canManageTemplates ? (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-xs font-medium text-slate-600">
                            Edit {template.name}
                          </summary>
                          <div className="mt-3">
                            <EditReportTemplateForm template={template} />
                          </div>
                        </details>
                      ) : null}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {REPORT_KIND_LABELS[template.kind]}
                    </TableCell>
                    <TableCell className="text-sm text-slate-600">
                      <ul className="flex list-disc flex-col gap-0.5 pl-5">
                        {template.sections.map((section) => (
                          <li key={section}>{section}</li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-sm text-slate-600">
                      {template.isActive ? "Yes" : "No"}
                    </TableCell>
                    {canManageTemplates ? (
                      <TableCell className="text-right">
                        <DeleteReportTemplateButton template={template} />
                      </TableCell>
                    ) : null}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>

        {canManageTemplates ? <AddReportTemplateForm /> : null}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Presentation build                                                  */
/* ------------------------------------------------------------------ */

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

const FILTERS = [
  { value: undefined, label: "All reports" },
  { value: "weekly", label: "Weekly project reports" },
  { value: "monthly", label: "Monthly portfolio reports" },
] as const;

async function DemoReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string | string[] }>;
}) {
  const params = await searchParams;
  const kind = firstParam(params.kind);
  const allReports = getReports();
  const reports = kind ? allReports.filter((report) => report.kind === kind) : allReports;

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Reports"
        title="Weekly and monthly reporting"
        description="Project managers prepare weekly reports; portfolio leadership issues monthly reports. A report is only visible to a client once it has been approved and shared."
      />

      <DemoBanner />

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => {
          const active = filter.value === undefined ? kind === undefined : kind === filter.value;
          return (
            <Link
              key={filter.label}
              href={filter.value ? `/reports?kind=${filter.value}` : "/reports"}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-600 text-white"
                  : "bg-white text-slate-600 ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
              )}
            >
              {filter.label}
            </Link>
          );
        })}
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reports" value={allReports.length} hint="In the current period" />
        <StatCard
          label="Awaiting approval"
          value={
            allReports.filter(
              (report) => report.status === "in_review" || report.status === "draft",
            ).length
          }
          hint="Draft or in review"
        />
        <StatCard
          label="Approved"
          value={allReports.filter((report) => report.status === "approved").length}
          hint="Signed off internally"
        />
        <StatCard
          label="Shared"
          value={allReports.filter((report) => report.status === "shared").length}
          hint="Issued to clients or board"
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {reports.map((report) => {
          const project = report.projectId ? getProject(report.projectId) : undefined;
          return (
            <Card key={report.id} className="flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {report.kind === "weekly"
                      ? "Weekly project report"
                      : "Monthly portfolio report"}
                  </p>
                  <h2 className="mt-1 text-base font-semibold text-slate-900">{report.title}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {report.periodLabel} · issued {formatDate(report.issuedOn)}
                  </p>
                </div>
                <ReportStatusPill status={report.status} />
              </div>

              <dl className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs sm:grid-cols-4">
                {report.metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt className="text-slate-500">{metric.label}</dt>
                    <dd className="mt-0.5 text-sm font-semibold text-slate-900">{metric.value}</dd>
                  </div>
                ))}
              </dl>

              <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-slate-600">
                {report.highlights.map((highlight) => (
                  <li key={highlight}>{highlight}</li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span>
                  Prepared by{" "}
                  <span className="font-medium text-slate-700">
                    {teamMemberName(report.preparedById)}
                  </span>
                </span>
                <span>
                  {report.approvedById ? (
                    <>
                      Approved by{" "}
                      <span className="font-medium text-slate-700">
                        {teamMemberName(report.approvedById)}
                      </span>
                    </>
                  ) : (
                    "Not yet approved"
                  )}
                </span>
                {project ? (
                  <Link
                    href={`/projects/${project.id}`}
                    className="font-medium text-brand-700 hover:underline"
                  >
                    {project.name} →
                  </Link>
                ) : (
                  <span className="font-medium text-slate-600">Organisation-wide</span>
                )}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
