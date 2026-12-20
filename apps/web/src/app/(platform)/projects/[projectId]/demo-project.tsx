import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Badge,
  Card,
  ProgressBar,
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
import {
  DelayPill,
  MilestoneStatusPill,
  ProjectHealthPill,
  ProjectStatusPill,
  TaskStatusPill,
} from "@/components/status-pill";
import {
  getClients,
  getMilestones,
  getNextMilestone,
  getProgressUpdates,
  getProject,
  getReports,
  getTasks,
  getTeamMember,
  teamMemberName,
} from "@/demo";
import { formatCurrency, formatDate } from "@/lib/format";

/** The presentation build's project detail, rendered from fictional demo data. */
export async function DemoProjectDetail({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const project = getProject(projectId);
  if (!project) notFound();

  const milestones = getMilestones(project.id);
  const tasks = getTasks(project.id);
  const team = project.teamIds
    .map((memberId) => getTeamMember(memberId))
    .filter((member) => member !== undefined);
  const clients = getClients(project.id);
  const updates = getProgressUpdates(project.id).slice(0, 3);
  const reports = getReports(project.id).slice(0, 4);
  const nextMilestone = getNextMilestone(project.id);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={`${project.code} · ${project.location.city}, ${project.location.region}`}
        title={project.name}
        description={project.summary}
        actions={
          <>
            <Link
              href={`/projects/${project.id}/timeline`}
              className="inline-flex items-center rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Open timeline
            </Link>
            <Link
              href={`/projects/${project.id}/client-relations`}
              className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              Client journey
            </Link>
            <Link
              href="/projects"
              className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
            >
              Back to portfolio
            </Link>
          </>
        }
      />

      <DemoBanner />

      <div className="flex flex-wrap items-center gap-2">
        <ProjectStatusPill status={project.status} />
        <ProjectHealthPill health={project.health} />
        <Badge tone="neutral">{project.unitCount} units</Badge>
        <span className="text-xs text-slate-500">
          {formatDate(project.startDate)} → {formatDate(project.targetCompletion)}
        </span>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Budget" value={formatCurrency(project.budget)} hint="Approved" />
        <StatCard label="Committed" value={formatCurrency(project.committed)} hint="Awarded" />
        <StatCard label="Spent" value={formatCurrency(project.spent)} hint="Certified" />
        <StatCard
          label="Forecast to complete"
          value={formatCurrency(project.forecastToComplete)}
          hint={project.forecastToComplete > project.budget ? "Above budget" : "Within budget"}
        />
        <StatCard label="Units" value={project.unitCount} hint="Recorded units" />
        <StatCard
          label="Next milestone"
          value={nextMilestone ? `${nextMilestone.weightPercent}%` : "—"}
          hint={nextMilestone ? nextMilestone.name : "All complete"}
        />
      </section>

      <Card className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Physical progress</h2>
          <span className="text-sm tabular-nums text-slate-500">{project.progressPercent}%</span>
        </div>
        <ProgressBar
          value={project.progressPercent}
          tone={project.health === "delayed" ? "danger" : "brand"}
        />
        <p className="text-xs text-slate-500">
          Project manager: {teamMemberName(project.managerId)} · {team.length} team members assigned
          · Location {project.location.coordinates.lat}, {project.location.coordinates.lng}
        </p>
      </Card>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="p-0">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Milestones</h2>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Milestone</TableHeaderCell>
                <TableHeaderCell>Planned</TableHeaderCell>
                <TableHeaderCell>Actual</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {milestones.map((milestone) => (
                <TableRow key={milestone.id}>
                  <TableCell className="font-medium text-slate-800">{milestone.name}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(milestone.plannedDate)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {milestone.actualDate ? formatDate(milestone.actualDate) : "—"}
                  </TableCell>
                  <TableCell>
                    <MilestoneStatusPill status={milestone.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>

        <Card className="p-0">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">Team and responsibility</h2>
          </div>
          <Table>
            <TableHead>
              <TableRow>
                <TableHeaderCell>Name</TableHeaderCell>
                <TableHeaderCell>Role</TableHeaderCell>
                <TableHeaderCell>Responsibility</TableHeaderCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {team.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium text-slate-800">{member.name}</TableCell>
                  <TableCell className="text-xs text-slate-500">{member.jobTitle}</TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {member.responsibilities[0] ?? member.department}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </section>

      <Card className="p-0">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">
            Tasks, dependencies, and delays
          </h2>
          <span className="text-xs text-slate-500">
            {tasks.filter((task) => task.delayDays > 0).length} delayed of {tasks.length}
          </span>
        </div>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Task</TableHeaderCell>
              <TableHeaderCell>Owner</TableHeaderCell>
              <TableHeaderCell>Planned window</TableHeaderCell>
              <TableHeaderCell>Depends on</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Schedule</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {tasks.map((task) => {
              const dependencies = task.dependsOn
                .map((dependencyId) => tasks.find((item) => item.id === dependencyId)?.name)
                .filter((name) => name !== undefined);
              return (
                <TableRow key={task.id}>
                  <TableCell className="font-medium text-slate-800">
                    {task.name}
                    {task.delayReason ? (
                      <span className="mt-1 block text-xs font-normal text-slate-500">
                        {task.delayReason}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {teamMemberName(task.ownerId)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-xs text-slate-500">
                    {formatDate(task.plannedStart)} → {formatDate(task.plannedEnd)}
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {dependencies.length > 0 ? dependencies.join(", ") : "—"}
                  </TableCell>
                  <TableCell>
                    <TaskStatusPill status={task.status} />
                  </TableCell>
                  <TableCell>
                    <DelayPill days={task.delayDays} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      <section className="grid gap-6 lg:grid-cols-2">
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Client and stakeholder access</h2>
          {clients.length > 0 ? (
            <ul className="flex flex-col gap-3">
              {clients.map((client) => (
                <li
                  key={client.id}
                  className="flex items-center justify-between border-b border-slate-100 pb-3 text-sm last:border-0 last:pb-0"
                >
                  <div>
                    <p className="font-medium text-slate-800">{client.name}</p>
                    <p className="text-xs text-slate-500">
                      {client.relationship} · access granted {formatDate(client.accessGrantedOn)}
                    </p>
                  </div>
                  <Badge tone={client.invitationStatus === "active" ? "success" : "warning"}>
                    {client.invitationStatus === "active" ? "Active" : "Invited"}
                  </Badge>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-500">
              No clients are associated with this project yet.
            </p>
          )}
          <Link href="/portal" className="text-sm font-medium text-brand-700 hover:underline">
            Open client portal preview →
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
                  {report.periodLabel} · prepared by {teamMemberName(report.preparedById)}
                </p>
              </li>
            ))}
          </ul>
          <Link href="/reports" className="text-sm font-medium text-brand-700 hover:underline">
            Open reports view →
          </Link>
        </Card>
      </section>

      <section className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Recent site progress</h2>
          <Link href="/progress" className="text-sm font-medium text-brand-700 hover:underline">
            All progress updates →
          </Link>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {updates.map((update) => (
            <Card key={update.id} className="flex flex-col gap-3">
              <p className="text-sm font-semibold text-slate-900">{update.title}</p>
              <p className="text-xs text-slate-500">
                {formatDate(update.date)} · {update.weather} · {update.workforceOnSite} on site
              </p>
              <p className="text-sm text-slate-600">{update.summary}</p>
              {update.sharedWithClient ? <Badge tone="success">Client visible</Badge> : null}
            </Card>
          ))}
        </div>
      </section>
    </div>
  );
}
