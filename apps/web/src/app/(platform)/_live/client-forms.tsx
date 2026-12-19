"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { STAKEHOLDER_RELATIONSHIPS } from "@ems/domain";
import type { MemberRecord, StakeholderRecord } from "@/lib/api";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { STAKEHOLDER_RELATIONSHIP_LABELS } from "@/lib/labels";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createStakeholderAction,
  deleteStakeholderAction,
  grantStakeholderAccessAction,
  revokeStakeholderAccessAction,
  updateStakeholderAction,
} from "./actions";

/**
 * Client-register forms.
 *
 * A relationship records who someone is to a development; portal access is a
 * separate, explicit grant that links a member account. These forms only hide
 * what the viewer's role cannot do — the API re-checks every request.
 */

export interface StakeholderProjectOption {
  id: string;
  name: string;
  code: string | null;
}

function RelationshipOptions() {
  return (
    <>
      {STAKEHOLDER_RELATIONSHIPS.map((relationship) => (
        <option key={relationship} value={relationship}>
          {STAKEHOLDER_RELATIONSHIP_LABELS[relationship]}
        </option>
      ))}
    </>
  );
}

export function AddStakeholderForm({ projects }: { projects: StakeholderProjectOption[] }) {
  const [state, formAction, pending] = useActionState(createStakeholderAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Project" htmlFor="client-project">
          <select id="client-project" name="projectId" required className={selectClass}>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.code ? `${project.code} · ${project.name}` : project.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Full name" htmlFor="client-name">
          <input
            id="client-name"
            name="name"
            required
            maxLength={160}
            className={inputClass}
            placeholder="Ada Lovelace"
          />
        </Field>

        <Field label="Email address" htmlFor="client-email">
          <input
            id="client-email"
            name="email"
            type="email"
            required
            maxLength={200}
            className={inputClass}
            placeholder="ada.lovelace@example.com"
          />
        </Field>

        <Field label="Relationship" htmlFor="client-relationship">
          <select
            id="client-relationship"
            name="relationship"
            defaultValue="HOMEOWNER"
            className={selectClass}
          >
            <RelationshipOptions />
          </select>
        </Field>

        <Field label="Phone" htmlFor="client-phone" hint="Optional">
          <input
            id="client-phone"
            name="phone"
            maxLength={60}
            className={inputClass}
            placeholder="+234 800 000 0000"
          />
        </Field>

        <Field label="Notes" htmlFor="client-notes" hint="Optional">
          <input
            id="client-notes"
            name="notes"
            maxLength={2000}
            className={inputClass}
            placeholder="Referred by the sales team"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || projects.length === 0}>
          {pending ? "Adding…" : "Add client"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditStakeholderForm({ stakeholder }: { stakeholder: StakeholderRecord }) {
  const [state, formAction, pending] = useActionState(updateStakeholderAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="stakeholderId" value={stakeholder.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Full name" htmlFor={`name-${stakeholder.id}`}>
          <input
            id={`name-${stakeholder.id}`}
            name="name"
            required
            maxLength={160}
            defaultValue={stakeholder.name}
            className={inputClass}
          />
        </Field>

        <Field label="Email address" htmlFor={`email-${stakeholder.id}`}>
          <input
            id={`email-${stakeholder.id}`}
            name="email"
            type="email"
            required
            maxLength={200}
            defaultValue={stakeholder.email}
            className={inputClass}
          />
        </Field>

        <Field label="Relationship" htmlFor={`relationship-${stakeholder.id}`}>
          <select
            id={`relationship-${stakeholder.id}`}
            name="relationship"
            defaultValue={stakeholder.relationship}
            className={selectClass}
          >
            <RelationshipOptions />
          </select>
        </Field>

        <Field label="Phone" htmlFor={`phone-${stakeholder.id}`} hint="Optional">
          <input
            id={`phone-${stakeholder.id}`}
            name="phone"
            maxLength={60}
            defaultValue={stakeholder.phone ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Notes" htmlFor={`notes-${stakeholder.id}`} hint="Optional">
          <input
            id={`notes-${stakeholder.id}`}
            name="notes"
            maxLength={2000}
            defaultValue={stakeholder.notes ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}

export function GrantAccessForm({
  stakeholder,
  members,
}: {
  stakeholder: StakeholderRecord;
  members: MemberRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    grantStakeholderAccessAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="stakeholderId" value={stakeholder.id} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field
          label="Link to member account"
          htmlFor={`access-${stakeholder.id}`}
          className="sm:w-80"
        >
          <select
            id={`access-${stakeholder.id}`}
            name="userId"
            defaultValue={stakeholder.userId ?? ""}
            className={selectClass}
          >
            <option value="">Choose an account…</option>
            {members.map((member) => (
              <option key={member.userId} value={member.userId}>
                {member.user.name ?? member.user.email}
              </option>
            ))}
          </select>
        </Field>

        <div className="pb-1">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Granting…" : "Grant portal access"}
          </Button>
        </div>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function RevokeAccessButton({ stakeholderId }: { stakeholderId: string }) {
  const [state, formAction, pending] = useActionState(
    revokeStakeholderAccessAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="stakeholderId" value={stakeholderId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-amber-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Withdrawing…" : "Withdraw access"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteStakeholderButton({
  stakeholderId,
  name,
}: {
  stakeholderId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(deleteStakeholderAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="stakeholderId" value={stakeholderId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : `Remove ${name}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
