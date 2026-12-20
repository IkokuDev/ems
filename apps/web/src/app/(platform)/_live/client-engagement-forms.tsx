"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import {
  CLIENT_ACTION_STATUSES,
  CLIENT_ACTION_TYPES,
  CLIENT_COMMUNICATION_CATEGORIES,
  CLIENT_COMMUNICATION_CHANNELS,
  CLIENT_DECISION_TYPES,
  CLIENT_LIFECYCLE_STAGES,
  DELAY_REASON_CATEGORIES,
} from "@ems/domain";
import type {
  ClientActionRecord,
  ClientCommunicationRecord,
  ClientDecisionRecord,
  ClientLifecycleRecord,
  DocumentRequestRecord,
  StakeholderRecord,
} from "@/lib/api";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  CLIENT_ACTION_STATUS_LABELS,
  CLIENT_ACTION_TYPE_LABELS,
  CLIENT_COMMUNICATION_CATEGORY_LABELS,
  CLIENT_COMMUNICATION_CHANNEL_LABELS,
  CLIENT_DECISION_TYPE_LABELS,
  CLIENT_LIFECYCLE_STAGE_LABELS,
  DELAY_REASON_LABELS,
} from "@/lib/labels";
import type { ActionState } from "./action-state";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  approveClientCommunicationAction,
  approveClientDecisionAction,
  changeClientStageAction,
  createClientActionAction,
  createClientCommunicationAction,
  createClientDecisionAction,
  createClientLifecycleAction,
  createDocumentRequestAction,
  deleteClientActionAction,
  deleteClientCommunicationAction,
  deleteClientDecisionAction,
  deleteDocumentRequestAction,
  publishClientDecisionAction,
  revokeClientCommunicationAction,
  reviewDocumentRequestAction,
  setClientActionStatusAction,
  shareClientCommunicationAction,
  submitClientCommunicationAction,
  withdrawClientDecisionAction,
} from "./actions";

/**
 * Staff forms for the client-engagement records.
 *
 * A lifecycle tracks where a client relationship stands; actions are the work a
 * client is asked to do; communications are drafted, reviewed, approved, and
 * shared; decisions are the choices a client is asked to make. The visibility
 * field is the safeguard: only records marked for the client ever reach the
 * portal, and a draft is never visible until it is approved and shared.
 */

export interface UnitOption {
  id: string;
  name: string;
}

type EngagementAction = (previous: ActionState, formData: FormData) => Promise<ActionState>;

