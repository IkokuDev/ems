"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import {
  ALLOCATION_STATUSES,
  CLIENT_ISSUE_CATEGORIES,
  CLIENT_ISSUE_STATUSES,
  CLIENT_LIFECYCLE_STAGES,
  ENQUIRY_CLIENT_TYPES,
  ENQUIRY_INTENDED_USES,
  ENQUIRY_PROFILES,
  ENQUIRY_SOURCES,
  ENQUIRY_STATUSES,
  HANDOVER_STATUSES,
  INSPECTION_STATUSES,
  INSPECTION_TYPES,
  REFUND_STATUSES,
  RESERVATION_STATUSES,
  SITE_VISIT_STATUSES,
  SITE_VISIT_TYPES,
  TRANSACTION_DOCUMENT_GROUPS,
  TRANSACTION_DOCUMENT_STATUSES,
  TRANSACTION_DOCUMENT_TYPES,
} from "@ems/domain";
import type {
  AllocationRecord,
  ClientEnquiryRecord,
  ClientIssueRecord,
  HandoverItemRecord,
  InspectionRecord,
  ReservationRecord,
  SiteVisitRecord,
  StakeholderRecord,
  TransactionDocumentRecord,
} from "@/lib/api";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  ALLOCATION_STATUS_LABELS,
  CLIENT_ISSUE_CATEGORY_LABELS,
  CLIENT_ISSUE_STATUS_LABELS,
  CLIENT_LIFECYCLE_STAGE_LABELS,
  ENQUIRY_CLIENT_TYPE_LABELS,
  ENQUIRY_INTENDED_USE_LABELS,
  ENQUIRY_PROFILE_LABELS,
  ENQUIRY_SOURCE_LABELS,
  ENQUIRY_STATUS_LABELS,
  HANDOVER_STATUS_LABELS,
  INSPECTION_STATUS_LABELS,
  INSPECTION_TYPE_LABELS,
  REFUND_STATUS_LABELS,
  RESERVATION_STATUS_LABELS,
  SITE_VISIT_STATUS_LABELS,
  SITE_VISIT_TYPE_LABELS,
  TRANSACTION_DOCUMENT_GROUP_LABELS,
  TRANSACTION_DOCUMENT_STATUS_LABELS,
  TRANSACTION_DOCUMENT_TYPE_LABELS,
} from "@/lib/labels";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createAllocationAction,
  createClientEnquiryAction,
  createClientIssueAction,
  createHandoverItemAction,
  createInspectionAction,
  createReservationAction,
  createSiteVisitAction,
  createTransactionDocumentAction,
  deleteAllocationAction,
  deleteClientEnquiryAction,
  deleteClientIssueAction,
  deleteHandoverItemAction,
  deleteInspectionAction,
  deleteReservationAction,
  deleteSiteVisitAction,
  deleteTransactionDocumentAction,
  respondToClientIssueAction,
  setAllocationStatusAction,
  setClientEnquiryStatusAction,
  setReservationStatusAction,
  setSiteVisitStatusAction,
  setTransactionDocumentStatusAction,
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

/* ------------------------------------------------------------------ */
/* Enquiries (prospects)                                               */
/* ------------------------------------------------------------------ */

