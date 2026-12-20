"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  acceptPortalHandoverAppointmentAction,
  acknowledgePortalCommunicationAction,
  acknowledgePortalDecisionAction,
  acknowledgePortalTransactionDocumentAction,
  completePortalActionAction,
  confirmPortalHandoverAppointmentAction,
  confirmPortalInspectionAction,
  confirmPortalSnagAction,
  markAllPortalNotificationsReadAction,
  markPortalNotificationReadAction,
  reopenPortalSnagAction,
  requestPortalReinspectionAction,
  respondToPortalDecisionAction,
  submitPortalDocumentRequestAction,
  submitPortalSnagAction,
} from "./actions";

/**
 * The controls a client uses on their own portal records.
 *
 * Each one goes through a server action that re-resolves the client's own
 * relationship before writing, so a client can only ever act on a record the
 * organisation has shared with them.
 */

export function CompletePortalActionButton({
  projectId,
  actionId,
  label,
}: {
  projectId: string;
  actionId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(
    completePortalActionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="actionId" value={actionId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : label}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function AcknowledgeCommunicationButton({
  projectId,
  communicationId,
}: {
  projectId: string;
  communicationId: string;
}) {
  const [state, formAction, pending] = useActionState(
    acknowledgePortalCommunicationAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="communicationId" value={communicationId} />
      <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Acknowledge"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function RespondToDecisionForm({
  projectId,
  decisionId,
}: {
  projectId: string;
  decisionId: string;
}) {
  const [state, formAction, pending] = useActionState(
    respondToPortalDecisionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="decisionId" value={decisionId} />

      <Field label="Note" htmlFor={`decision-note-${decisionId}`} hint="Optional">
        <textarea
          id={`decision-note-${decisionId}`}
          name="note"
          rows={2}
          maxLength={2000}
          className={inputClass}
          placeholder="Anything you want the organisation to know"
        />
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          name="response"
          value="APPROVED"
          disabled={pending}
          className="px-3 py-1.5 text-xs"
        >
          {pending ? "Saving…" : "Approve"}
        </Button>
        <Button
          type="submit"
          name="response"
          value="REJECTED"
          variant="secondary"
          disabled={pending}
          className="px-3 py-1.5 text-xs"
        >
          Decline
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function SubmitDocumentRequestButton({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  const [state, formAction, pending] = useActionState(
    submitPortalDocumentRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="requestId" value={requestId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Submitting…" : "Mark as submitted"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client acknowledges the revised cost and schedule of a decision they answered. */
export function AcknowledgeDecisionButton({
  projectId,
  decisionId,
  label = "Acknowledge cost & schedule",
}: {
  projectId: string;
  decisionId: string;
  label?: string;
}) {
  const [state, formAction, pending] = useActionState(
    acknowledgePortalDecisionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="decisionId" value={decisionId} />
      <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : label}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client acknowledges an approved, shared transaction-checklist row. */
export function AcknowledgeTransactionDocumentButton({
  projectId,
  transactionDocumentId,
}: {
  projectId: string;
  transactionDocumentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    acknowledgePortalTransactionDocumentAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transactionDocumentId" value={transactionDocumentId} />
      <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Acknowledge"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function MarkNotificationReadButton({ notificationId }: { notificationId: string }) {
  const [state, formAction, pending] = useActionState(
    markPortalNotificationReadAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="notificationId" value={notificationId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-brand-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Saving…" : "Mark as read"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function MarkAllNotificationsReadButton() {
  const [state, formAction, pending] = useActionState(
    markAllPortalNotificationsReadAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <Button type="submit" variant="ghost" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Mark all as read"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Construction participation: inspections, snags, and handover        */
/* ------------------------------------------------------------------ */

/** The client confirms an inspection appointment that is still ahead of them. */
export function ConfirmInspectionButton({
  projectId,
  inspectionId,
}: {
  projectId: string;
  inspectionId: string;
}) {
  const [state, formAction, pending] = useActionState(
    confirmPortalInspectionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="inspectionId" value={inspectionId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Confirm appointment"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client asks for a settled inspection to be carried out again. */
export function RequestReinspectionButton({
  projectId,
  inspectionId,
}: {
  projectId: string;
  inspectionId: string;
}) {
  const [state, formAction, pending] = useActionState(
    requestPortalReinspectionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="inspectionId" value={inspectionId} />
      <Button type="submit" variant="secondary" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Request reinspection"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client raises a snag of their own against their unit. */
export function SubmitSnagForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(submitPortalSnagAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What needs attention" htmlFor="portal-snag-title" className="sm:col-span-2">
          <input
            id="portal-snag-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Kitchen window does not close flush"
          />
        </Field>

        <Field label="Where" htmlFor="portal-snag-location" hint="Optional">
          <input
            id="portal-snag-location"
            name="location"
            maxLength={200}
            className={inputClass}
            placeholder="Kitchen"
          />
        </Field>
      </div>

      <Field label="Details" htmlFor="portal-snag-description" hint="Optional">
        <textarea
          id="portal-snag-description"
          name="description"
          rows={2}
          maxLength={4000}
          className={inputClass}
          placeholder="Anything that helps the team locate and fix it"
        />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
          {pending ? "Submitting…" : "Raise a snag"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client confirms the organisation's fix for a snag. */
export function ConfirmSnagButton({ projectId, snagId }: { projectId: string; snagId: string }) {
  const [state, formAction, pending] = useActionState(confirmPortalSnagAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="snagId" value={snagId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Confirm the fix"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client reopens a snag whose fix is not good enough. */
export function ReopenSnagForm({ projectId, snagId }: { projectId: string; snagId: string }) {
  const [state, formAction, pending] = useActionState(reopenPortalSnagAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="snagId" value={snagId} />

      <Field label="Why it is not resolved" htmlFor={`reopen-${snagId}`}>
        <textarea
          id={`reopen-${snagId}`}
          name="reopenNote"
          rows={2}
          required
          maxLength={4000}
          className={inputClass}
          placeholder="What still needs attention"
        />
      </Field>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="secondary"
          disabled={pending}
          className="px-3 py-1.5 text-xs"
        >
          {pending ? "Saving…" : "Reopen the snag"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client confirms a handover appointment. */
export function ConfirmHandoverAppointmentButton({
  projectId,
  appointmentId,
}: {
  projectId: string;
  appointmentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    confirmPortalHandoverAppointmentAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="appointmentId" value={appointmentId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Confirm the appointment"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client accepts the handover, or records an exception against it. */
export function AcceptHandoverAppointmentForm({
  projectId,
  appointmentId,
}: {
  projectId: string;
  appointmentId: string;
}) {
  const [state, formAction, pending] = useActionState(
    acceptPortalHandoverAppointmentAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="appointmentId" value={appointmentId} />

      <Field
        label="Exception"
        htmlFor={`handover-exception-${appointmentId}`}
        hint="Optional — leave blank to accept without exception"
      >
        <textarea
          id={`handover-exception-${appointmentId}`}
          name="exceptionNote"
          rows={2}
          maxLength={4000}
          className={inputClass}
          placeholder="Anything you are accepting with a reservation"
        />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
          {pending ? "Recording…" : "Accept handover"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
