"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { COST_CATEGORIES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { COST_CATEGORY_LABELS } from "@/lib/labels";
import type { BudgetLineRecord, BudgetRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  addBudgetLineAction,
  approveBudgetAction,
  createBudgetAction,
  deleteBudgetAction,
  deleteBudgetLineAction,
  updateBudgetAction,
  updateBudgetLineAction,
} from "./actions";

/**
 * Budget forms: a project's approved commercial target and its category lines.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Only a draft budget
 * is editable; an approved budget is frozen and the controls disappear, though
 * the API enforces the same rule regardless of what the interface shows.
 */

function BudgetFields({ budget }: { budget?: BudgetRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Budget name" htmlFor="budget-name" className="sm:col-span-2">
        <input
          id="budget-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={budget?.name ?? ""}
          className={inputClass}
          placeholder="Main construction budget"
        />
      </Field>

      <Field
        label="Notes"
        htmlFor="budget-notes"
        className="sm:col-span-2"
        hint="Optional context: assumptions, exclusions, or the basis of the figures."
      >
        <textarea
          id="budget-notes"
          name="notes"
          rows={3}
          maxLength={2000}
          defaultValue={budget?.notes ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateBudgetForm({
  projectId,
  currency,
}: {
  projectId: string;
  currency: string;
}) {
  const [state, formAction, pending] = useActionState(createBudgetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="currency" value={currency} />
      <BudgetFields />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create budget"}
        </Button>
      </div>
    </form>
  );
}

export function EditBudgetForm({
  projectId,
  budget,
}: {
  projectId: string;
  budget: BudgetRecord;
}) {
  const [state, formAction, pending] = useActionState(updateBudgetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="budgetId" value={budget.id} />
      <BudgetFields budget={budget} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save budget"}
        </Button>
      </div>
    </form>
  );
}

export function ApproveBudgetButton({
  projectId,
  budgetId,
}: {
  projectId: string;
  budgetId: string;
}) {
  const [state, formAction, pending] = useActionState(approveBudgetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-start gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="budgetId" value={budgetId} />
      <Button type="submit" disabled={pending}>
        {pending ? "Approving…" : "Approve budget"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteBudgetButton({
  projectId,
  budgetId,
}: {
  projectId: string;
  budgetId: string;
}) {
  const [state, formAction, pending] = useActionState(deleteBudgetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-start gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="budgetId" value={budgetId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Delete budget"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

function BudgetLineFields({ line }: { line?: BudgetLineRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Category" htmlFor="budget-line-category">
        <select
          id="budget-line-category"
          name="category"
          defaultValue={line?.category ?? "OTHER"}
          className={selectClass}
        >
          {COST_CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {COST_CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Amount" htmlFor="budget-line-amount" hint="In the budget's currency.">
        <input
          id="budget-line-amount"
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={line?.amount ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Line name" htmlFor="budget-line-name" className="sm:col-span-2">
        <input
          id="budget-line-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={line?.name ?? ""}
          className={inputClass}
          placeholder="Block A substructure"
        />
      </Field>

      <Field
        label="Description"
        htmlFor="budget-line-description"
        className="sm:col-span-2"
        hint="Optional detail behind the figure."
      >
        <textarea
          id="budget-line-description"
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={line?.description ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function AddBudgetLineForm({
  projectId,
  budgetId,
}: {
  projectId: string;
  budgetId: string;
}) {
  const [state, formAction, pending] = useActionState(addBudgetLineAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">Add a line</summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="budgetId" value={budgetId} />
        <BudgetLineFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add line"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditBudgetLineForm({
  projectId,
  line,
}: {
  projectId: string;
  line: BudgetLineRecord;
}) {
  const [state, formAction, pending] = useActionState(updateBudgetLineAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="budgetLineId" value={line.id} />
      <BudgetLineFields line={line} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save line"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteBudgetLineButton({
  projectId,
  budgetLineId,
  name,
}: {
  projectId: string;
  budgetLineId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(deleteBudgetLineAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="budgetLineId" value={budgetLineId} />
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