export function RecordEnquiryForm({
  projectId,
  currency,
  stakeholders,
}: {
  projectId: string;
  currency: string;
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    createClientEnquiryAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="currency" value={currency} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field
          label="Contact name"
          htmlFor="enquiry-contact"
          className="sm:col-span-2 lg:col-span-2"
        >
          <input
            id="enquiry-contact"
            name="contactName"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Amina Bello"
          />
        </Field>

        <Field label="Source" htmlFor="enquiry-source">
          <select id="enquiry-source" name="source" defaultValue="WALK_IN" className={selectClass}>
            {ENQUIRY_SOURCES.map((source) => (
              <option key={source} value={source}>
                {ENQUIRY_SOURCE_LABELS[source]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Client type" htmlFor="enquiry-client-type">
          <select
            id="enquiry-client-type"
            name="clientType"
            defaultValue="INDIVIDUAL"
            className={selectClass}
          >
            {ENQUIRY_CLIENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {ENQUIRY_CLIENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Intended use" htmlFor="enquiry-intended-use">
          <select
            id="enquiry-intended-use"
            name="intendedUse"
            defaultValue="HOME"
            className={selectClass}
          >
            {ENQUIRY_INTENDED_USES.map((use) => (
              <option key={use} value={use}>
                {ENQUIRY_INTENDED_USE_LABELS[use]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Profile" htmlFor="enquiry-profile">
          <select id="enquiry-profile" name="profile" defaultValue="LOCAL" className={selectClass}>
            {ENQUIRY_PROFILES.map((profile) => (
              <option key={profile} value={profile}>
                {ENQUIRY_PROFILE_LABELS[profile]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Email" htmlFor="enquiry-email" hint="Optional">
          <input
            id="enquiry-email"
            name="contactEmail"
            type="email"
            maxLength={200}
            className={inputClass}
            placeholder="amina@example.com"
          />
        </Field>

        <Field label="Phone" htmlFor="enquiry-phone" hint="Optional">
          <input
            id="enquiry-phone"
            name="contactPhone"
            maxLength={40}
            className={inputClass}
            placeholder="+234 800 000 0000"
          />
        </Field>

        <Field label="Referral name" htmlFor="enquiry-referral" hint="Optional">
          <input
            id="enquiry-referral"
            name="referralName"
            maxLength={200}
            className={inputClass}
            placeholder="Who referred them"
          />
        </Field>

        <Field label="Preferred location" htmlFor="enquiry-location" hint="Optional">
          <input
            id="enquiry-location"
            name="preferredLocation"
            maxLength={200}
            className={inputClass}
            placeholder="Lekki Phase 1"
          />
        </Field>

        <Field label="Preferred property" htmlFor="enquiry-property" hint="Optional">
          <input
            id="enquiry-property"
            name="preferredProperty"
            maxLength={200}
            className={inputClass}
            placeholder="4-bedroom terrace"
          />
        </Field>

        <Field label="Budget from" htmlFor="enquiry-budget-min" hint={`In ${currency}`}>
          <input
            id="enquiry-budget-min"
            name="budgetMinAmount"
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field label="Budget to" htmlFor="enquiry-budget-max" hint={`In ${currency}`}>
          <input
            id="enquiry-budget-max"
            name="budgetMaxAmount"
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field label="Payment preference" htmlFor="enquiry-payment" hint="Optional">
          <input
            id="enquiry-payment"
            name="paymentPreference"
            maxLength={200}
            className={inputClass}
            placeholder="Outright / mortgage / instalments"
          />
        </Field>

        <Field label="Existing client" htmlFor="enquiry-stakeholder" hint="Optional">
          <select id="enquiry-stakeholder" name="stakeholderId" className={selectClass}>
            <OptionalClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Next action" htmlFor="enquiry-next-action" hint="Optional">
          <input
            id="enquiry-next-action"
            name="nextAction"
            maxLength={500}
            className={inputClass}
            placeholder="Call back to book a viewing"
          />
        </Field>

        <Field label="Follow up on" htmlFor="enquiry-follow-up" hint="Optional">
          <input id="enquiry-follow-up" name="followUpDate" type="date" className={inputClass} />
        </Field>

        <Field
          label="Notes"
          htmlFor="enquiry-notes"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id="enquiry-notes"
            name="notes"
            rows={2}
            maxLength={4000}
            className={inputClass}
            placeholder="Anything else worth recording about the prospect"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Record enquiry"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateEnquiryStatusForm({
  projectId,
  enquiry,
  stakeholders,
}: {
  projectId: string;
  enquiry: ClientEnquiryRecord;
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    setClientEnquiryStatusAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="enquiryId" value={enquiry.id} />

      <Field label="Status" htmlFor={`enquiry-status-${enquiry.id}`} className="w-48">
        <select
          id={`enquiry-status-${enquiry.id}`}
          name="status"
          defaultValue={enquiry.status}
          className={selectClass}
        >
          {ENQUIRY_STATUSES.map((status) => (
            <option key={status} value={status}>
              {ENQUIRY_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Convert to client"
        htmlFor={`enquiry-convert-${enquiry.id}`}
        hint="Used when the status becomes Converted"
        className="w-64"
      >
        <select
          id={`enquiry-convert-${enquiry.id}`}
          name="stakeholderId"
          defaultValue={enquiry.stakeholderId ?? ""}
          className={selectClass}
        >
          <OptionalClientOptions stakeholders={stakeholders} />
        </select>
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Update enquiry"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteEnquiryButton({
  projectId,
  enquiryId,
  label,
}: {
  projectId: string;
  enquiryId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteClientEnquiryAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="enquiryId" value={enquiryId} />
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
/* Site visits                                                         */
/* ------------------------------------------------------------------ */

export function RecordSiteVisitForm({
  projectId,
  units,
  stakeholders,
}: {
  projectId: string;
  units: UnitOption[];
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(createSiteVisitAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Type" htmlFor="visit-type">
          <select id="visit-type" name="type" defaultValue="PHYSICAL" className={selectClass}>
            {SITE_VISIT_TYPES.map((type) => (
              <option key={type} value={type}>
                {SITE_VISIT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Client" htmlFor="visit-stakeholder" hint="Optional">
          <select id="visit-stakeholder" name="stakeholderId" className={selectClass}>
            <OptionalClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Unit" htmlFor="visit-unit" hint="Optional">
          <select id="visit-unit" name="unitId" className={selectClass}>
            <option value="">Whole project</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Plot reference" htmlFor="visit-plot" hint="Optional">
          <input
            id="visit-plot"
            name="plotReference"
            maxLength={160}
            className={inputClass}
            placeholder="Plot 14"
          />
        </Field>

        <Field label="Requested for" htmlFor="visit-requested" hint="Optional">
          <input id="visit-requested" name="requestedDate" type="date" className={inputClass} />
        </Field>

        <Field label="Confirmed for" htmlFor="visit-confirmed" hint="Optional">
          <input id="visit-confirmed" name="confirmedDate" type="date" className={inputClass} />
        </Field>

        <Field label="Meeting link" htmlFor="visit-link" hint="For a virtual visit">
          <input
            id="visit-link"
            name="meetingLink"
            maxLength={2000}
            className={inputClass}
            placeholder="https://meet.example.com/abc-defg"
          />
        </Field>

        <Field label="Attendees" htmlFor="visit-attendees" hint="Optional">
          <input
            id="visit-attendees"
            name="attendees"
            maxLength={500}
            className={inputClass}
            placeholder="Amina, her brother"
          />
        </Field>

        <Field label="Notes" htmlFor="visit-notes" hint="Optional">
          <input
            id="visit-notes"
            name="notes"
            maxLength={4000}
            className={inputClass}
            placeholder="What to prepare before the visit"
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Record site visit"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateSiteVisitForm({
  projectId,
  visit,
}: {
  projectId: string;
  visit: SiteVisitRecord;
}) {
  const [state, formAction, pending] = useActionState(setSiteVisitStatusAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="visitId" value={visit.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Status" htmlFor={`visit-status-${visit.id}`}>
          <select
            id={`visit-status-${visit.id}`}
            name="status"
            defaultValue={visit.status}
            className={selectClass}
          >
            {SITE_VISIT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {SITE_VISIT_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Confirmed for" htmlFor={`visit-confirmed-${visit.id}`} hint="Optional">
          <input
            id={`visit-confirmed-${visit.id}`}
            name="confirmedDate"
            type="date"
            defaultValue={visit.confirmedDate ? visit.confirmedDate.slice(0, 10) : ""}
            className={inputClass}
          />
        </Field>

        <Field label="Meeting link" htmlFor={`visit-link-${visit.id}`} hint="Optional">
          <input
            id={`visit-link-${visit.id}`}
            name="meetingLink"
            maxLength={2000}
            defaultValue={visit.meetingLink ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Advance to" htmlFor={`visit-stage-${visit.id}`} hint="Optional">
          <select
            id={`visit-stage-${visit.id}`}
            name="nextStage"
            defaultValue={visit.nextStage ?? ""}
            className={selectClass}
          >
            <option value="">Leave unchanged</option>
            {CLIENT_LIFECYCLE_STAGES.map((stage) => (
              <option key={stage} value={stage}>
                {CLIENT_LIFECYCLE_STAGE_LABELS[stage]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Client questions" htmlFor={`visit-questions-${visit.id}`} hint="Optional">
          <input
            id={`visit-questions-${visit.id}`}
            name="clientQuestions"
            maxLength={4000}
            defaultValue={visit.clientQuestions ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Outcome" htmlFor={`visit-outcome-${visit.id}`} hint="Optional">
          <input
            id={`visit-outcome-${visit.id}`}
            name="outcome"
            maxLength={4000}
            defaultValue={visit.outcome ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Follow-up action" htmlFor={`visit-follow-up-${visit.id}`} hint="Optional">
          <input
            id={`visit-follow-up-${visit.id}`}
            name="followUpAction"
            maxLength={1000}
            defaultValue={visit.followUpAction ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save site visit"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteSiteVisitButton({
  projectId,
  visitId,
  label,
}: {
  projectId: string;
  visitId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deleteSiteVisitAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="visitId" value={visitId} />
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
/* Reservations                                                        */
/* ------------------------------------------------------------------ */

export function CreateReservationForm({
  projectId,
  currency,
  stakeholders,
  units,
  enquiries,
}: {
  projectId: string;
  currency: string;
  stakeholders: StakeholderRecord[];
  units: UnitOption[];
  enquiries: ClientEnquiryRecord[];
}) {
  const [state, formAction, pending] = useActionState(createReservationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="currency" value={currency} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="reservation-stakeholder">
          <select
            id="reservation-stakeholder"
            name="stakeholderId"
            required
            className={selectClass}
          >
            <option value="">Choose a client…</option>
            <ClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field
          label="Unit"
          htmlFor="reservation-unit"
          hint="Optional, but required to protect against conflicts"
        >
          <select id="reservation-unit" name="unitId" className={selectClass}>
            <option value="">No unit yet</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From enquiry" htmlFor="reservation-enquiry" hint="Optional">
          <select id="reservation-enquiry" name="enquiryId" className={selectClass}>
            <option value="">Not from an enquiry</option>
            {enquiries.map((enquiry) => (
              <option key={enquiry.id} value={enquiry.id}>
                {enquiry.contactName}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Reserved on" htmlFor="reservation-date" hint="Optional">
          <input id="reservation-date" name="reservationDate" type="date" className={inputClass} />
        </Field>

        <Field label="Expires on" htmlFor="reservation-expiry" hint="Optional">
          <input id="reservation-expiry" name="expiresAt" type="date" className={inputClass} />
        </Field>

        <Field label="Reservation amount" htmlFor="reservation-amount" hint={`In ${currency}`}>
          <input
            id="reservation-amount"
            name="reservationAmount"
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field label="Approved price" htmlFor="reservation-price" hint={`In ${currency}`}>
          <input
            id="reservation-price"
            name="approvedPrice"
            type="number"
            min={0}
            step="0.01"
            className={inputClass}
            placeholder="0"
          />
        </Field>

        <Field label="Payment plan" htmlFor="reservation-plan" hint="Optional">
          <input
            id="reservation-plan"
            name="paymentPlan"
            maxLength={2000}
            className={inputClass}
            placeholder="30% down, balance over 12 months"
          />
        </Field>

        <Field label="Finish specification" htmlFor="reservation-finish" hint="Optional">
          <input
            id="reservation-finish"
            name="finishSpecification"
            maxLength={2000}
            className={inputClass}
            placeholder="Standard finish"
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="clientVisible" className="h-4 w-4 rounded border-slate-300" />
        Show this reservation to the client
      </label>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Creating…" : "Create reservation"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateReservationStatusForm({
  projectId,
  reservation,
}: {
  projectId: string;
  reservation: ReservationRecord;
}) {
  const [state, formAction, pending] = useActionState(
    setReservationStatusAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="reservationId" value={reservation.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Status" htmlFor={`reservation-status-${reservation.id}`}>
          <select
            id={`reservation-status-${reservation.id}`}
            name="status"
            defaultValue={reservation.status}
            className={selectClass}
          >
            {RESERVATION_STATUSES.map((status) => (
              <option key={status} value={status}>
                {RESERVATION_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Refund status"
          htmlFor={`reservation-refund-${reservation.id}`}
          hint="On cancellation"
        >
          <select
            id={`reservation-refund-${reservation.id}`}
            name="refundStatus"
            defaultValue={reservation.refundStatus}
            className={selectClass}
          >
            {REFUND_STATUSES.map((status) => (
              <option key={status} value={status}>
                {REFUND_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Cancellation reason"
          htmlFor={`reservation-reason-${reservation.id}`}
          hint="Optional"
        >
          <input
            id={`reservation-reason-${reservation.id}`}
            name="cancellationReason"
            maxLength={2000}
            defaultValue={reservation.cancellationReason ?? ""}
            className={inputClass}
          />
        </Field>

        <Field
          label="Override note"
          htmlFor={`reservation-override-${reservation.id}`}
          hint="When a unit is already held"
        >
          <input
            id={`reservation-override-${reservation.id}`}
            name="overrideNote"
            maxLength={2000}
            defaultValue={reservation.overrideNote ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="override" className="h-4 w-4 rounded border-slate-300" />
        Override an existing active hold on this unit
      </label>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Update reservation"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteReservationButton({
  projectId,
  reservationId,
  label,
}: {
  projectId: string;
  reservationId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deleteReservationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="reservationId" value={reservationId} />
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
/* Allocations                                                         */
/* ------------------------------------------------------------------ */

export function CreateAllocationForm({
  projectId,
  stakeholders,
  units,
  reservations,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
  units: UnitOption[];
  reservations: ReservationRecord[];
}) {
  const [state, formAction, pending] = useActionState(createAllocationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Client" htmlFor="allocation-stakeholder">
          <select id="allocation-stakeholder" name="stakeholderId" required className={selectClass}>
            <option value="">Choose a client…</option>
            <ClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Unit" htmlFor="allocation-unit" hint="Optional">
          <select id="allocation-unit" name="unitId" className={selectClass}>
            <option value="">No unit yet</option>
            {units.map((unit) => (
              <option key={unit.id} value={unit.id}>
                {unit.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From reservation" htmlFor="allocation-reservation" hint="Optional">
          <select id="allocation-reservation" name="reservationId" className={selectClass}>
            <option value="">Not from a reservation</option>
            {reservations.map((reservation) => (
              <option key={reservation.id} value={reservation.id}>
                {reservation.unit?.name ?? reservation.stakeholder.name}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Allocated on" htmlFor="allocation-date" hint="Optional">
          <input id="allocation-date" name="allocatedOn" type="date" className={inputClass} />
        </Field>

        <Field label="Notes" htmlFor="allocation-notes" hint="Optional" className="sm:col-span-2">
          <input
            id="allocation-notes"
            name="notes"
            maxLength={4000}
            className={inputClass}
            placeholder="Reference the offer or allocation letter"
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="clientVisible" className="h-4 w-4 rounded border-slate-300" />
        Show this allocation to the client
      </label>

      <div>
        <Button type="submit" disabled={pending || stakeholders.length === 0}>
          {pending ? "Creating…" : "Create allocation"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateAllocationStatusForm({
  projectId,
  allocation,
}: {
  projectId: string;
  allocation: AllocationRecord;
}) {
  const [state, formAction, pending] = useActionState(
    setAllocationStatusAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="allocationId" value={allocation.id} />

      <Field label="Status" htmlFor={`allocation-status-${allocation.id}`} className="w-48">
        <select
          id={`allocation-status-${allocation.id}`}
          name="status"
          defaultValue={allocation.status}
          className={selectClass}
        >
          {ALLOCATION_STATUSES.map((status) => (
            <option key={status} value={status}>
              {ALLOCATION_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Cancellation reason"
        htmlFor={`allocation-reason-${allocation.id}`}
        hint="Optional"
        className="w-72"
      >
        <input
          id={`allocation-reason-${allocation.id}`}
          name="cancellationReason"
          maxLength={2000}
          defaultValue={allocation.cancellationReason ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Update allocation"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteAllocationButton({
  projectId,
  allocationId,
  label,
}: {
  projectId: string;
  allocationId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(deleteAllocationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="allocationId" value={allocationId} />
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
/* Transaction documents (checklist)                                   */
/* ------------------------------------------------------------------ */

export function AddTransactionDocumentForm({
  projectId,
  stakeholders,
}: {
  projectId: string;
  stakeholders: StakeholderRecord[];
}) {
  const [state, formAction, pending] = useActionState(
    createTransactionDocumentAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Title" htmlFor="checklist-title" className="sm:col-span-2 lg:col-span-2">
          <input
            id="checklist-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Signed reservation form"
          />
        </Field>

        <Field label="Type" htmlFor="checklist-type">
          <select id="checklist-type" name="type" defaultValue="OTHER" className={selectClass}>
            {TRANSACTION_DOCUMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {TRANSACTION_DOCUMENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Stage" htmlFor="checklist-group" hint="Where this sits in the paperwork">
          <select id="checklist-group" name="group" defaultValue="OTHER" className={selectClass}>
            {TRANSACTION_DOCUMENT_GROUPS.map((group) => (
              <option key={group} value={group}>
                {TRANSACTION_DOCUMENT_GROUP_LABELS[group]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Client" htmlFor="checklist-stakeholder" hint="Optional">
          <select id="checklist-stakeholder" name="stakeholderId" className={selectClass}>
            <OptionalClientOptions stakeholders={stakeholders} />
          </select>
        </Field>

        <Field label="Due" htmlFor="checklist-due" hint="Optional">
          <input id="checklist-due" name="dueDate" type="date" className={inputClass} />
        </Field>

        <Field label="Notes" htmlFor="checklist-notes" hint="Optional">
          <input
            id="checklist-notes"
            name="notes"
            maxLength={4000}
            className={inputClass}
            placeholder="What is still needed from the client"
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="clientVisible" className="h-4 w-4 rounded border-slate-300" />
        Show this item to the client
      </label>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Adding…" : "Add checklist item"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateTransactionDocumentStatusForm({
  projectId,
  transactionDocument,
}: {
  projectId: string;
  transactionDocument: TransactionDocumentRecord;
}) {
  const [state, formAction, pending] = useActionState(
    setTransactionDocumentStatusAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transactionDocumentId" value={transactionDocument.id} />

      <Field label="Status" htmlFor={`checklist-status-${transactionDocument.id}`} className="w-48">
        <select
          id={`checklist-status-${transactionDocument.id}`}
          name="status"
          defaultValue={transactionDocument.status}
          className={selectClass}
        >
          {TRANSACTION_DOCUMENT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {TRANSACTION_DOCUMENT_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Reason"
        htmlFor={`checklist-reason-${transactionDocument.id}`}
        hint="For a rejection or waiver"
        className="w-72"
      >
        <input
          id={`checklist-reason-${transactionDocument.id}`}
          name="reason"
          maxLength={2000}
          className={inputClass}
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Update status"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteTransactionDocumentButton({
  projectId,
  transactionDocumentId,
  label,
}: {
  projectId: string;
  transactionDocumentId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(
    deleteTransactionDocumentAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transactionDocumentId" value={transactionDocumentId} />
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
