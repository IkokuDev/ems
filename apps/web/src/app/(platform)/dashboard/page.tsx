import Link from "next/link";
import { redirect } from "next/navigation";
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
import { ProjectHealthBadge, ProjectStatusBadge } from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import { fetchPortfolio } from "@/lib/api";
import type { ProjectRecord } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatCurrency, formatDate, formatNumber } from "@/lib/format";
import { hasPermission, requireLiveSession } from "@/lib/session";
import { DemoDashboard } from "./demo-dashboard";

export const metadata = {
  title: "Dashboard — Estate Developer–Client Platform",
};

/**
 * The dashboard route.
 *
 * Presentation mode renders fictional demo data; live mode renders the signed-in
 * organisation's real portfolio, which the API scopes to the caller's tenant.
 */
export default function DashboardPage() {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    return <DemoDashboard />;
  }

  return <LiveDashboard />;
}

function ProjectRows({ projects }: { projects: ProjectRecord[] }) {
  return projects.map((project) => (
    <TableRow key={project.id}>
      <TableCell>
        <Link
          href={`/projects/${project.id}`}
          className="font-medium text-slate-900 hover:text-brand-700"
        >
          {project.name}
        </Link>
        {project.code ? <span className="ml-2 text-xs text-slate-400">{project.code}</span> : null}
      </TableCell>
      <TableCell>
        <ProjectStatusBadge status={project.status} />
      </TableCell>
      <TableCell>
        <ProjectHealthBadge health={project.health} />
      </TableCell>
      <TableCell className="text-sm text-slate-600">
        {project.manager ? (project.manager.name ?? project.manager.email) : "Unassigned"}
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm text-slate-600">
        {project.targetCompletionDate ? formatDate(project.targetCompletionDate) : "—"}
      </TableCell>
    </TableRow>
  ));
}

async function LiveDashboard() {
  const session = await requireLiveSession();

  // A client onboarded by their estate developer has no access to the internal
  // portfolio: their default experience is the client journey. Send them to the
  // portal rather than showing a permission notice on the dashboard.
  if (session.role === "CLIENT") {
    redirect("/portal");
  }

  if (!hasPermission(session, "project:read")) {
    return <AccessNotice scope="the portfolio dashboard" />;
  }

  const { summary, memberCount, attention, recent } = await fetchPortfolio(session);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow="Organisation dashboard"
        title={session.organisation.name}
        description={`Signed in as ${session.userName}. Every figure below is scoped to this organisation.`}
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Projects"
          value={formatNumber(summary.totalProjects)}
          hint={`${summary.openProjects} open`}
        />
        <StatCard
          label="Portfolio budget"
          value={formatCurrency(summary.totalBudget, summary.currency)}
          hint="Across open projects"
        />
        <StatCard
          label="Team members"
          value={formatNumber(memberCount)}
          hint="In this organisation"
        />
        <StatCard
          label="Needs attention"
          value={formatNumber(attention.length)}
          hint="At risk, delayed, or critical"
        />
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Attention"
          title="Projects needing attention"
          description="Projects whose recorded health is at risk, delayed, or critical."
        />
        <Card className="p-0">
          {attention.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No project is currently flagged at risk, delayed, or critical.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Health</TableHeaderCell>
                  <TableHeaderCell>Manager</TableHeaderCell>
                  <TableHeaderCell>Target</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <ProjectRows projects={attention} />
              </TableBody>
            </Table>
          )}
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Portfolio"
          title="Recently updated projects"
          description="The projects with the most recent changes, newest first."
        />
        <Card className="p-0">
          {recent.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No projects yet.{" "}
              <Link href="/projects" className="font-medium text-brand-700 hover:underline">
                Add the first project
              </Link>
              .
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Project</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Health</TableHeaderCell>
                  <TableHeaderCell>Manager</TableHeaderCell>
                  <TableHeaderCell>Target</TableHeaderCell>
                </TableRow>
              </TableHead>
              <TableBody>
                <ProjectRows projects={recent} />
              </TableBody>
            </Table>
          )}
        </Card>
      </section>
    </div>
  );
}
