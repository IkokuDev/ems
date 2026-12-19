"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { VARIATION_TYPES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { VARIATION_TYPE_LABELS } from "@/lib/labels";
import type { VariationRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import type { ActionState } from "./action-state";
import {
  approveVariationAction,
  createVariationAction,
  deleteVariationAction,
  rejectVariationAction,
  submitVariationAction,
  updateVariationAction,
} from "./actions";

/**
 * Variation (change-order) forms: raising a change against a project's scope,
 * and moving it through a decision.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. A variation may be
 * changed only while a draft; once submitted its content is fixed and it is
 * approved or rejected.
 */

function VariationFields({ variation }: { variation?: VariationRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Direction"
        htmlFor="variation-type"
        hint="Additions raise the contract; omissions lower it."
      >
        <select
          id="variation-type"
          name="type"
          defaultValue={variation?.type ?? "ADDITION"}
          className={selectClass}
        >
          {VARIATION_TYPES.map((value) => (
            <option key={value} value={value}>
              {VARIATION_TYPE_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Amount" htmlFor="variation-amount" hint="In the project's currency.">
        <input
          id="variation-amount"
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={variation?.amount ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Title" htmlFor="variation-title" className="sm:col-span-2">
        <input
          id="variation-title"
          name="title"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={variation?.title ?? ""}
          className={inputClass}
          placeholder="Additional piling to Block B"
        />
      </Field>

      <Field
        label="Reference"
        htmlFor="variation-reference"
        className="sm:col-span-2"
        hint="Optional: an internal change-order reference."
      >
        <input
          id="variation-reference"
          name="reference"
          type="text"
          maxLength={60}
          defaultValue={variation?.reference ?? ""}
          className={inputClass}
          placeholder="VO-004"
        />
      </Field>

      <Field
        label="Description"
        htmlFor="variation-description"
        className="sm:col-span-2"
        hint="Optional: what the change involves."
      >
        <textarea
          id="variation-description"
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={variation?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Reason"
        htmlFor="variation-reason"
        className="sm:col-span-2"
        hint="Optional: why the change is needed."
      >
        <textarea
          id="variation-reason"
          name="reason"
          rows={2}
          maxLength={1000}
          defaultValue={variation?.reason ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function AddVariationForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createVariationAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Raise a variation
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <VariationFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Raising…" : "Raise variation"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditVariationForm({
  projectId,
  variation,
}: {
  projectId: string;
  variation: VariationRecord;
}) {
  const [state, formAction, pending] = useActionState(updateVariationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="variationId" value={variation.id} />
      <VariationFields variation={variation} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save variation"}
        </Button>
      </div>
    </form>
  );
}

/** A single-submit control that moves a variation through its lifecycle. */
function VariationActionButton({
  action,
  projectId,
  variationId,
  label,
  busy,
  name,
  className,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  projectId: string;
  variationId: string;
  label: string;
  busy: string;
  name: string;
  className: string;
}) {
  const [state, formAction, pending] = useActionState(action, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="variationId" value={variationId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`${label} ${name}`}
        className={`text-xs font-medium hover:underline disabled:text-slate-400 ${className}`}
      >
        {pending ? busy : label}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function SubmitVariationButton(props: {
  projectId: string;
  variationId: string;
  name: string;
}) {
  return (
    <VariationActionButton
      action={submitVariationAction}
      label="Submit"
      busy="Submitting…"
      className="text-brand-700"
      {...props}
    />
  );
}

export function ApproveVariationButton(props: {
  projectId: string;
  variationId: string;
  name: string;
}) {
  return (
    <VariationActionButton
      action={approveVariationAction}
      label="Approve"
      busy="Approving…"
      className="text-emerald-700"
      {...props}
    />
  );
}

export function RejectVariationButton(props: {
  projectId: string;
  variationId: string;
  name: string;
}) {
  return (
    <VariationActionButton
      action={rejectVariationAction}
      label="Reject"
      busy="Rejecting…"
      className="text-amber-700"
      {...props}
    />
  );
}

export function DeleteVariationButton(props: {
  projectId: string;
  variationId: string;
  name: string;
}) {
  return (
    <VariationActionButton
      action={deleteVariationAction}
      label="Remove"
      busy="Removing…"
      className="text-rose-700"
      {...props}
    />
  );
}