function HiddenFields({ fields }: { fields: Record<string, string> }) {
  return (
    <>
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}

/** A compact inline button driving one server action (workflow transitions). */
function ActionButton({
  action,
  fields,
  label,
  pendingLabel,
  variant = "secondary",
}: {
  action: EngagementAction;
  fields: Record<string, string>;
  label: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "ghost";
}) {
  const [state, formAction, pending] = useActionState(action, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <HiddenFields fields={fields} />
      <Button type="submit" variant={variant} disabled={pending} className="px-3 py-1.5 text-xs">
        {pending ? pendingLabel : label}
      </Button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/** A destructive inline button, styled as a quiet text link. */
function DangerButton({
  action,
  fields,
  label,
}: {
  action: EngagementAction;
  fields: Record<string, string>;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <HiddenFields fields={fields} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : label}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

function StakeholderOptions({ stakeholders }: { stakeholders: StakeholderRecord[] }) {
  return (
    <>
      <option value="">Choose a client…</option>
      {stakeholders.map((stakeholder) => (
        <option key={stakeholder.id} value={stakeholder.id}>
          {stakeholder.name}
        </option>
      ))}
    </>
  );
}

/** The lifecycles of this project, keyed to their client, as select options. */
function LifecycleOptions({ lifecycles }: { lifecycles: ClientLifecycleRecord[] }) {
  return (
    <>
      <option value="">Not linked to a lifecycle</option>
      {lifecycles.map((lifecycle) => (
        <option key={lifecycle.id} value={lifecycle.id}>
          {lifecycle.stakeholder.name} — {CLIENT_LIFECYCLE_STAGE_LABELS[lifecycle.currentStage]}
        </option>
      ))}
    </>
  );
}

const VISIBILITY_OPTIONS: { value: string; label: string }[] = [
  { value: "INTERNAL", label: "Internal only" },
  { value: "CLIENT", label: "Visible to the client" },
];

/* ------------------------------------------------------------------ */
/* Lifecycle                                                           */
/* ------------------------------------------------------------------ */

export function OpenLifecycleForm({
  projectId,
  stakeholders,
  units,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  units: UnitOption[];
}) {
  const [state, formAction, pending] = useActionState(
    createClientLifecycleAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="lifecycle-stakeholder">
          <select id="lifecycle-stakeholder" name="stakeholderId" required className={selectClass}>
            <StakeholderOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Unit" htmlFor="lifecycle-unit" hint="Optional">
          <select id="lifecycle-unit" name="unitId" className={selectClass}>
            <option value="">Not linked to a unit</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Next action" htmlFor="lifecycle-next" hint="Optional">
          <input
            id="lifecycle-next"
            name="nextAction"
            maxLength={300}
            className={inputClass}
            placeholder="Send the reservation pack"
          />
        </Field>

        <Field label="Next action due" htmlFor="lifecycle-due" hint="Optional">
          <input id="lifecycle-due" name="nextActionDue" type="date" className={inputClass} />
        </Field>

        <Field
          label="Summary"
          htmlFor="lifecycle-summary"
          hint="Optional"
          className="sm:col-span-2"
        >
          <input
            id="lifecycle-summary"
            name="summary"
            maxLength={500}
            className={inputClass}
            placeholder="Where this relationship stands"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Opening…" : "Open lifecycle"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function ChangeStageForm({
  projectId,
  lifecycle,
}: {
  projectId: string;
  lifecycle: ClientLifecycleRecord;
}) {
  const [state, formAction, pending] = useActionState(changeClientStageAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="lifecycleId" value={lifecycle.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="New stage" htmlFor={`stage-${lifecycle.id}`}>
          <select
            id={`stage-${lifecycle.id}`}
            name="newStage"
            defaultValue={lifecycle.currentStage}
            className={selectClass}
          >
            {CLIENT_LIFECYCLE_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {CLIENT_LIFECYCLE_STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Visibility" htmlFor={`stage-visibility-${lifecycle.id}`}>
          <select
            id={`stage-visibility-${lifecycle.id}`}
            name="visibility"
            defaultValue="INTERNAL"
            className={selectClass}
          >
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Reason" htmlFor={`stage-reason-${lifecycle.id}`} hint="Optional">
          <input
            id={`stage-reason-${lifecycle.id}`}
            name="reason"
            maxLength={300}
            className={inputClass}
            placeholder="Why the stage moved"
          />
        </Field>

        <Field
          label="Note"
          htmlFor={`stage-note-${lifecycle.id}`}
          hint="Recorded against the stage history"
          className="sm:col-span-2 lg:col-span-3"
        >
          <input
            id={`stage-note-${lifecycle.id}`}
            name="note"
            maxLength={1000}
            className={inputClass}
            placeholder="Any detail to keep on the record"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Change stage"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

export function CreateClientActionForm({
  projectId,
  stakeholders,
  lifecycles,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  lifecycles: ClientLifecycleRecord[];
}) {
  const [state, formAction, pending] = useActionState(createClientActionAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="action-stakeholder">
          <select id="action-stakeholder" name="stakeholderId" required className={selectClass}>
            <StakeholderOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Lifecycle" htmlFor="action-lifecycle" hint="Optional">
          <select id="action-lifecycle" name="lifecycleId" className={selectClass}>
            <LifecycleOptions lifecycles={lifecycles} />
          </select>
        </Field>

        <Field label="Type" htmlFor="action-type">
          <select id="action-type" name="type" defaultValue="OTHER" className={selectClass}>
            {CLIENT_ACTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {CLIENT_ACTION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Title" htmlFor="action-title" className="sm:col-span-2">
          <input
            id="action-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Upload your signed contract"
          />
        </Field>

        <Field label="Due" htmlFor="action-due" hint="Optional">
          <input id="action-due" name="dueDate" type="date" className={inputClass} />
        </Field>

        <Field label="Visibility" htmlFor="action-visibility">
          <select
            id="action-visibility"
            name="visibility"
            defaultValue="CLIENT"
            className={selectClass}
          >
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Description"
          htmlFor="action-description"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <input
            id="action-description"
            name="description"
            maxLength={1000}
            className={inputClass}
            placeholder="What the client needs to do"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Adding…" : "Add action"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function ClientActionControls({
  projectId,
  action,
}: {
  projectId: string;
  action: ClientActionRecord;
}) {
  const [state, formAction, pending] = useActionState(
    setClientActionStatusAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <div className="flex flex-wrap items-end gap-3">
      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="actionId" value={action.id} />

        <Field label="Status" htmlFor={`action-status-${action.id}`} className="w-44">
          <select
            id={`action-status-${action.id}`}
            name="status"
            defaultValue={action.status}
            className={selectClass}
          >
            {CLIENT_ACTION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CLIENT_ACTION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <div className="pb-1">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Saving…" : "Save status"}
          </Button>
        </div>
        <FormMessage error={state.error} success={state.success} />
      </form>

      <div className="pb-1">
        <DangerButton
          action={deleteClientActionAction}
          fields={{ projectId, actionId: action.id }}
          label={`Remove ${action.title}`}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Communications                                                      */
/* ------------------------------------------------------------------ */

export function DraftCommunicationForm({
  projectId,
  stakeholders,
  lifecycles,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  lifecycles: ClientLifecycleRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    createClientCommunicationAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="comm-stakeholder">
          <select id="comm-stakeholder" name="stakeholderId" required className={selectClass}>
            <StakeholderOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Lifecycle" htmlFor="comm-lifecycle" hint="Optional">
          <select id="comm-lifecycle" name="lifecycleId" className={selectClass}>
            <LifecycleOptions lifecycles={lifecycles} />
          </select>
        </Field>

        <Field label="Category" htmlFor="comm-category">
          <select id="comm-category" name="category" defaultValue="GENERAL" className={selectClass}>
            {CLIENT_COMMUNICATION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CLIENT_COMMUNICATION_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Channel" htmlFor="comm-channel">
          <select id="comm-channel" name="channel" defaultValue="PORTAL" className={selectClass}>
            {CLIENT_COMMUNICATION_CHANNELS.map((channel) => (
              <option key={channel} value={channel}>
                {CLIENT_COMMUNICATION_CHANNEL_LABELS[channel]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Visibility" htmlFor="comm-visibility">
          <select
            id="comm-visibility"
            name="visibility"
            defaultValue="INTERNAL"
            className={selectClass}
          >
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Subject" htmlFor="comm-subject" className="sm:col-span-2 lg:col-span-3">
          <input
            id="comm-subject"
            name="subject"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Roof works and revised completion date"
          />
        </Field>

        <Field label="Message" htmlFor="comm-body" className="sm:col-span-2 lg:col-span-3">
          <textarea
            id="comm-body"
            name="body"
            rows={4}
            required
            maxLength={8000}
            className={inputClass}
            placeholder="What you want the client to read"
          />
        </Field>

        <Field label="Original commitment" htmlFor="comm-original" hint="Optional">
          <input
            id="comm-original"
            name="originalCommitmentDate"
            type="date"
            className={inputClass}
          />
        </Field>

        <Field label="Revised commitment" htmlFor="comm-revised" hint="Optional">
          <input
            id="comm-revised"
            name="revisedCommitmentDate"
            type="date"
            className={inputClass}
          />
        </Field>

        <Field label="Delay reason" htmlFor="comm-delay" hint="Only when the date moved">
          <select id="comm-delay" name="delayReason" className={selectClass}>
            <option value="">No delay</option>
            {DELAY_REASON_CATEGORIES.map((reason) => (
              <option key={reason} value={reason}>
                {DELAY_REASON_LABELS[reason]}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            name="requiresAcknowledgement"
            className="rounded border-slate-300"
          />
          Ask the client to acknowledge
        </label>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Saving…" : "Save draft"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function CommunicationWorkflow({
  projectId,
  communication,
}: {
  projectId: string;
  communication: ClientCommunicationRecord;
}) {
  const fields = { projectId, communicationId: communication.id };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {communication.status === "DRAFT" ? (
        <ActionButton
          action={submitClientCommunicationAction}
          fields={fields}
          label="Submit for approval"
          pendingLabel="Submitting…"
        />
      ) : null}
      {communication.status === "IN_REVIEW" ? (
        <ActionButton
          action={approveClientCommunicationAction}
          fields={fields}
          label="Approve"
          pendingLabel="Approving…"
        />
      ) : null}
      {communication.status === "APPROVED" ? (
        <ActionButton
          action={shareClientCommunicationAction}
          fields={fields}
          label="Share with client"
          pendingLabel="Sharing…"
          variant="primary"
        />
      ) : null}
      {communication.status === "SHARED" ? (
        <ActionButton
          action={revokeClientCommunicationAction}
          fields={fields}
          label="Withdraw"
          pendingLabel="Withdrawing…"
        />
      ) : null}
      <DangerButton
        action={deleteClientCommunicationAction}
        fields={fields}
        label="Remove message"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Document requests                                                   */
/* ------------------------------------------------------------------ */

export function CreateDocumentRequestForm({
  projectId,
  stakeholders,
  lifecycles,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  lifecycles: ClientLifecycleRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    createDocumentRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="docreq-stakeholder">
          <select id="docreq-stakeholder" name="stakeholderId" required className={selectClass}>
            <StakeholderOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Lifecycle" htmlFor="docreq-lifecycle" hint="Optional">
          <select id="docreq-lifecycle" name="lifecycleId" className={selectClass}>
            <LifecycleOptions lifecycles={lifecycles} />
          </select>
        </Field>

        <Field label="Due" htmlFor="docreq-due" hint="Optional">
          <input id="docreq-due" name="dueDate" type="date" className={inputClass} />
        </Field>

        <Field label="Title" htmlFor="docreq-title" className="sm:col-span-2 lg:col-span-3">
          <input
            id="docreq-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Proof of address"
          />
        </Field>

        <Field
          label="Description"
          htmlFor="docreq-description"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <input
            id="docreq-description"
            name="description"
            maxLength={1000}
            className={inputClass}
            placeholder="What exactly you need, and in what form"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Requesting…" : "Request document"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function ReviewDocumentRequestForm({
  projectId,
  request,
}: {
  projectId: string;
  request: DocumentRequestRecord;
}) {
  const [state, formAction, pending] = useActionState(
    reviewDocumentRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <div className="flex flex-wrap items-end gap-3">
      <form action={formAction} className="flex flex-wrap items-end gap-3">
        <input type="hidden" name="projectId" value={projectId} />
        <input type="hidden" name="requestId" value={request.id} />

        <Field label="Outcome" htmlFor={`docreq-status-${request.id}`} className="w-44">
          <select
            id={`docreq-status-${request.id}`}
            name="status"
            defaultValue="ACCEPTED"
            className={selectClass}
          >
            <option value="UNDER_REVIEW">Under review</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </Field>

        <Field label="Note" htmlFor={`docreq-note-${request.id}`} className="w-64">
          <input
            id={`docreq-note-${request.id}`}
            name="reviewNote"
            maxLength={1000}
            defaultValue={request.reviewNote ?? ""}
            className={inputClass}
            placeholder="Optional note to the client"
          />
        </Field>

        <div className="pb-1">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Saving…" : "Save review"}
          </Button>
        </div>
        <FormMessage error={state.error} success={state.success} />
      </form>

      <div className="pb-1">
        <DangerButton
          action={deleteDocumentRequestAction}
          fields={{ projectId, requestId: request.id }}
          label={`Remove ${request.title}`}
        />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Decisions                                                           */
/* ------------------------------------------------------------------ */

export function CreateClientDecisionForm({
  projectId,
  stakeholders,
  lifecycles,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  lifecycles: ClientLifecycleRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    createClientDecisionAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="decision-stakeholder">
          <select id="decision-stakeholder" name="stakeholderId" required className={selectClass}>
            <StakeholderOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Lifecycle" htmlFor="decision-lifecycle" hint="Optional">
          <select id="decision-lifecycle" name="lifecycleId" className={selectClass}>
            <LifecycleOptions lifecycles={lifecycles} />
          </select>
        </Field>

        <Field label="Type" htmlFor="decision-type">
          <select id="decision-type" name="type" defaultValue="OTHER" className={selectClass}>
            {CLIENT_DECISION_TYPES.map((type) => (
              <option key={type} value={type}>
                {CLIENT_DECISION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Title" htmlFor="decision-title" className="sm:col-span-2">
          <input
            id="decision-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Choose the kitchen finish"
          />
        </Field>

        <Field label="Expires" htmlFor="decision-expires" hint="Optional">
          <input id="decision-expires" name="expiresAt" type="date" className={inputClass} />
        </Field>

        <Field label="Cost impact" htmlFor="decision-cost" hint="Optional">
          <input
            id="decision-cost"
            name="costImpact"
            type="number"
            step="0.01"
            className={inputClass}
            placeholder="0.00"
          />
        </Field>

        <Field label="Schedule impact (days)" htmlFor="decision-days" hint="Optional">
          <input
            id="decision-days"
            name="scheduleImpactDays"
            type="number"
            min={0}
            className={inputClass}
          />
        </Field>

        <Field
          label="Description"
          htmlFor="decision-description"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <input
            id="decision-description"
            name="description"
            maxLength={2000}
            className={inputClass}
            placeholder="What the client is being asked to choose"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Saving…" : "Save decision"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DecisionWorkflow({
  projectId,
  decision,
}: {
  projectId: string;
  decision: ClientDecisionRecord;
}) {
  const fields = { projectId, decisionId: decision.id };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {decision.status === "DRAFT" ? (
        <ActionButton
          action={publishClientDecisionAction}
          fields={fields}
          label="Publish to client"
          pendingLabel="Publishing…"
          variant="primary"
        />
      ) : null}
      {decision.status === "AWAITING_RESPONSE" ? (
        <>
          <ActionButton
            action={approveClientDecisionAction}
            fields={fields}
            label="Confirm"
            pendingLabel="Confirming…"
          />
          <ActionButton
            action={withdrawClientDecisionAction}
            fields={fields}
            label="Withdraw"
            pendingLabel="Withdrawing…"
          />
        </>
      ) : null}
      <DangerButton action={deleteClientDecisionAction} fields={fields} label="Remove decision" />
    </div>
  );
}
