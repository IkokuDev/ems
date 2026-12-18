import type { Milestone, Project, Task } from "@/demo";
import { ProgressBar, cn } from "@ems/ui";
import { daysBetween, formatDateShort } from "@/lib/format";

export type TimelineChartProps = {
  project: Project;
  milestones: Milestone[];
  tasks: Task[];
  ownerName: (ownerId: string) => string;
};

function percentBetween(date: string, start: string, end: string): number {
  const total = daysBetween(start, end);
  if (total <= 0) return 0;
  const offset = daysBetween(start, date);
  return Math.max(0, Math.min(100, (offset / total) * 100));
}

/**
 * A lightweight schedule view: every task is plotted as a bar across the
 * project duration, with milestones marked on the same axis. Rendering only —
 * no scheduling logic lives in the web application.
 */
export function TimelineChart({ project, milestones, tasks, ownerName }: TimelineChartProps) {
  const sortedMilestones = [...milestones].sort((a, b) =>
    a.plannedDate.localeCompare(b.plannedDate),
  );
  const rows = [...tasks].sort((a, b) => a.plannedStart.localeCompare(b.plannedStart));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-6 rounded-full bg-brand-300" aria-hidden="true" /> Planned
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-6 rounded-full bg-emerald-400" aria-hidden="true" /> Completed
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-6 rounded-full bg-rose-400" aria-hidden="true" /> Delayed
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3 w-0.5 bg-slate-400" aria-hidden="true" /> Milestone
        </span>
        <span className="ml-auto">
          {formatDateShort(project.startDate)} — {formatDateShort(project.targetCompletion)}
        </span>
      </div>

      <div className="overflow-x-auto">
        <div className="min-w-[42rem]">
          <div className="relative border-l border-slate-200 pl-4">
            {sortedMilestones.map((milestone) => {
              const position = percentBetween(
                milestone.plannedDate,
                project.startDate,
                project.targetCompletion,
              );
              return (
                <div key={milestone.id} className="relative flex items-center gap-3 py-1.5">
                  <span
                    aria-hidden="true"
                    className="absolute -left-4 h-3 w-0.5 bg-slate-400"
                    style={{ left: `-0.28rem` }}
                  />
                  <span className="w-6 shrink-0 text-[0.6875rem] tabular-nums text-slate-400">
                    {position.toFixed(0)}%
                  </span>
                  <span className="w-56 shrink-0 truncate text-xs font-medium text-slate-700">
                    {milestone.name}
                  </span>
                  <span className="relative h-1.5 flex-1 rounded-full bg-slate-100">
                    <span
                      className={cn(
                        "absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-sm",
                        milestone.status === "complete"
                          ? "bg-emerald-500"
                          : milestone.status === "delayed"
                            ? "bg-rose-500"
                            : milestone.status === "at_risk"
                              ? "bg-amber-500"
                              : "bg-slate-400",
                      )}
                      style={{ left: `${position}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-[0.6875rem] text-slate-500">
                    {formatDateShort(milestone.plannedDate)}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col gap-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Tasks and dependencies
            </p>
            {rows.map((task) => {
              const start = percentBetween(
                task.plannedStart,
                project.startDate,
                project.targetCompletion,
              );
              const end = percentBetween(
                task.plannedEnd,
                project.startDate,
                project.targetCompletion,
              );
              const width = Math.max(1.5, end - start);
              const delayed = task.delayDays > 0;
              return (
                <div key={task.id} className="flex items-center gap-3">
                  <span className="w-80 shrink-0 truncate text-xs text-slate-700" title={task.name}>
                    {task.name}
                    <span className="ml-2 text-slate-400">{ownerName(task.ownerId)}</span>
                  </span>
                  <span className="relative h-4 flex-1 rounded bg-slate-50">
                    <span
                      className={cn(
                        "absolute top-1/2 h-2.5 -translate-y-1/2 rounded-full",
                        task.status === "done"
                          ? "bg-emerald-400"
                          : delayed
                            ? "bg-rose-400"
                            : task.status === "blocked"
                              ? "bg-amber-400"
                              : "bg-brand-300",
                      )}
                      style={{ left: `${start}%`, width: `${width}%` }}
                    />
                  </span>
                  <span className="w-20 shrink-0 text-right text-[0.6875rem] tabular-nums text-slate-500">
                    {delayed ? `+${task.delayDays}d` : "on time"}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ProgressBar value={project.progressPercent} label="Overall physical progress" tone="brand" />
    </div>
  );
}
