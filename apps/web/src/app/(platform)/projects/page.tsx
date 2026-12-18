import Link from "next/link";
import {
  Badge,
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
import { demoProjects, getNextMilestone, portfolioTotals, teamMemberName } from "@/demo";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";

export const metadata = {
  title: "Project portfolio — Estate Developer–Client Platform",
};

const PROJECT_TYPE_LABELS: Record<string, string> = {
  residential: "Residential",
  mixed_use: "Mixed use",
  commercial: "Commercial",
  industrial: "Industrial",
};

export default function ProjectsPage() {
  const totals = portfolioTotals();

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Project portfolio"
        title="Every development in one portfolio"
        description="Projects, locations, phases, and units are recorded once. The same records drive the internal dashboards, the site updates, and the client portal."
      />

      <DemoBanner />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Projects"
          value={totals.projectCount}
          hint={`${totals.activeCount} active`}
        />
        <StatCard
          label="Units in development"
          value={formatNumber(totals.unitCount)}
          hint="Residential and commercial"
        />
        <StatCard
          label="Budget under management"
          value={formatCurrency(totals.budget)}
          hint="Approved budget"
        />
        <StatCard
          label="Projects at risk or delayed"
          value={totals.atRiskCount}
          hint="Require leadership attention"
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Portfolio"
          title="Projects"
          description="Open a project to see its schedule, tasks, team, documents, reports, and financial checkpoints."
        />
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {demoProjects.map((project) => {
            const nextMilestone = getNextMilestone(project.id);
            return (
              <Card key={project.id} className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                      {project.code}
                    </p>
                    <h3 className="mt-1 text-base font-semibold text-slate-900">
                      <Link href={`/projects/${project.id}`} className="hover:text-brand-700">
                        {project.name}
                      </Link>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {project.location.city}, {project.location.region} ·{" "}
                      {PROJECT_TYPE_LABELS[project.type] ?? project.type}
                    </p>
                  </div>
                  <Badge tone="neutral">{formatNumber(project.unitCount)} units</Badge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <ProjectStatusPill status={project.status} />
                  <ProjectHealthPill health={project.health} />
                </div>

                <p className="text-sm text-slate-600">{project.summary}</p>

                <ProgressBar value={project.progressPercent} label="Physical progress" />

                <dl className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-slate-500">Budget</dt>
                    <dd className="font-medium text-slate-800">{formatCurrency(project.budget)}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Committed</dt>
                    <dd className="font-medium text-slate-800">
                      {formatCurrency(project.committed)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Manager</dt>
                    <dd className="font-medium text-slate-800">
                      {teamMemberName(project.managerId)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Target completion</dt>
                    <dd className="font-medium text-slate-800">
                      {formatDate(project.targetCompletion)}
                    </dd>
                  </div>
                </dl>

                <div className="border-t border-slate-100 pt-3 text-xs text-slate-500">
                  {nextMilestone ? (
                    <>
                      Next milestone:{" "}
                      <span className="font-medium text-slate-700">{nextMilestone.name}</span> ·{" "}
                      {formatDate(nextMilestone.plannedDate)}
                    </>
                  ) : (
                    "All milestones complete"
                  )}
                </div>

                <div className="flex flex-wrap gap-3 text-sm font-medium text-brand-700">
                  <Link href={`/projects/${project.id}`} className="hover:underline">
                    Project detail →
                  </Link>
                  <Link href={`/projects/${project.id}/timeline`} className="hover:underline">
                    Timeline →
                  </Link>
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Commercial checkpoints"
          title="Portfolio financial summary"
          description="High-level commercial visibility for leadership. This is not a replacement for the organisation's accounting system."
        />
        <Card className="p-0">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Project</TableHeaderCell>
                <TableHeaderCell>Budget</TableHeaderCell>
                <TableHeaderCell>Committed</TableHeaderCell>
                <TableHeaderCell>Spent</TableHeaderCell>
                <TableHeaderCell>Forecast to complete</TableHeaderCell>
                <TableHeaderCell>Variance</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {demoProjects.map((project) => {
                const variance = project.forecastToComplete - project.budget;
                return (
                  <TableRow key={project.id}>
                    <TableCell>
                      <Link
                        href={`/projects/${project.id}`}
                        className="font-medium text-slate-900 hover:text-brand-700"
                      >
                        {project.name}
                      </Link>
                    </TableCell>
                    <TableCell>{formatCurrency(project.budget)}</TableCell>
                    <TableCell>{formatCurrency(project.committed)}</TableCell>
                    <TableCell>{formatCurrency(project.spent)}</TableCell>
                    <TableCell>{formatCurrency(project.forecastToComplete)}</TableCell>
                    <TableCell>
                      <span
                        className={
                          variance > 0
                            ? "font-medium text-rose-700"
                            : "font-medium text-emerald-700"
                        }
                      >
                        {variance > 0 ? "+" : ""}
                        {formatCurrency(variance)}
                      </span>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      </section>
    </div>
  );
}
