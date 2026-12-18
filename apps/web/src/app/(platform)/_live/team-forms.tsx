"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import type { MembershipRole } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { MEMBERSHIP_ROLE_LABELS } from "@/lib/labels";
import { webEnv } from "@/lib/env";
import type { MemberRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createInvitationAction,
  removeMemberAction,
  revokeInvitationAction,
  updateMemberAction,
} from "./actions";

/**
 * Staff directory and invitation forms.
 *
 * These only hide actions the viewer's role cannot perform; the API re-checks
 * every request, so neither a stale page nor a hand-written POST can escalate.
 */

/** Keep the member's current role selectable even when the viewer cannot grant it. */
function roleOptionsFor(member: MemberRecord, assignableRoles: MembershipRole[]): MembershipRole[] {
  return assignableRoles.includes(member.role)
    ? assignableRoles
    : [member.role, ...assignableRoles];
}

export function EditMemberForm({
  member,
  assignableRoles,
}: {
  member: MemberRecord;
  assignableRoles: MembershipRole[];
}) {
  const [state, formAction, pending] = useActionState(updateMemberAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3 sm:flex-row sm:items-end">
      <input type="hidden" name="membershipId" value={member.id} />

      <Field label="Organisation role" htmlFor={`role-${member.id}`} className="sm:w-52">
        <select
          id={`role-${member.id}`}
          name="role"
          defaultValue={member.role}
          className={selectClass}
        >
          {roleOptionsFor(member, assignableRoles).map((role) => (
            <option key={role} value={role}>
              {MEMBERSHIP_ROLE_LABELS[role]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Job title" htmlFor={`jobTitle-${member.id}`} className="sm:w-64">
        <input
          id={`jobTitle-${member.id}`}
          name="jobTitle"
          maxLength={120}
          defaultValue={member.jobTitle ?? ""}
          className={inputClass}
          placeholder="Project manager"
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>

      <div className="sm:col-span-3">
        <FormMessage error={state.error} success={state.success} />
      </div>
    </form>
  );
}

export function RemoveMemberButton({
  membershipId,
  memberName,
}: {
  membershipId: string;
  memberName: string;
}) {
  const [state, formAction, pending] = useActionState(removeMemberAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="membershipId" value={membershipId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : `Remove ${memberName}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function CreateInvitationForm({ assignableRoles }: { assignableRoles: MembershipRole[] }) {
  const [state, formAction, pending] = useActionState(createInvitationAction, EMPTY_ACTION_STATE);

  const acceptUrl = state.secret
    ? `${webEnv.NEXT_PUBLIC_APP_URL}/invitations/accept?token=${encodeURIComponent(state.secret)}`
    : null;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Field label="Email address" htmlFor="invite-email" className="sm:w-72">
          <input
            id="invite-email"
            name="email"
            type="email"
            required
            className={inputClass}
            placeholder="colleague@organisation.com"
          />
        </Field>

        <Field label="Organisation role" htmlFor="invite-role" className="sm:w-52">
          <select id="invite-role" name="role" defaultValue="MEMBER" className={selectClass}>
            {assignableRoles.map((role) => (
              <option key={role} value={role}>
                {MEMBERSHIP_ROLE_LABELS[role]}
              </option>
            ))}
          </select>
        </Field>

        <div className="pb-1">
          <Button type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create invitation"}
          </Button>
        </div>
      </div>

      <FormMessage error={state.error} success={state.success} />

      {acceptUrl ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
          <p className="text-xs font-semibold text-amber-900">
            Share this link now — it is shown once and cannot be retrieved again.
          </p>
          <code className="mt-2 block break-all text-xs text-amber-900">{acceptUrl}</code>
        </div>
      ) : null}
    </form>
  );
}

export function RevokeInvitationButton({
  invitationId,
  email,
}: {
  invitationId: string;
  email: string;
}) {
  const [state, formAction, pending] = useActionState(revokeInvitationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="invitationId" value={invitationId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Revoking…" : `Revoke ${email}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
