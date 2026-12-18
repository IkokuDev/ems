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
import {
  DeadlineBadge,
  MilestoneStatusBadge,
  TaskPriorityBadge,
  TaskStatusBadge,
} from "@/components/live-status";
import { PageHeader } from "@/components/page-header";
import {
  dateOnly,
  fetchMembers,
  fetchProjectSchedule,
  fetchProjectStructure,
  isApiError,
} from "@/lib/api";
import type { TaskRecord } from "@/lib/api";
import { webEnv } from "@/lib/env";
import { formatDate, formatNumber } from "@/lib/format";
import { hasPermission, requireLiveSession } from "@/lib/session";
import {
  CreateMilestoneForm,
  CreateTaskForm,
  DeleteMilestoneButton,
  DeleteTaskButton,
  EditMilestoneForm,
  EditTaskForm,
  TaskDependencyManager,
} from "../../../_live/schedule-forms";
import type { AssigneeOption } from "../../../_live/schedule-forms";

export const metadata = {
  title: "Project schedule — Estate Developer–Client Platform",
};

/**
 * The delivery schedule of one project: its milestones and the tasks that
 * satisfy them. The presentation build has no real schedule records, so this
 * route sends visitors back to the demo dashboard.
 */
export default function ProjectSchedulePage({
  params,
}: {
  params: Promise<{ projectId: string }>;
}) {
  if (webEnv.NEXT_PUBLIC_APP_MODE === "presentation") {
    redirect("/dashboard");
  }

  return <LiveSchedule params={params} />;
}

function dateLine(start: string | null, end: string | null): string {
  const from = dateOnly(start);
  const to = dateOnly(end);
  if (!from && !to) {
    return "No dates recorded";
  }
  return `${from ? formatDate(from) : "—"} → ${to ? formatDate(to) : "—"}`;
}

function taskField(task: TaskRecord): string {
  const parts = [
    task.milestone ? task.milestone.name : null,
    task.phase ? task.phase.name : null,
  ].filter((part): part is string => Boolean(part));
  return parts.length > 0 ? parts.join(" · ") : "Standalone";
}

