"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { MILESTONE_STATUSES, TASK_PRIORITIES, TASK_STATUSES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { MILESTONE_STATUS_LABELS, TASK_PRIORITY_LABELS, TASK_STATUS_LABELS } from "@/lib/labels";
import type { MilestoneRecord, PhaseRecord, TaskRecord } from "@/lib/api";
import { dateOnly } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  addTaskDependencyAction,
  createMilestoneAction,
  createTaskAction,
  deleteMilestoneAction,
  deleteTaskAction,
  removeTaskDependencyAction,
  updateMilestoneAction,
  updateTaskAction,
} from "./actions";

/**
 * Delivery-schedule forms: milestones and the tasks that satisfy them.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Hiding a control
 * here is a convenience, never the guard.
 */

/** Someone a task may be assigned to; the API only accepts organisation members. */
export interface AssigneeOption {
  id: string;
  label: string;
}

/* ------------------------------------------------------------------ */
/* Shared controls                                                     */
/* ------------------------------------------------------------------ */

function SelectOptions<T extends string>({
  values,
  labels,
  selected,
}: {
  values: readonly T[];
  labels: Record<T, string>;
  selected?: T;
}) {
  return (
    <>
      {values.map((value) => (
        <option key={value} value={value}>
          {labels[value]}
        </option>
      ))}
      {selected && !values.includes(selected) ? (
        <option value={selected}>{labels[selected]}</option>
      ) : null}
    </>
  );
}

function PhaseSelect({
  phases,
  selected,
  id,
}: {
  phases: PhaseRecord[];
  selected?: string | null;
  id: string;
}) {
  return (
    <select id={id} name="projectPhaseId" defaultValue={selected ?? ""} className={selectClass}>
      <option value="">Not assigned</option>
      {phases.map((phase) => (
        <option key={phase.id} value={phase.id}>
          {phase.name}
        </option>
      ))}
    </select>
  );
}

/* ------------------------------------------------------------------ */
/* Milestones                                                          */
/* ------------------------------------------------------------------ */

