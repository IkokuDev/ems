import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Card,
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
import { MilestoneStatusPill } from "@/components/status-pill";
import { TimelineChart } from "@/components/timeline-chart";
import { getDelayedTasks, getMilestones, getProject, getTasks, teamMemberName } from "@/demo";
import { formatDate } from "@/lib/format";

export default async function ProjectTimelinePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const project = getProject(projectId);
  if (!project) notFound();

  const milestones = getMilestones(project.id);
  const tasks = getTasks(project.id);
  const delayed = getDelayedTasks(project.id);
  const complete = milestones.filter((milestone) => milestone.status === "complete");
  const totalDelayDays = delayed.reduce((sum, task) => sum + task.delayDays, 0);

  return (
    <div className="flex flex-col gap-8">
      <PageHeader
        eyebrow={`${project.code} · Timeline`}
        title={`${project.name} — schedule`}
        description="Planned dates sit on the baseline. Actual dates, dependencies, and delay reasons show where the programme has moved."
        actions={
          <Link
            href={`/projects/${project.id}`}
            className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-inset ring-slate-300 hover:bg-slate-50"
          >
            Back to project
          </Link>
        }
      />

      <DemoBanner />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Milestones complete"
          value={`${complete.length}/${milestones.length}`}
          hint="Against the baseline"
        />
        <StatCard
          label="Open tasks"
          value={tasks.filter((task) => task.status !== "done").length}
          hint={`${tasks.length} total`}
        />
        <StatCard label="Delayed tasks" value={delayed.length} hint="Behind planned dates" />
        <StatCard
          label="Total delay"
          value={`${totalDelayDays} days`}
          hint={delayed.length > 0 ? "Across delayed tasks" : "No delays recorded"}
        />
      </section>

      <Card>
        <TimelineChart
          project={project}
          milestones={milestones}
          tasks={tasks}
          ownerName={teamMemberName}
        />
      </Card>

      <Card className="p-0">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Milestone schedule</h2>
        </div>
        <Table>
          <TableHead>
            <TableRow>
              <TableHeaderCell>Milestone</TableHeaderCell>
              <TableHeaderCell>Owner</TableHeaderCell>
              <TableHeaderCell>Planned</TableHeaderCell>
              <TableHeaderCell>Actual</TableHeaderCell>
              <TableHeaderCell>Variance</TableHeaderCell>
              <TableHeaderCell>Weight</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {milestones.map((milestone) => {
              const varianceDays = milestone.actualDate
                ? Math.round(
                    (new Date(`${milestone.actualDate}T00:00:00Z`).getTime() -
                      new Date(`${milestone.plannedDate}T00:00:00Z`).getTime()) /
                      86_400_000,
                  )
                : null;
              return (
                <TableRow key={milestone.id}>
                  <TableCell className="font-medium text-slate-800">{milestone.name}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {teamMemberName(milestone.ownerId)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(milestone.plannedDate)}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {milestone.actualDate ? formatDate(milestone.actualDate) : "—"}
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm">
                    {varianceDays === null ? (
                      <span className="text-slate-400">—</span>
                    ) : varianceDays > 0 ? (
                      <span className="text-rose-700">+{varianceDays} days</span>
                    ) : (
                      <span className="text-emerald-700">
                        {varianceDays === 0 ? "On time" : `${varianceDays} days`}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-slate-500">
                    {milestone.weightPercent}%
                  </TableCell>
                  <TableCell>
                    <MilestoneStatusPill status={milestone.status} />
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </Card>

      {delayed.length > 0 ? (
        <Card className="flex flex-col gap-4">
          <h2 className="text-base font-semibold text-slate-900">Delay register</h2>
          <ul className="flex flex-col gap-3">
            {delayed.map((task) => (
              <li
                key={task.id}
                className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-slate-800">{task.name}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{task.delayReason}</p>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {teamMemberName(task.ownerId)} · planned {formatDate(task.plannedEnd)}
                  </p>
                </div>
                <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-800">
                  +{task.delayDays} days
                </span>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
    </div>
  );
}