async function LiveSchedule({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const session = await requireLiveSession();

  if (!hasPermission(session, "project:read")) {
    return <AccessNotice scope="project schedule" />;
  }

  const [schedule, structure] = await Promise.all([
    fetchProjectSchedule(session, projectId).catch((error: unknown) => {
      if (isApiError(error) && error.status === 404) {
        notFound();
      }
      throw error;
    }),
    fetchProjectStructure(session, projectId),
  ]);

  const canUpdate = hasPermission(session, "project:update");
  const canReadMembers = hasPermission(session, "member:read");

  const assignees: AssigneeOption[] = canReadMembers
    ? (await fetchMembers(session)).members.map((member) => ({
        id: member.user.id,
        label: member.user.name ?? member.user.email,
      }))
    : [];

  const { phases } = structure.structure;
  const { milestones, tasks } = schedule.schedule;

  const milestonesComplete = milestones.filter(
    (milestone) => milestone.status === "COMPLETE",
  ).length;
  const tasksDone = tasks.filter((task) => task.status === "DONE").length;

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href={`/projects/${projectId}`}
          className="text-sm font-medium text-brand-700 hover:underline"
        >
          ← Back to project
        </Link>
      </div>

      <PageHeader
        eyebrow="Delivery schedule"
        title="Milestones and tasks"
        description="The dated goals of this project and the work that satisfies them. Each record belongs to this project and is visible only inside your organisation."
      />

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Milestones" value={formatNumber(milestones.length)} hint="Dated goals" />
        <StatCard label="Complete" value={formatNumber(milestonesComplete)} hint="Milestones met" />
        <StatCard label="Tasks" value={formatNumber(tasks.length)} hint="Work items" />
        <StatCard label="Done" value={formatNumber(tasksDone)} hint="Tasks finished" />
      </section>

      {canUpdate ? <CreateMilestoneForm projectId={projectId} phases={phases} /> : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Milestones"
          title="Project milestones"
          description="Dated goals that mark a project's progress. A milestone may be weighted as a share of the whole project."
        />

        <Card className="p-0">
          {milestones.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No milestones have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Milestone</TableHeaderCell>
                  <TableHeaderCell>Phase</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Planned</TableHeaderCell>
                  <TableHeaderCell>Weight</TableHeaderCell>
                  <TableHeaderCell>Tasks</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {milestones.map((milestone) => (
                  <Fragment key={milestone.id}>
                    <TableRow>
                      <TableCell className="font-medium text-slate-800">{milestone.name}</TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {milestone.phase?.name ?? "—"}
                      </TableCell>
                      <TableCell>
                        <MilestoneStatusBadge status={milestone.status} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {milestone.plannedDate ? formatDate(milestone.plannedDate) : "—"}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {milestone.weightPercent === null ? "—" : `${milestone.weightPercent}%`}
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {formatNumber(milestone._count.tasks)}
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeleteMilestoneButton
                            projectId={projectId}
                            milestoneId={milestone.id}
                            milestoneName={milestone.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={7}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {milestone.name}
                            </summary>
                            <div className="mt-3">
                              <EditMilestoneForm
                                projectId={projectId}
                                milestone={milestone}
                                phases={phases}
                              />
                            </div>
                          </details>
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

      {canUpdate ? (
        <CreateTaskForm
          projectId={projectId}
          phases={phases}
          milestones={milestones}
          assignees={assignees}
        />
      ) : null}

      <section className="flex flex-col gap-4">
        <SectionHeading
          eyebrow="Tasks"
          title="Work items"
          description="The work that satisfies the milestones, optionally assigned to an organisation member."
        />

        <Card className="p-0">
          {tasks.length === 0 ? (
            <p className="px-5 py-6 text-sm text-slate-500">
              No tasks have been recorded for this project.
            </p>
          ) : (
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeaderCell>Task</TableHeaderCell>
                  <TableHeaderCell>Milestone</TableHeaderCell>
                  <TableHeaderCell>Assignee</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                  <TableHeaderCell>Priority</TableHeaderCell>
                  <TableHeaderCell>Progress</TableHeaderCell>
                  <TableHeaderCell>Schedule</TableHeaderCell>
                  <TableHeaderCell>Deadline</TableHeaderCell>
                  {canUpdate ? <TableHeaderCell>Actions</TableHeaderCell> : null}
                </TableRow>
              </TableHead>
              <TableBody>
                {tasks.map((task) => (
                  <Fragment key={task.id}>
                    <TableRow>
                      <TableCell className="font-medium text-slate-800">{task.name}</TableCell>
                      <TableCell className="text-sm text-slate-600">{taskField(task)}</TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {task.assignee ? (task.assignee.name ?? task.assignee.email) : "Unassigned"}
                      </TableCell>
                      <TableCell>
                        <TaskStatusBadge status={task.status} />
                      </TableCell>
                      <TableCell>
                        <TaskPriorityBadge priority={task.priority} />
                      </TableCell>
                      <TableCell className="text-sm text-slate-600">
                        {task.progressPercent}%
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-sm text-slate-600">
                        {dateLine(task.plannedStart, task.plannedEnd)}
                      </TableCell>
                      <TableCell>
                        <DeadlineBadge state={task.deadline.state} />
                      </TableCell>
                      {canUpdate ? (
                        <TableCell className="text-right">
                          <DeleteTaskButton
                            projectId={projectId}
                            taskId={task.id}
                            taskName={task.name}
                          />
                        </TableCell>
                      ) : null}
                    </TableRow>

                    {canUpdate ? (
                      <TableRow className="bg-slate-50/70">
                        <TableCell colSpan={9}>
                          <details>
                            <summary className="cursor-pointer text-xs font-medium text-slate-600">
                              Edit {task.name}
                            </summary>
                            <div className="mt-3 flex flex-col gap-6">
                              <EditTaskForm
                                projectId={projectId}
                                task={task}
                                phases={phases}
                                milestones={milestones}
                                assignees={assignees}
                              />
                              <TaskDependencyManager
                                projectId={projectId}
                                task={task}
                                tasks={tasks}
                              />
                            </div>
                          </details>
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
    </div>
  );
}
