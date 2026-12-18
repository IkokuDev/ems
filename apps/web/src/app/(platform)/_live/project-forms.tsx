"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { PROJECT_HEALTHS, PROJECT_STATUSES, PROJECT_TYPES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  PROJECT_HEALTH_LABELS,
  PROJECT_ROLE_LABELS,
  PROJECT_STATUS_LABELS,
  PROJECT_TYPE_LABELS,
} from "@/lib/labels";
import type { MemberRecord, ProjectRecord, ProjectTeamMember } from "@/lib/api";
import { dateOnly, decimalToNumber } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  archiveProjectAction,
  assignProjectMemberAction,
  createProjectAction,
  removeProjectMemberAction,
  updateProjectAction,
} from "./actions";
import { PROJECT_ROLES } from "@ems/domain";

/**
 * Project forms. Location fields live on the project record in this phase, so
 * they are edited on the same form that carries the schedule and budget.
 */

function ProjectFields({
  project,
  members,
  currency,
}: {
  project?: ProjectRecord;
  members: MemberRecord[];
  currency: string;
}) {
  const start = dateOnly(project?.startDate);
  const target = dateOnly(project?.targetCompletionDate);
  const actual = dateOnly(project?.actualCompletionDate);

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Project name" htmlFor="name" className="sm:col-span-2">
        <input
          id="name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={project?.name ?? ""}
          className={inputClass}
          placeholder="Lekki Phase 2 Residences"
        />
      </Field>

      <Field label="Internal code" htmlFor="code" hint="Optional reference your team uses.">
        <input
          id="code"
          name="code"
          maxLength={40}
          defaultValue={project?.code ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Type" htmlFor="type">
        <select
          id="type"
          name="type"
          defaultValue={project?.type ?? "RESIDENTIAL"}
          className={selectClass}
        >
          {PROJECT_TYPES.map((type) => (
            <option key={type} value={type}>
              {PROJECT_TYPE_LABELS[type]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Status" htmlFor="status">
        <select
          id="status"
          name="status"
          defaultValue={project?.status ?? "PLANNING"}
          className={selectClass}
        >
          {PROJECT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {PROJECT_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Health" htmlFor="health">
        <select
          id="health"
          name="health"
          defaultValue={project?.health ?? "ON_TRACK"}
          className={selectClass}
        >
          {PROJECT_HEALTHS.map((health) => (
            <option key={health} value={health}>
              {PROJECT_HEALTH_LABELS[health]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Description" htmlFor="description" className="sm:col-span-2">
        <textarea
          id="description"
          name="description"
          rows={3}
          maxLength={2000}
          defaultValue={project?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Address" htmlFor="addressLine" className="sm:col-span-2">
        <input
          id="addressLine"
          name="addressLine"
          maxLength={200}
          defaultValue={project?.addressLine ?? ""}
          className={inputClass}
          placeholder="Plot 12, Admiralty Way"
        />
      </Field>

      <Field label="City" htmlFor="city">
        <input
          id="city"
          name="city"
          maxLength={120}
          defaultValue={project?.city ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Region or state" htmlFor="region">
        <input
          id="region"
          name="region"
          maxLength={120}
          defaultValue={project?.region ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Country" htmlFor="country">
        <input
          id="country"
          name="country"
          maxLength={120}
          defaultValue={project?.country ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Latitude"
        htmlFor="latitude"
        hint="Latitude and longitude are stored together, or not at all."
      >
        <input
          id="latitude"
          name="latitude"
          type="number"
          step="any"
          min={-90}
          max={90}
          defaultValue={decimalToNumber(project?.latitude) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Longitude" htmlFor="longitude">
        <input
          id="longitude"
          name="longitude"
          type="number"
          step="any"
          min={-180}
          max={180}
          defaultValue={decimalToNumber(project?.longitude) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Budget" htmlFor="budgetAmount">
        <input
          id="budgetAmount"
          name="budgetAmount"
          type="number"
          step="0.01"
          min={0}
          defaultValue={decimalToNumber(project?.budgetAmount) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Currency" htmlFor="currency" hint="Three-letter ISO code.">
        <input
          id="currency"
          name="currency"
          maxLength={3}
          minLength={3}
          defaultValue={project?.currency ?? currency}
          className={inputClass}
        />
      </Field>

      <Field label="Start date" htmlFor="startDate">
        <input
          id="startDate"
          name="startDate"
          type="date"
          defaultValue={start ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Target completion" htmlFor="targetCompletionDate">
        <input
          id="targetCompletionDate"
          name="targetCompletionDate"
          type="date"
          defaultValue={target ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Actual completion" htmlFor="actualCompletionDate">
        <input
          id="actualCompletionDate"
          name="actualCompletionDate"
          type="date"
          defaultValue={actual ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Project manager" htmlFor="managerUserId">
        <select
          id="managerUserId"
          name="managerUserId"
          defaultValue={project?.managerUserId ?? ""}
          className={selectClass}
        >
          <option value="">Not assigned</option>
          {members.map((member) => (
            <option key={member.user.id} value={member.user.id}>
              {member.user.name ?? member.user.email}
            </option>
          ))}
        </select>
      </Field>
    </div>
  );
}

export function CreateProjectForm({
  members,
  currency,
}: {
  members: MemberRecord[];
  currency: string;
}) {
  const [state, formAction, pending] = useActionState(createProjectAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add a project
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <ProjectFields members={members} currency={currency} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create project"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditProjectForm({
  project,
  members,
}: {
  project: ProjectRecord;
  members: MemberRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateProjectAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={project.id} />
      <ProjectFields project={project} members={members} currency={project.currency} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save project"}
        </Button>
      </div>
    </form>
  );
}

export function ArchiveProjectButton({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const [state, formAction, pending] = useActionState(archiveProjectAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col items-start gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <Button type="submit" variant="ghost" disabled={pending}>
        {pending ? "Archiving…" : `Archive “${projectName}”`}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function AssignProjectMemberForm({
  projectId,
  candidates,
}: {
  projectId: string;
  candidates: { userId: string; label: string }[];
}) {
  const [state, formAction, pending] = useActionState(
    assignProjectMemberAction,
    EMPTY_ACTION_STATE,
  );

  if (candidates.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        Everyone in the organisation is already on this project.
      </p>
    );
  }

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="projectId" value={projectId} />

      <Field label="Team member" htmlFor="team-user" className="sm:w-64">
        <select id="team-user" name="userId" required className={selectClass}>
          {candidates.map((candidate) => (
            <option key={candidate.userId} value={candidate.userId}>
              {candidate.label}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Project role" htmlFor="team-role" className="sm:w-52">
        <select id="team-role" name="projectRole" className={selectClass}>
          {PROJECT_ROLES.map((role) => (
            <option key={role} value={role}>
              {PROJECT_ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      </Field>

      <label className="flex items-center gap-2 pb-2 text-sm text-slate-700">
        <input type="checkbox" name="isPrimary" className="h-4 w-4 rounded border-slate-300" />
        Primary contact
      </label>

      <div className="pb-1">
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add to project"}
        </Button>
      </div>

      <div className="sm:col-span-3">
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}

export function RemoveProjectMemberButton({ member }: { member: ProjectTeamMember }) {
  const [state, formAction, pending] = useActionState(
    removeProjectMemberAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={member.projectId} />
      <input type="hidden" name="membershipId" value={member.id} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
