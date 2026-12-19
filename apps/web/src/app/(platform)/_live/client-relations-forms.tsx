"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import {
  CLIENT_ISSUE_CATEGORIES,
  CLIENT_ISSUE_STATUSES,
  HANDOVER_STATUSES,
  INSPECTION_STATUSES,
  INSPECTION_TYPES,
} from "@ems/domain";
import type {
  ClientIssueRecord,
  HandoverItemRecord,
  InspectionRecord,
  StakeholderRecord,
} from "@/lib/api";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  CLIENT_ISSUE_CATEGORY_LABELS,
  CLIENT_ISSUE_STATUS_LABELS,
  HANDOVER_STATUS_LABELS,
  INSPECTION_STATUS_LABELS,
  INSPECTION_TYPE_LABELS,
} from "@/lib/labels";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createClientIssueAction,
  createHandoverItemAction,
  createInspectionAction,
  deleteClientIssueAction,
  deleteHandoverItemAction,
  deleteInspectionAction,
  respondToClientIssueAction,
  updateHandoverItemAction,
  updateInspectionAction,
} from "./actions";

/**
 * Client-relations forms.
 *
 * These manage the records a client sees through the portal: the questions
 * they raise, the inspections carried out on their unit, and their handover
 * checklist. The forms only hide what the viewer's role cannot do — the API
 * re-checks every request against the caller's organisation and permission.
 */

export interface UnitOption {
  id: string;
  name: string;
}

function ClientOptions({ stakeholders }: { stakeholders: StakeholderRecord[] }) {
  return (
    <>
      {stakeholders.map((stakeholder) => (
        <option key={stakeholder.id} value={stakeholder.id}>
          {stakeholder.name}
        </option>
      ))}
    </>
  );
}

