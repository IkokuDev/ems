"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { SERVICE_REQUEST_CATEGORIES, SERVICE_REQUEST_PRIORITIES } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { SERVICE_REQUEST_CATEGORY_LABELS, SERVICE_REQUEST_PRIORITY_LABELS } from "@/lib/labels";
import { EMPTY_ACTION_STATE } from "./action-state";
import type { EstateOption } from "./estate-forms";
import {
  acceptPortalHandoverAppointmentAction,
  acknowledgePortalCommunicationAction,
  acknowledgePortalDecisionAction,
  acknowledgePortalTransactionDocumentAction,
  cancelPortalServiceRequestAction,
  completePortalActionAction,
  confirmPortalDefectAction,
  confirmPortalHandoverAppointmentAction,
  confirmPortalInspectionAction,
  confirmPortalSnagAction,
  escalatePortalDefectAction,
  markAllPortalNotificationsReadAction,
  markPortalNotificationReadAction,
  reopenPortalDefectAction,
  reopenPortalSnagAction,
  requestPortalReinspectionAction,
  respondToPortalDecisionAction,
  submitPortalDefectAction,
  submitPortalDocumentRequestAction,
  submitPortalServiceRequestAction,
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

/** The client reports a defect against their own unit. */
export function SubmitDefectForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(submitPortalDefectAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="What is wrong" htmlFor="portal-defect-title" className="sm:col-span-2">
          <input
            id="portal-defect-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Bathroom extractor fan not working"
          />
        </Field>

        <Field label="Where" htmlFor="portal-defect-location" hint="Optional">
          <input
            id="portal-defect-location"
            name="location"
            maxLength={200}
            className={inputClass}
            placeholder="Main bathroom"
          />
        </Field>
      </div>

      <Field label="Details" htmlFor="portal-defect-description" hint="Optional">
        <textarea
          id="portal-defect-description"
          name="description"
          rows={2}
          maxLength={4000}
          className={inputClass}
          placeholder="Anything that helps the team locate and fix it"
        />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
          {pending ? "Submitting…" : "Report a defect"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client confirms the organisation's fix for a defect. */
export function ConfirmDefectButton({
  projectId,
  defectId,
}: {
  projectId: string;
  defectId: string;
}) {
  const [state, formAction, pending] = useActionState(
    confirmPortalDefectAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="defectId" value={defectId} />
      <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Saving…" : "Confirm the fix"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client reopens a defect whose fix is not good enough. */
export function ReopenDefectForm({ projectId, defectId }: { projectId: string; defectId: string }) {
  const [state, formAction, pending] = useActionState(reopenPortalDefectAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="defectId" value={defectId} />

      <Field label="Why it is not resolved" htmlFor={`reopen-defect-${defectId}`}>
        <textarea
          id={`reopen-defect-${defectId}`}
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
          {pending ? "Saving…" : "Reopen the case"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** The client escalates a defect case that is not being dealt with. */
export function EscalateDefectForm({
  projectId,
  defectId,
}: {
  projectId: string;
  defectId: string;
}) {
  const [state, formAction, pending] = useActionState(
    escalatePortalDefectAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="defectId" value={defectId} />

      <Field label="Why this needs escalating" htmlFor={`escalate-defect-${defectId}`}>
        <textarea
          id={`escalate-defect-${defectId}`}
          name="escalationNote"
          rows={2}
          required
          maxLength={4000}
          className={inputClass}
          placeholder="What has not been addressed, and what you need"
        />
      </Field>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="secondary"
          disabled={pending}
          className="px-3 py-1.5 text-xs"
        >
          {pending ? "Saving…" : "Escalate the case"}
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

export function SubmitPortalServiceRequestForm({
  projectId,
  estateAssets,
}: {
  projectId: string;
  estateAssets: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(
    submitPortalServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          label="About"
          htmlFor="portal-service-request-target"
          hint="Your own unit, or a shared part of the estate"
        >
          <select
            id="portal-service-request-target"
            name="estateAssetId"
            className={selectClass}
          >
            <option value="">My unit</option>
            {estateAssets.map((asset) => (
              <option key={asset.id} value={asset.id}>
                {asset.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Category" htmlFor="portal-service-request-category">
          <select
            id="portal-service-request-category"
            name="category"
            defaultValue="OTHER"
            className={selectClass}
          >
            {SERVICE_REQUEST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {SERVICE_REQUEST_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Priority" htmlFor="portal-service-request-priority">
          <select
            id="portal-service-request-priority"
            name="priority"
            defaultValue="MEDIUM"
            className={selectClass}
          >
            {SERVICE_REQUEST_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {SERVICE_REQUEST_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Title" htmlFor="portal-service-request-title">
          <input
            id="portal-service-request-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Street light out on the east walkway"
          />
        </Field>

        <Field
          label="Details"
          htmlFor="portal-service-request-description"
          hint="Optional"
          className="sm:col-span-2"
        >
          <textarea
            id="portal-service-request-description"
            name="description"
            rows={3}
            maxLength={4000}
            className={inputClass}
            placeholder="What the team needs to know"
          />
        </Field>
      </div>

      <div className="flex justify-end">
        <Button type="submit" disabled={pending} className="px-3 py-1.5 text-xs">
          {pending ? "Submitting…" : "Submit request"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function CancelPortalServiceRequestButton({
  projectId,
  serviceRequestId,
}: {
  projectId: string;
  serviceRequestId: string;
}) {
  const [state, formAction, pending] = useActionState(
    cancelPortalServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceRequestId" value={serviceRequestId} />
      <Button type="submit" variant="ghost" disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? "Cancelling…" : "Cancel request"}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
