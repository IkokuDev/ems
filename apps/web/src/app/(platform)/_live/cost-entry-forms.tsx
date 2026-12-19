"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { COST_CATEGORIES, COST_ENTRY_TYPES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { COST_CATEGORY_LABELS, COST_ENTRY_TYPE_LABELS } from "@/lib/labels";
import { dateOnly } from "@/lib/api";
import type { CostEntryRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import { createCostEntryAction, deleteCostEntryAction, updateCostEntryAction } from "./actions";

/**
 * Cost-entry forms: what a project has committed to spend and what it has
 * actually spent.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Unlike a budget, an
 * entry is never frozen — it describes activity — so the controls stay available
 * regardless of the budget's status.
 */

function CostEntryFields({ entry }: { entry?: CostEntryRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        label="Type"
        htmlFor="cost-entry-type"
        hint="Committed is an obligation; actual is money spent."
      >
        <select
          id="cost-entry-type"
          name="type"
          defaultValue={entry?.type ?? "ACTUAL"}
          className={selectClass}
        >
          {COST_ENTRY_TYPES.map((value) => (
            <option key={value} value={value}>
              {COST_ENTRY_TYPE_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Category" htmlFor="cost-entry-category">
        <select
          id="cost-entry-category"
          name="category"
          defaultValue={entry?.category ?? "OTHER"}
          className={selectClass}
        >
          {COST_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {COST_CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Amount" htmlFor="cost-entry-amount" hint="In the project's currency.">
        <input
          id="cost-entry-amount"
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={entry?.amount ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Date"
        htmlFor="cost-entry-incurred"
        hint="Optional: when the cost was committed or spent."
      >
        <input
          id="cost-entry-incurred"
          name="incurredOn"
          type="date"
          defaultValue={dateOnly(entry?.incurredOn) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Cost name" htmlFor="cost-entry-name" className="sm:col-span-2">
        <input
          id="cost-entry-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={entry?.name ?? ""}
          className={inputClass}
          placeholder="Block A substructure"
        />
      </Field>

      <Field
        label="Reference"
        htmlFor="cost-entry-reference"
        className="sm:col-span-2"
        hint="Optional: a purchase order or invoice number."
      >
        <input
          id="cost-entry-reference"
          name="reference"
          type="text"
          maxLength={120}
          defaultValue={entry?.reference ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="cost-entry-description"
        className="sm:col-span-2"
        hint="Optional detail behind the figure."
      >
        <textarea
          id="cost-entry-description"
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={entry?.description ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function AddCostEntryForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createCostEntryAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Record a cost
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <CostEntryFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Recording…" : "Record cost"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditCostEntryForm({
  projectId,
  entry,
}: {
  projectId: string;
  entry: CostEntryRecord;
}) {
  const [state, formAction, pending] = useActionState(updateCostEntryAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="costEntryId" value={entry.id} />
      <CostEntryFields entry={entry} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save cost"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteCostEntryButton({
  projectId,
  costEntryId,
  name,
}: {
  projectId: string;
  costEntryId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(deleteCostEntryAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="costEntryId" value={costEntryId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${name}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
