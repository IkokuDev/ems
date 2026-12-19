import { Fragment } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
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
} from "@ems/ui";
import { AccessNotice } from "@/components/access-notice";
import { ReportStatusBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { fetchProject, fetchProjectReports, fetchReportTemplates, isApiError } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate } from "@/lib/format";
import { REPORT_KIND_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  AddReportForm,
  ApproveReportButton,
  DeleteReportButton,
  EditReportForm,
  ShareReportButton,
} from "../../../_live/report-forms";

export const metadata = {
  title: "Reports — Estate Developer–Client Platform",
};

/**
 * A project's reports: the periodic summaries prepared for a project, and where
 * each one stands in its approval and sharing.
 *
 * A report is drafted, approved internally, then shared with the client. Only an
 * approved report can be shared, so a client never sees an unsigned report. The
 * presentation build has no real reporting records, so this route sends
 * visitors back to the demo dashboard.
 */
export default function ProjectReportsPage({ params }: { params: Promise<{ projectId: string }> }) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveReports params={params} />;
}

async function LiveReports({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "report:read")) {
    return <AccessNotice scope="project reports" />;
  }

  const { project } = await fetchProject(session, projectId).catch((error: unknown) => {
    if (isApiError(error) && error.status === 404) {
      notFound();
    }
    throw error;
  });

  const [{ reports }, { reportTemplates }] = await Promise.all([
    fetchProjectReports(session, projectId),
    fetchReportTemplates(session),
  ]);

  const canManage = hasPermission(session, "report:generate");
  const canShare = hasPermission(session, "report:share");

  const activeTemplates = reportTemplates.filter((template) => template.isActive);
  const draftCount = reports.filter((report) => report.status === "DRAFT").length;
  const approvedCount = reports.filter((report) => report.status === "APPROVED").length;
  const sharedCount = reports.filter((report) => report.sharedWithClient).length;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href={`/projects/${projectId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to project
        </Link>
        <Link href="/reports" className="text-sm font-medium text-brand-700 hover:underline">
          Portfolio report register →
        </Link>
      </div>

      <PageHeader
        eyebrow="Reporting"
        title="Project reports"
        description={`The periodic reports prepared for ${project.name}. A report is drafted, approved internally, then shared with the client.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Reports" value={reports.length} hint="For this project" />
        <StatCard label="Drafts" value={draftCount} hint="Still being prepared" />
        <StatCard label="Approved" value={approvedCount} hint="Signed off, not shared" />
        <StatCard label="Shared" value={sharedCount} hint="Visible to the client" />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Register"
          title="Prepared reports"
          description="A report is drafted, then approved, then shared. It may be edited only while a draft; once approved its content is frozen."
        />

        <Card className="p-0">
          {reports.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No reports have been prepared for this project yet.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Report</TableHeaderCell>
                  <TableHeaderCell>Kind</TableHeaderCell>
                  <TableHeaderCell>Period</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Prepared</TableHeaderCell>
                  <TableHeaderCell>Approved</TableHeaderCell>
                  {canManage || canShare ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {reports.map((report) => {
                  const editable = report.status === "DRAFT";
                  const approvable = report.status === "DRAFT";
                  const shareable = report.status === "APPROVED" || report.sharedWithClient;

                  return (
                    <Fragment key={report.id}>
                      <TableRow>
                        <TableCell>
                          <p className="font-medium text-slate-800">{report.title}</p>
                          {report.template ? (
                            <p className="mt-0.5 text-xs text-slate-500">
                              From template: {report.template.name}
                            </p>
                          ) : null}
                          <p className="mt-1 max-w-prose whitespace-pre-line text-sm text-slate-500">
                            {report.summary}
                          </p>
                          {report.highlights.length > 0 ? (
                            <ul className="mt-1 flex list-disc flex-col gap-0.5 pl-5 text-xs text-slate-500">
                              {report.highlights.map((highlight) => (
                                <li key={highlight}>{highlight}</li>
                              ))}
                            </ul>
                          ) : null}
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
                        <TableCell className="whitespace-nowrap text-sm text-slate-600">
                          {report.approvedAt ? (
                            <>
                              {formatDate(report.approvedAt)}
                              {report.approvedBy ? (
                                <span className="block text-xs text-slate-500">
                                  {report.approvedBy.name ?? report.approvedBy.email}
                                </span>
                              ) : null}
                            </>
                          ) : (
                            "—"
                          )}
                        </TableCell>
                        {canManage || canShare ? (
                          <TableCell className="text-right">
                            <div className="flex flex-col items-end gap-1">
                              {canManage && approvable ? (
                                <>
                                  <ApproveReportButton
                                    projectId={projectId}
                                    reportId={report.id}
                                    name={report.title}
                                  />
                                  <DeleteReportButton
                                    projectId={projectId}
                                    reportId={report.id}
                                    name={report.title}
                                  />
                                </>
                              ) : null}
                              {canShare && shareable ? (
                                <ShareReportButton
                                  projectId={projectId}
                                  reportId={report.id}
                                  name={report.title}
                                  shared={report.sharedWithClient}
                                />
                              ) : null}
                              {!editable && !shareable ? (
                                <span className="text-xs text-slate-400">Awaiting share</span>
                              ) : null}
                            </div>
                          </TableCell>
                        ) : null}
                      </TableRow>

                      {canManage && editable ? (
                        <TableRow className="bg-slate-50/70">
                          <TableCell colSpan={7}>
                            <details>
                              <summary className="cursor-pointer text-xs font-medium text-slate-600">
                                Edit {report.title}
                              </summary>
                              <div className="mt-3">
                                <EditReportForm projectId={projectId} report={report} />
                              </div>
                            </details>
                          </TableCell>
                        </TableRow>
                      ) : null}
                    </Fragment>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </Card>

        {canManage ? <AddReportForm projectId={projectId} templates={activeTemplates} /> : null}
      </section>
    </div>
  );
}
