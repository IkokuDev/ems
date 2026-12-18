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
} from "@ems/ui";
import { DemoBanner } from "@/components/demo-banner";
import { PageHeader } from "@/components/page-header";
import { ProjectHealthPill, ProjectStatusPill } from "@/components/status-pill";
import {
  demoOrganisation,
  demoProjects,
  demoTeam,
  getDelayedTasks,
  getNextMilestone,
  getProgressUpdates,
  getReports,
  portfolioTotals,
  teamMemberName,
} from "@/demo";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

export const metadata = {
  title: "Organisation dashboard — Estate Developer–Client Platform",
};

export default function DashboardPage() {
  const totals = portfolioTotals();
  const updates = getProgressUpdates().slice(0, 4);
  const reports = getReports().slice(0, 4);
  const watchlist = getDelayedTasks().slice(0, 6);
  const departments = Array.from(new Set(demoTeam.map((member) => member.department)));

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Organisation dashboard"
        title={demoOrganisation.name}
        description={`${demoOrganisation.tagline} Operating since ${demoOrganisation.foundedYear} · ${formatNumber(demoOrganisation.staffCount)} staff · ${demoOrganisation.headquarters}`}
      />

      <DemoBanner />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Projects"
          value={totals.projectCount}
          hint={`${totals.activeCount} active`}
        />
        <StatCard label="Units" value={formatNumber(totals.unitCount)} hint="Across all projects" />
        <StatCard
          label="Portfolio budget"
          value={formatCurrency(totals.budget)}
          hint="Approved budget"
        />
        <StatCard
          label="Committed cost"
          value={formatCurrency(totals.committed)}
          hint="Awarded and contracted"
        />
        <StatCard
          label="Spent to date"
          value={formatCurrency(totals.spent)}
          hint="Certified payments"
        />
        <StatCard
          label="Forecast to complete"
          value={formatCurrency(totals.forecastToComplete)}
          hint={`${totals.atRiskCount} projects at risk`}
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Portfolio"
          title="Project health at a glance"
          description="Every project carries a status, a health indicator, and a next milestone so leadership can see where attention is required."
        />
        <Card className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Health</TableHeaderCell>
                <TableHeaderCell>Progress</TableHeaderCell>
                <TableHeaderCell>Next milestone</TableHeaderCell>
                <TableHeaderCell>Manager</TableHeaderCell>
                <TableHeaderCell>Target</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {demoProjects.map((project) => {
                const nextMilestone = getNextMilestone(project.id);
                return (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-medium text-slate-900 hover:text-brand-700"
                      >
                        {project.name}
                      </Link>
                      <span className="ml-2 text-xs text-slate-400">{project.code}</span>
                    </TableCell>
                    <TableCell>
                      <ProjectStatusPill status={project.status} />
                    </TableCell>
                    <TableCell>
                      <ProjectHealthPill health={project.health} />
                    </TableCell>
                    <TableCell className="w-40">
                      <ProgressBar value={project.progressPercent} />
                      <span className="mt-1 block text-xs tabular-nums text-slate-500">
                        {project.progressPercent}%
                      </span>
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {nextMilestone
                        ? `${nextMilestone.name} · ${formatDate(nextMilestone.plannedDate)}`
                        : "All milestones complete"}
                    </TableCell>
                    <TableCell className="text-sm">{teamMemberName(project.managerId)}</TableCell>
                    <TableCell className="whitespace-nowrap text-sm">
                      {formatDate(project.targetCompletion)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Delivery watchlist</h2>
            <span className="text-xs text-slate-500">{watchlist.length} delayed tasks</span>
          </div>
          <ul className="flex flex-col gap-3">
            {watchlist.map((task) => (
              <li
                key={task.id}
                className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-800">{task.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {task.delayReason ?? "Delay reason not recorded"}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400">{teamMemberName(task.ownerId)}</p>
                </div>
                <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                  +{task.delayDays}d
                </span>
              </li>
            ))}
          </ul>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-semibold text-slate-900">Teams and responsibility</h2>
            <ul className="flex flex-col gap-2">
              {departments.map((department) => {
                const members = demoTeam.filter((member) => member.department === department);
                return (
                  <li key={department} className="flex items-center justify-between text-sm">
                    <span className="text-slate-700">{department}</span>
                    <span className="text-slate-500">
                      {members.length} {members.length === 1 ? "person" : "people"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <Link href="/team" className="text-sm font-medium text-brand-700 hover:underline">
              Open team and responsibility view →
            </Link>
          </Card>

          <Card className="flex flex-col gap-4">
            <h2 className="text-base font-semibold text-slate-900">Reports</h2>
            <ul className="flex flex-col gap-3">
              {reports.map((report) => (
                <li
                  key={report.id}
                  className="border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                >
                  <p className="text-sm font-medium text-slate-800">{report.title}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {report.periodLabel} · {report.status.replace(/_/g, " ")}
                  </p>
                </li>
              ))}
            </ul>
            <Link href="/reports" className="text-sm font-medium text-brand-700 hover:underline">
              Open reports view →
            </Link>
          </Card>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Site activity"
          title="Latest progress updates"
          description="Site teams record progress against the programme. Updates marked as shared also appear in the client portal."
        />
        <div className="grid gap-4 md:grid-cols-2">
          {updates.map((update) => {
            const project = demoProjects.find((item) => item.id === update.projectId);
            return (
              <Card key={update.id} className="flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{update.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {project?.name ?? "Unknown project"} · {formatDate(update.date)}
                    </p>
                  </div>
                  {update.sharedWithClient ? (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                      Client visible
                    </span>
                  ) : null}
                </div>
                <p className="text-sm text-slate-600">{update.summary}</p>
                <Link
                  href="/progress"
                  className="text-sm font-medium text-brand-700 hover:underline"
                >
                  View all progress updates →
                </Link>
              </Card>
            );
          })}
        </div>
      </section>
    </div>
  );
}
