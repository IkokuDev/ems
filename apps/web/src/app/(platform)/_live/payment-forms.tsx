"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { PAYMENT_METHODS } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { PAYMENT_METHOD_LABELS } from "@/lib/labels";
import { dateOnly } from "@/lib/api";
import type { PaymentMilestoneRecord, PaymentRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createPaymentMilestoneAction,
  deletePaymentAction,
  deletePaymentMilestoneAction,
  recordPaymentAction,
  updatePaymentAction,
  updatePaymentMilestoneAction,
} from "./actions";

/**
 * Payment-plan forms: the instalments a project expects to receive, and the
 * payments that arrive against them.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Nothing here is
 * frozen: a plan is a living forecast, so its items are edited and removed
 * freely.
 */

function PaymentMilestoneFields({ milestone }: { milestone?: PaymentMilestoneRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Order" htmlFor="payment-milestone-sequence" hint="Lower numbers come first.">
        <input
          id="payment-milestone-sequence"
          name="sequence"
          type="number"
          min={0}
          step={1}
          defaultValue={milestone?.sequence ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Amount due"
        htmlFor="payment-milestone-amount"
        hint="In the project's currency."
      >
        <input
          id="payment-milestone-amount"
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={milestone?.amount ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Milestone" htmlFor="payment-milestone-name" className="sm:col-span-2">
        <input
          id="payment-milestone-name"
          name="name"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={milestone?.name ?? ""}
          className={inputClass}
          placeholder="Reservation deposit"
        />
      </Field>

      <Field
        label="Due date"
        htmlFor="payment-milestone-due"
        className="sm:col-span-2"
        hint="Optional: when this instalment falls due."
      >
        <input
          id="payment-milestone-due"
          name="dueDate"
          type="date"
          defaultValue={dateOnly(milestone?.dueDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Description"
        htmlFor="payment-milestone-description"
        className="sm:col-span-2"
        hint="Optional: what triggers this instalment."
      >
        <textarea
          id="payment-milestone-description"
          name="description"
          rows={2}
          maxLength={1000}
          defaultValue={milestone?.description ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function AddPaymentMilestoneForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(
    createPaymentMilestoneAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add a payment milestone
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <PaymentMilestoneFields />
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

export function EditPaymentMilestoneForm({
  projectId,
  milestone,
}: {
  projectId: string;
  milestone: PaymentMilestoneRecord;
}) {
  const [state, formAction, pending] = useActionState(
    updatePaymentMilestoneAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="paymentMilestoneId" value={milestone.id} />
      <PaymentMilestoneFields milestone={milestone} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save milestone"}
        </Button>
      </div>
    </form>
  );
}

export function DeletePaymentMilestoneButton({
  projectId,
  paymentMilestoneId,
  name,
}: {
  projectId: string;
  paymentMilestoneId: string;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(
    deletePaymentMilestoneAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="paymentMilestoneId" value={paymentMilestoneId} />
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

function PaymentFields({
  milestones,
  payment,
}: {
  milestones: PaymentMilestoneRecord[];
  payment?: PaymentRecord;
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Amount" htmlFor="payment-amount" hint="In the project's currency.">
        <input
          id="payment-amount"
          name="amount"
          type="number"
          min={0}
          step="0.01"
          required
          defaultValue={payment?.amount ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Date received"
        htmlFor="payment-received"
        hint="Defaults to today when left blank."
      >
        <input
          id="payment-received"
          name="receivedOn"
          type="date"
          defaultValue={dateOnly(payment?.receivedOn) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Method" htmlFor="payment-method">
        <select
          id="payment-method"
          name="method"
          defaultValue={payment?.method ?? "BANK_TRANSFER"}
          className={selectClass}
        >
          {PAYMENT_METHODS.map((value) => (
            <option key={value} value={value}>
              {PAYMENT_METHOD_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Against milestone"
        htmlFor="payment-milestone"
        hint="Optional: which instalment this settles."
      >
        <select
          id="payment-milestone"
          name="paymentMilestoneId"
          defaultValue={payment?.paymentMilestoneId ?? ""}
          className={selectClass}
        >
          <option value="">Not attributed</option>
          {milestones.map((milestone) => (
            <option key={milestone.id} value={milestone.id}>
              {milestone.name}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Reference"
        htmlFor="payment-reference"
        className="sm:col-span-2"
        hint="Optional: a receipt or bank reference."
      >
        <input
          id="payment-reference"
          name="reference"
          type="text"
          maxLength={120}
          defaultValue={payment?.reference ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Notes"
        htmlFor="payment-notes"
        className="sm:col-span-2"
        hint="Optional detail behind the receipt."
      >
        <textarea
          id="payment-notes"
          name="notes"
          rows={2}
          maxLength={1000}
          defaultValue={payment?.notes ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function RecordPaymentForm({
  projectId,
  milestones,
}: {
  projectId: string;
  milestones: PaymentMilestoneRecord[];
}) {
  const [state, formAction, pending] = useActionState(recordPaymentAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Record a payment
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <PaymentFields milestones={milestones} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Recording…" : "Record payment"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditPaymentForm({
  projectId,
  payment,
  milestones,
}: {
  projectId: string;
  payment: PaymentRecord;
  milestones: PaymentMilestoneRecord[];
}) {
  const [state, formAction, pending] = useActionState(updatePaymentAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="paymentId" value={payment.id} />
      <PaymentFields milestones={milestones} payment={payment} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save payment"}
        </Button>
      </div>
    </form>
  );
}

export function DeletePaymentButton({
  projectId,
  paymentId,
  label,
}: {
  projectId: string;
  paymentId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deletePaymentAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="paymentId" value={paymentId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${label}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