function MilestoneFields({
  milestone,
  phases,
}: {
  milestone?: MilestoneRecord;
  phases: PhaseRecord[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Milestone name" htmlFor="milestone-name" className="sm:col-span-2">
        <input
          id="milestone-name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={milestone?.name ?? ""}
          className={inputClass}
          placeholder="Block A reaches roof level"
        />
      </Field>

      <Field
        label="Phase"
        htmlFor="milestone-phase"
        hint="A milestone may stand outside any phase."
      >
        <PhaseSelect id="milestone-phase" phases={phases} selected={milestone?.projectPhaseId} />
      </Field>

      <Field label="Status" htmlFor="milestone-status">
        <select
          id="milestone-status"
          name="status"
          defaultValue={milestone?.status ?? "NOT_STARTED"}
          className={selectClass}
        >
          <SelectOptions
            values={MILESTONE_STATUSES}
            labels={MILESTONE_STATUS_LABELS}
            selected={milestone?.status}
          />
        </select>
      </Field>

      <Field label="Planned date" htmlFor="milestone-planned">
        <input
          id="milestone-planned"
          name="plannedDate"
          type="date"
          defaultValue={dateOnly(milestone?.plannedDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Originally committed"
        htmlFor="milestone-original"
        hint="Kept beside the planned date when a commitment is revised."
      >
        <input
          id="milestone-original"
          name="originalPlannedDate"
          type="date"
          defaultValue={dateOnly(milestone?.originalPlannedDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Actual date" htmlFor="milestone-actual">
        <input
          id="milestone-actual"
          name="actualDate"
          type="date"
          defaultValue={dateOnly(milestone?.actualDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Weight (%)" htmlFor="milestone-weight" hint="Share of the project, 0–100.">
        <input
          id="milestone-weight"
          name="weightPercent"
          type="number"
          min={0}
          max={100}
          step={1}
          defaultValue={milestone?.weightPercent ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Sequence" htmlFor="milestone-sequence" hint="Order the milestones are met in.">
        <input
          id="milestone-sequence"
          name="sequence"
          type="number"
          min={1}
          step={1}
          defaultValue={milestone?.sequence ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Description" htmlFor="milestone-description" className="sm:col-span-2">
        <textarea
          id="milestone-description"
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={milestone?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="flex flex-col gap-1.5 sm:col-span-2">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            name="clientVisible"
            defaultChecked={milestone?.clientVisible ?? false}
            className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
          />
          Publish this milestone to the client portal
        </label>
        <p className="text-xs text-slate-500">
          Client-visible milestones appear in the portal with their delay history.
        </p>
      </div>
    </div>
  );
}

export function CreateMilestoneForm({
  projectId,
  phases,
}: {
  projectId: string;
  phases: PhaseRecord[];
}) {
  const [state, formAction, pending] = useActionState(createMilestoneAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add a milestone
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <MilestoneFields phases={phases} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add milestone"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditMilestoneForm({
  projectId,
  milestone,
  phases,
}: {
  projectId: string;
  milestone: MilestoneRecord;
  phases: PhaseRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateMilestoneAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="milestoneId" value={milestone.id} />
      <MilestoneFields milestone={milestone} phases={phases} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save milestone"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteMilestoneButton({
  projectId,
  milestoneId,
  milestoneName,
}: {
  projectId: string;
  milestoneId: string;
  milestoneName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteMilestoneAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="milestoneId" value={milestoneId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${milestoneName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Tasks                                                               */
/* ------------------------------------------------------------------ */

function TaskFields({
  task,
  phases,
  milestones,
  assignees,
}: {
  task?: TaskRecord;
  phases: PhaseRecord[];
  milestones: MilestoneRecord[];
  assignees: AssigneeOption[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Task name" htmlFor="task-name" className="sm:col-span-2">
        <input
          id="task-name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={task?.name ?? ""}
          className={inputClass}
          placeholder="Install roof trusses"
        />
      </Field>

      <Field label="Milestone" htmlFor="task-milestone" hint="The goal this task works towards.">
        <select
          id="task-milestone"
          name="milestoneId"
          defaultValue={task?.milestoneId ?? ""}
          className={selectClass}
        >
          <option value="">No milestone</option>
          {milestones.map((milestone) => (
            <option key={milestone.id} value={milestone.id}>
              {milestone.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Phase" htmlFor="task-phase" hint="Optional; independent of the milestone.">
        <PhaseSelect id="task-phase" phases={phases} selected={task?.projectPhaseId} />
      </Field>

      <Field
        label="Assignee"
        htmlFor="task-assignee"
        hint="Only organisation members can be assigned."
      >
        <select
          id="task-assignee"
          name="assigneeUserId"
          defaultValue={task?.assigneeUserId ?? ""}
          className={selectClass}
        >
          <option value="">Unassigned</option>
          {assignees.map((assignee) => (
            <option key={assignee.id} value={assignee.id}>
              {assignee.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Status" htmlFor="task-status">
        <select
          id="task-status"
          name="status"
          defaultValue={task?.status ?? "TODO"}
          className={selectClass}
        >
          <SelectOptions
            values={TASK_STATUSES}
            labels={TASK_STATUS_LABELS}
            selected={task?.status}
          />
        </select>
      </Field>

      <Field label="Priority" htmlFor="task-priority">
        <select
          id="task-priority"
          name="priority"
          defaultValue={task?.priority ?? "MEDIUM"}
          className={selectClass}
        >
          <SelectOptions
            values={TASK_PRIORITIES}
            labels={TASK_PRIORITY_LABELS}
            selected={task?.priority}
          />
        </select>
      </Field>

      <Field label="Progress (%)" htmlFor="task-progress">
        <input
          id="task-progress"
          name="progressPercent"
          type="number"
          min={0}
          max={100}
          step={1}
          defaultValue={task?.progressPercent ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Planned start" htmlFor="task-planned-start">
        <input
          id="task-planned-start"
          name="plannedStart"
          type="date"
          defaultValue={dateOnly(task?.plannedStart) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Planned end" htmlFor="task-planned-end">
        <input
          id="task-planned-end"
          name="plannedEnd"
          type="date"
          defaultValue={dateOnly(task?.plannedEnd) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Actual start" htmlFor="task-actual-start">
        <input
          id="task-actual-start"
          name="actualStart"
          type="date"
          defaultValue={dateOnly(task?.actualStart) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Actual end" htmlFor="task-actual-end">
        <input
          id="task-actual-end"
          name="actualEnd"
          type="date"
          defaultValue={dateOnly(task?.actualEnd) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Description" htmlFor="task-description" className="sm:col-span-2">
        <textarea
          id="task-description"
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={task?.description ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateTaskForm({
  projectId,
  phases,
  milestones,
  assignees,
}: {
  projectId: string;
  phases: PhaseRecord[];
  milestones: MilestoneRecord[];
  assignees: AssigneeOption[];
}) {
  const [state, formAction, pending] = useActionState(createTaskAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">Add a task</summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <TaskFields phases={phases} milestones={milestones} assignees={assignees} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add task"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditTaskForm({
  projectId,
  task,
  phases,
  milestones,
  assignees,
}: {
  projectId: string;
  task: TaskRecord;
  phases: PhaseRecord[];
  milestones: MilestoneRecord[];
  assignees: AssigneeOption[];
}) {
  const [state, formAction, pending] = useActionState(updateTaskAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="taskId" value={task.id} />
      <TaskFields task={task} phases={phases} milestones={milestones} assignees={assignees} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save task"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteTaskButton({
  projectId,
  taskId,
  taskName,
}: {
  projectId: string;
  taskId: string;
  taskName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteTaskAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="taskId" value={taskId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${taskName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Task dependencies                                                   */
/* ------------------------------------------------------------------ */

function RemoveDependencyButton({
  projectId,
  taskId,
  dependsOnTaskId,
  name,
}: {
  projectId: string;
  taskId: string;
  dependsOnTaskId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(
    removeTaskDependencyAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="taskId" value={taskId} />
      <input type="hidden" name="dependsOnTaskId" value={dependsOnTaskId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Stop waiting on ${name}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/**
 * Shows a task's prerequisites and lets an editor add or remove them. The API
 * rejects a link that would point at another project's task or close a loop, so
 * this form only narrows the candidate list; it is not the guard.
 */
export function TaskDependencyManager({
  projectId,
  task,
  tasks,
}: {
  projectId: string;
  task: TaskRecord;
  tasks: TaskRecord[];
}) {
  const [addState, addAction, addPending] = useActionState(
    addTaskDependencyAction,
    EMPTY_ACTION_STATE,
  );

  const linked = new Set(task.dependencies.map((dependency) => dependency.dependsOnTaskId));
  const candidates = tasks.filter(
    (candidate) => candidate.id !== task.id && !linked.has(candidate.id),
  );

  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Waits on ({task.dependencies.length})
        </p>
        {task.dependencies.length === 0 ? (
          <p className="mt-1 text-xs text-slate-500">This task has no prerequisites.</p>
        ) : (
          <ul className="mt-1 flex flex-col gap-1">
            {task.dependencies.map((dependency) => (
              <li
                key={dependency.id}
                className="flex items-center justify-between gap-3 text-xs text-slate-600"
              >
                <span>
                  <span className="font-medium text-slate-800">
                    {dependency.dependsOnTask.name}
                  </span>
                </span>
                <RemoveDependencyButton
                  projectId={projectId}
                  taskId={task.id}
                  dependsOnTaskId={dependency.dependsOnTaskId}
                  name={dependency.dependsOnTask.name}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <form action={addAction} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="taskId" value={task.id} />
        <label className="flex flex-col gap-1 text-xs font-medium text-slate-600">
          Add prerequisite
          <select name="dependsOnTaskId" defaultValue="" className={selectClass}>
            <option value="">Choose a task…</option>
            {candidates.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                {candidate.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" disabled={addPending || candidates.length === 0}>
          {addPending ? "Adding…" : "Add"}
        </Button>
      </form>

      <FormMessage error={addState.error} success={addState.success} />
    </div>
  );
}
