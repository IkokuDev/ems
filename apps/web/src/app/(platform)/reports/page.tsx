import Link from "next/link";
import { Card, StatCard, cn } from "@ems/ui";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import { ReportStatusPill } from "@/components/status-pill";
import { getProject, getReports, teamMemberName } from "@/demo";
import { formatDate } from "@/lib/format";

export const metadata = {
  title: "Reports — Estate Developer–Client Platform",
};

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

const FILTERS = [
  { value: undefined, label: "All reports" },
  { value: "weekly", label: "Weekly project reports" },
  { value: "monthly", label: "Monthly portfolio reports" },
] as const;

export default async function ReportsPage({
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