function OptionalClientOptions({ stakeholders }: { stakeholders: StakeholderRecord[] }) {
  return (
    <>
      <option value="">Not linked to a client</option>
      {stakeholders.map((stakeholder) => (
        <option key={stakeholder.id} value={stakeholder.id}>
          {stakeholder.name}
        </option>
      ))}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Issues                                                              */
/* ------------------------------------------------------------------ */

export function RaiseIssueForm({
  projectId,
  stakeholders,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(createClientIssueAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Client" htmlFor="issue-stakeholder">
          <select id="issue-stakeholder" name="stakeholderId" required className={selectClass}>
            <option value="">Choose a client…</option>
            <ClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Category" htmlFor="issue-category">
          <select
            id="issue-category"
            name="category"
            defaultValue="QUESTION"
            className={selectClass}
          >
            {CLIENT_ISSUE_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CLIENT_ISSUE_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Title" htmlFor="issue-title" className="sm:col-span-2">
          <input
            id="issue-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Roof leak above the master bedroom"
          />
        </Field>

        <Field label="Details" htmlFor="issue-body" hint="Optional" className="sm:col-span-2">
          <textarea
            id="issue-body"
            name="body"
            rows={3}
            maxLength={4000}
            className={inputClass}
            placeholder="What was raised, and when it was noticed"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Logging…" : "Log issue"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function RespondToIssueForm({
  projectId,
  issue,
}: {
  projectId: string;
  issue: ClientIssueRecord;
}) {
  const [state, formAction, pending] = useActionState(
    respondToClientIssueAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="issueId" value={issue.id} />

      <Field label="Response" htmlFor={`response-${issue.id}`}>
        <textarea
          id={`response-${issue.id}`}
          name="response"
          rows={2}
          required
          maxLength={4000}
          className={inputClass}
          defaultValue={issue.response ?? ""}
          placeholder="Answer the client or record the action taken"
        />
      </Field>

      <div className="flex flex-wrap items-end gap-3">
        <Field label="Status" htmlFor={`issue-status-${issue.id}`} className="w-48">
          <select
            id={`issue-status-${issue.id}`}
            name="status"
            defaultValue={issue.status}
            className={selectClass}
          >
            {CLIENT_ISSUE_STATUSES.map((status) => (
              <option key={status} value={status}>
                {CLIENT_ISSUE_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <div className="pb-1">
          <Button type="submit" variant="secondary" disabled={pending}>
            {pending ? "Saving…" : "Save response"}
          </Button>
        </div>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteIssueButton({
  projectId,
  issueId,
  title,
}: {
  projectId: string;
  issueId: string;
  title: string;
}) {
  const [state, formAction, pending] = useActionState(deleteClientIssueAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="issueId" value={issueId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : `Remove ${title}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Inspections                                                         */
/* ------------------------------------------------------------------ */

export function ScheduleInspectionForm({
  projectId,
  units,
  stakeholders,
}: {
  projectId: string;
  units: UnitOption[];
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(createInspectionAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Type" htmlFor="inspection-type">
          <select
            id="inspection-type"
            name="inspectionType"
            defaultValue="SNAGGING"
            className={selectClass}
          >
            {INSPECTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {INSPECTION_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status" htmlFor="inspection-status">
          <select
            id="inspection-status"
            name="status"
            defaultValue="SCHEDULED"
            className={selectClass}
          >
            {INSPECTION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {INSPECTION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Scheduled for" htmlFor="inspection-date" hint="Optional">
          <input id="inspection-date" name="scheduledFor" type="date" className={inputClass} />
        </Field>

        <Field label="Unit" htmlFor="inspection-unit" hint="Optional">
          <select id="inspection-unit" name="unitId" className={selectClass}>
            <option value="">Whole project</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Client" htmlFor="inspection-stakeholder" hint="Optional">
          <select id="inspection-stakeholder" name="stakeholderId" className={selectClass}>
            <OptionalClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Inspector" htmlFor="inspection-inspector" hint="Optional">
          <input
            id="inspection-inspector"
            name="inspectorName"
            maxLength={160}
            className={inputClass}
            placeholder="Ada Lovelace"
          />
        </Field>

        <Field label="Open snags" htmlFor="inspection-snags" hint="Default 0">
          <input
            id="inspection-snags"
            name="openSnags"
            type="number"
            min={0}
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field
          label="Findings"
          htmlFor="inspection-findings"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-2"
        >
          <input
            id="inspection-findings"
            name="findings"
            maxLength={4000}
            className={inputClass}
            placeholder="Summary of the inspection"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Scheduling…" : "Record inspection"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateInspectionForm({
  projectId,
  inspection,
}: {
  projectId: string;
  inspection: InspectionRecord;
}) {
  const [state, formAction, pending] = useActionState(updateInspectionAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="inspectionId" value={inspection.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Status" htmlFor={`inspection-status-${inspection.id}`}>
          <select
            id={`inspection-status-${inspection.id}`}
            name="status"
            defaultValue={inspection.status}
            className={selectClass}
          >
            {INSPECTION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {INSPECTION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Completed" htmlFor={`inspection-completed-${inspection.id}`} hint="Optional">
          <input
            id={`inspection-completed-${inspection.id}`}
            name="completedAt"
            type="date"
            defaultValue={inspection.completedAt ? inspection.completedAt.slice(0, 10) : ""}
            className={inputClass}
          />
        </Field>

        <Field label="Open snags" htmlFor={`inspection-snags-${inspection.id}`}>
          <input
            id={`inspection-snags-${inspection.id}`}
            name="openSnags"
            type="number"
            min={0}
            defaultValue={inspection.openSnags}
            className={inputClass}
          />
        </Field>

        <Field label="Findings" htmlFor={`inspection-findings-${inspection.id}`} hint="Optional">
          <input
            id={`inspection-findings-${inspection.id}`}
            name="findings"
            maxLength={4000}
            defaultValue={inspection.findings ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save inspection"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteInspectionButton({
  projectId,
  inspectionId,
  label,
}: {
  projectId: string;
  inspectionId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deleteInspectionAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="inspectionId" value={inspectionId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : `Remove ${label}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Handover checklist                                                  */
/* ------------------------------------------------------------------ */

export function AddHandoverStepForm({
  projectId,
  stakeholders,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(createHandoverItemAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Step" htmlFor="handover-label" className="sm:col-span-2 lg:col-span-2">
          <input
            id="handover-label"
            name="label"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Hand over keys and access cards"
          />
        </Field>

        <Field label="Owner" htmlFor="handover-owner" hint="Optional">
          <input
            id="handover-owner"
            name="owner"
            maxLength={160}
            className={inputClass}
            placeholder="Site supervisor"
          />
        </Field>

        <Field label="Status" htmlFor="handover-status">
          <select id="handover-status" name="status" defaultValue="PENDING" className={selectClass}>
            {HANDOVER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {HANDOVER_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Sequence" htmlFor="handover-sequence" hint="Optional">
          <input
            id="handover-sequence"
            name="sequence"
            type="number"
            min={1}
            className={inputClass}
            placeholder="1"
          />
        </Field>

        <Field label="Client" htmlFor="handover-stakeholder" hint="Optional">
          <select id="handover-stakeholder" name="stakeholderId" className={selectClass}>
            <OptionalClientOptions stakeholders={stakeholders} />
          </select>
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add step"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateHandoverStepForm({
  projectId,
  item,
}: {
  projectId: string;
  item: HandoverItemRecord;
}) {
  const [state, formAction, pending] = useActionState(updateHandoverItemAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="handoverItemId" value={item.id} />

      <Field label="Status" htmlFor={`handover-status-${item.id}`} className="w-44">
        <select
          id={`handover-status-${item.id}`}
          name="status"
          defaultValue={item.status}
          className={selectClass}
        >
          {HANDOVER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {HANDOVER_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Completed" htmlFor={`handover-completed-${item.id}`} className="w-44">
        <input
          id={`handover-completed-${item.id}`}
          name="completedAt"
          type="date"
          defaultValue={item.completedAt ? item.completedAt.slice(0, 10) : ""}
          className={inputClass}
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteHandoverStepButton({
  projectId,
  handoverItemId,
  label,
}: {
  projectId: string;
  handoverItemId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deleteHandoverItemAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="handoverItemId" value={handoverItemId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : `Remove ${label}`}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
