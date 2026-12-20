"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import {
  ESTATE_ANNOUNCEMENT_CATEGORIES,
  ESTATE_ASSET_CATEGORIES,
  ESTATE_ASSET_STATUSES,
  MANAGEMENT_TRANSFER_ITEM_STATUSES,
  MANAGEMENT_TRANSFER_TYPES,
  SERVICE_REQUEST_CATEGORIES,
  SERVICE_REQUEST_PRIORITIES,
} from "@ems/domain";
import type {
  EstateAnnouncementRecord,
  EstateAssetRecord,
  ManagementTransferItemRecord,
  ManagementTransferRecord,
  ServiceChargeRecord,
  ServiceRequestRecord,
} from "@/lib/api";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  ESTATE_ANNOUNCEMENT_CATEGORY_LABELS,
  ESTATE_ASSET_CATEGORY_LABELS,
  ESTATE_ASSET_STATUS_LABELS,
  MANAGEMENT_TRANSFER_ITEM_STATUS_LABELS,
  MANAGEMENT_TRANSFER_TYPE_LABELS,
  SERVICE_REQUEST_CATEGORY_LABELS,
  SERVICE_REQUEST_PRIORITY_LABELS,
} from "@/lib/labels";
import { EMPTY_ACTION_STATE } from "./action-state";
import type { ActionState } from "./action-state";
import {
  acknowledgeServiceRequestAction,
  addManagementTransferItemAction,
  archiveEstateAnnouncementAction,
  assignServiceRequestAction,
  cancelManagementTransferAction,
  cancelServiceRequestAction,
  closeServiceRequestAction,
  completeManagementTransferAction,
  createEstateAnnouncementAction,
  createEstateAssetAction,
  createManagementTransferAction,
  createServiceChargeAction,
  createServiceRequestAction,
  deleteEstateAnnouncementAction,
  deleteEstateAssetAction,
  deleteManagementTransferAction,
  deleteServiceChargeAction,
  deleteServiceRequestAction,
  issueServiceChargeAction,
  payServiceChargeAction,
  publishEstateAnnouncementAction,
  resolveServiceRequestAction,
  startManagementTransferAction,
  updateEstateAnnouncementAction,
  updateEstateAssetAction,
  updateManagementTransferAction,
  updateManagementTransferItemAction,
  updateServiceChargeAction,
  updateServiceRequestAction,
  voidServiceChargeAction,
} from "./actions";

/**
 * Estate-operations forms.
 *
 * These manage the shared estate records — the assets everyone has an interest
 * in, the jobs raised against them, the notices residents receive, the service
 * charges raised on a unit, and the handover of responsibility between parties.
 * A form only hides what the viewer's role cannot do; the API re-checks every
 * request against the caller's organisation and permission.
 */

/** A lightweight option the page assembles from the project structure. */
export interface EstateOption {
  id: string;
  name: string;
}

type MutationAction = (state: ActionState, formData: FormData) => Promise<ActionState>;

function OptionList({ options }: { options: EstateOption[] }) {
  return (
    <>
      {options.map((option) => (
        <option key={option.id} value={option.id}>
          {option.name}
        </option>
      ))}
    </>
  );
}

/**
 * A small form for a single mutation guarded by hidden fields — publishing a
 * notice, acknowledging a request, removing a record. The label changes while
 * the action is in flight.
 */
function ActionForm({
  action,
  fields,
  submitLabel,
  pendingLabel,
  variant = "secondary",
  danger = false,
  inline = false,
}: {
  action: MutationAction;
  fields: Record<string, string>;
  submitLabel: string;
  pendingLabel: string;
  variant?: "primary" | "secondary" | "ghost";
  danger?: boolean;
  inline?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, EMPTY_ACTION_STATE);

  return (
    <form
      action={formAction}
      className={inline ? "inline-flex flex-col items-end gap-1" : "flex flex-col gap-2"}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      {danger ? (
        <button
          type="submit"
          disabled={pending}
          className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
        >
          {pending ? pendingLabel : submitLabel}
        </button>
      ) : (
        <div>
          <Button type="submit" variant={variant} disabled={pending}>
            {pending ? pendingLabel : submitLabel}
          </Button>
        </div>
      )}

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Shared assets                                                       */
/* ------------------------------------------------------------------ */

export function CreateEstateAssetForm({
  projectId,
  buildings,
}: {
  projectId: string;
  buildings: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(createEstateAssetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Name" htmlFor="estate-asset-name">
          <input
            id="estate-asset-name"
            name="name"
            required
            maxLength={160}
            className={inputClass}
            placeholder="Communal borehole and pump house"
          />
        </Field>

        <Field label="Category" htmlFor="estate-asset-category">
          <select
            id="estate-asset-category"
            name="category"
            defaultValue="OTHER"
            className={selectClass}
          >
            {ESTATE_ASSET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ESTATE_ASSET_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status" htmlFor="estate-asset-status">
          <select
            id="estate-asset-status"
            name="status"
            defaultValue="PLANNED"
            className={selectClass}
          >
            {ESTATE_ASSET_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ESTATE_ASSET_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Building" htmlFor="estate-asset-building" hint="Optional">
          <select id="estate-asset-building" name="buildingId" className={selectClass}>
            <option value="">Whole estate</option>
            <OptionList options={buildings} />
          </select>
        </Field>

        <Field label="Location" htmlFor="estate-asset-location" hint="Optional">
          <input
            id="estate-asset-location"
            name="location"
            maxLength={200}
            className={inputClass}
            placeholder="Behind block C"
          />
        </Field>

        <Field label="Quantity" htmlFor="estate-asset-quantity" hint="Optional">
          <input
            id="estate-asset-quantity"
            name="quantity"
            type="number"
            min={0}
            className={inputClass}
          />
        </Field>

        <Field
          label="Notes"
          htmlFor="estate-asset-notes"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id="estate-asset-notes"
            name="notes"
            rows={2}
            maxLength={2000}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Add shared asset"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditEstateAssetForm({
  projectId,
  asset,
  buildings,
}: {
  projectId: string;
  asset: EstateAssetRecord;
  buildings: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(updateEstateAssetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="estateAssetId" value={asset.id} />

      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Name" htmlFor={`estate-asset-name-${asset.id}`}>
          <input
            id={`estate-asset-name-${asset.id}`}
            name="name"
            required
            maxLength={160}
            defaultValue={asset.name}
            className={inputClass}
          />
        </Field>

        <Field label="Category" htmlFor={`estate-asset-category-${asset.id}`}>
          <select
            id={`estate-asset-category-${asset.id}`}
            name="category"
            defaultValue={asset.category}
            className={selectClass}
          >
            {ESTATE_ASSET_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ESTATE_ASSET_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status" htmlFor={`estate-asset-status-${asset.id}`}>
          <select
            id={`estate-asset-status-${asset.id}`}
            name="status"
            defaultValue={asset.status}
            className={selectClass}
          >
            {ESTATE_ASSET_STATUSES.map((status) => (
              <option key={status} value={status}>
                {ESTATE_ASSET_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Building" htmlFor={`estate-asset-building-${asset.id}`} hint="Optional">
          <select
            id={`estate-asset-building-${asset.id}`}
            name="buildingId"
            defaultValue={asset.buildingId ?? ""}
            className={selectClass}
          >
            <option value="">Whole estate</option>
            <OptionList options={buildings} />
          </select>
        </Field>

        <Field label="Location" htmlFor={`estate-asset-location-${asset.id}`} hint="Optional">
          <input
            id={`estate-asset-location-${asset.id}`}
            name="location"
            maxLength={200}
            defaultValue={asset.location ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Quantity" htmlFor={`estate-asset-quantity-${asset.id}`} hint="Optional">
          <input
            id={`estate-asset-quantity-${asset.id}`}
            name="quantity"
            type="number"
            min={0}
            defaultValue={asset.quantity}
            className={inputClass}
          />
        </Field>

        <Field
          label="Notes"
          htmlFor={`estate-asset-notes-${asset.id}`}
          hint="Optional"
          className="sm:col-span-2"
        >
          <textarea
            id={`estate-asset-notes-${asset.id}`}
            name="notes"
            rows={2}
            maxLength={2000}
            defaultValue={asset.notes ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save asset"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteEstateAssetButton({
  projectId,
  assetId,
  name,
}: {
  projectId: string;
  assetId: string;
  name: string;
}) {
  return (
    <ActionForm
      action={deleteEstateAssetAction}
      fields={{ projectId, estateAssetId: assetId }}
      submitLabel={`Remove ${name}`}
      pendingLabel="Removing…"
      danger
      inline
    />
  );
}

/* ------------------------------------------------------------------ */
/* Service requests                                                    */
/* ------------------------------------------------------------------ */

export function RaiseServiceRequestForm({
  projectId,
  units,
  estateAssets,
  stakeholders,
}: {
  projectId: string;
  units: EstateOption[];
  estateAssets: EstateOption[];
  stakeholders: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(
    createServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Private unit" htmlFor="service-request-unit" hint="A resident's own unit">
          <select id="service-request-unit" name="unitId" className={selectClass}>
            <option value="">Not a private unit</option>
            <OptionList options={units} />
          </select>
        </Field>

        <Field label="Shared asset" htmlFor="service-request-asset" hint="Or a shared asset">
          <select id="service-request-asset" name="estateAssetId" className={selectClass}>
            <option value="">Not a shared asset</option>
            <OptionList options={estateAssets} />
          </select>
        </Field>

        <Field label="Linked client" htmlFor="service-request-stakeholder" hint="Optional">
          <select id="service-request-stakeholder" name="stakeholderId" className={selectClass}>
            <option value="">Not linked to a client</option>
            <OptionList options={stakeholders} />
          </select>
        </Field>

        <Field label="Category" htmlFor="service-request-category">
          <select
            id="service-request-category"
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

        <Field label="Priority" htmlFor="service-request-priority">
          <select
            id="service-request-priority"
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

        <Field label="Title" htmlFor="service-request-title">
          <input
            id="service-request-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Street light out on the east walkway"
          />
        </Field>

        <Field
          label="Details"
          htmlFor="service-request-description"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id="service-request-description"
            name="description"
            rows={3}
            maxLength={4000}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Raising…" : "Raise request"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditServiceRequestForm({
  projectId,
  request,
}: {
  projectId: string;
  request: ServiceRequestRecord;
}) {
  const [state, formAction, pending] = useActionState(
    updateServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceRequestId" value={request.id} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          label="Title"
          htmlFor={`service-request-title-${request.id}`}
          className="sm:col-span-3"
        >
          <input
            id={`service-request-title-${request.id}`}
            name="title"
            required
            maxLength={200}
            defaultValue={request.title}
            className={inputClass}
          />
        </Field>

        <Field label="Category" htmlFor={`service-request-category-${request.id}`}>
          <select
            id={`service-request-category-${request.id}`}
            name="category"
            defaultValue={request.category}
            className={selectClass}
          >
            {SERVICE_REQUEST_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {SERVICE_REQUEST_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Priority" htmlFor={`service-request-priority-${request.id}`}>
          <select
            id={`service-request-priority-${request.id}`}
            name="priority"
            defaultValue={request.priority}
            className={selectClass}
          >
            {SERVICE_REQUEST_PRIORITIES.map((priority) => (
              <option key={priority} value={priority}>
                {SERVICE_REQUEST_PRIORITY_LABELS[priority]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Details"
          htmlFor={`service-request-description-${request.id}`}
          hint="Optional"
          className="sm:col-span-3"
        >
          <textarea
            id={`service-request-description-${request.id}`}
            name="description"
            rows={2}
            maxLength={4000}
            defaultValue={request.description ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save request"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function AssignServiceRequestForm({
  projectId,
  request,
  assignees,
}: {
  projectId: string;
  request: ServiceRequestRecord;
  assignees: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(
    assignServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceRequestId" value={request.id} />

      <Field label="Assign to" htmlFor={`service-request-assignee-${request.id}`} className="w-56">
        <select
          id={`service-request-assignee-${request.id}`}
          name="assignedToUserId"
          defaultValue={request.assignedToUserId ?? ""}
          className={selectClass}
        >
          <option value="">Unassigned</option>
          <OptionList options={assignees} />
        </select>
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Set assignee"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function ResolveServiceRequestForm({
  projectId,
  request,
}: {
  projectId: string;
  request: ServiceRequestRecord;
}) {
  const [state, formAction, pending] = useActionState(
    resolveServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceRequestId" value={request.id} />

      <Field
        label="Resolution"
        htmlFor={`service-request-resolution-${request.id}`}
        className="grow"
      >
        <textarea
          id={`service-request-resolution-${request.id}`}
          name="resolutionNote"
          rows={2}
          required
          maxLength={4000}
          className={inputClass}
          defaultValue={request.resolutionNote ?? ""}
          placeholder="What was done"
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Mark resolved"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function CancelServiceRequestForm({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  const [state, formAction, pending] = useActionState(
    cancelServiceRequestAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceRequestId" value={requestId} />

      <Field label="Reason" htmlFor={`service-request-cancel-${requestId}`} className="w-64">
        <input
          id={`service-request-cancel-${requestId}`}
          name="cancellationReason"
          maxLength={500}
          className={inputClass}
          placeholder="Optional"
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="ghost" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel request"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function AcknowledgeServiceRequestButton({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  return (
    <ActionForm
      action={acknowledgeServiceRequestAction}
      fields={{ projectId, serviceRequestId: requestId }}
      submitLabel="Acknowledge"
      pendingLabel="Saving…"
    />
  );
}

export function CloseServiceRequestButton({
  projectId,
  requestId,
}: {
  projectId: string;
  requestId: string;
}) {
  return (
    <ActionForm
      action={closeServiceRequestAction}
      fields={{ projectId, serviceRequestId: requestId }}
      submitLabel="Close"
      pendingLabel="Closing…"
    />
  );
}

export function DeleteServiceRequestButton({
  projectId,
  requestId,
  title,
}: {
  projectId: string;
  requestId: string;
  title: string;
}) {
  return (
    <ActionForm
      action={deleteServiceRequestAction}
      fields={{ projectId, serviceRequestId: requestId }}
      submitLabel={`Remove ${title}`}
      pendingLabel="Removing…"
      danger
      inline
    />
  );
}

/* ------------------------------------------------------------------ */
/* Estate notices                                                      */
/* ------------------------------------------------------------------ */

export function DraftAnnouncementForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(
    createEstateAnnouncementAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Title" htmlFor="announcement-title" className="sm:col-span-2">
          <input
            id="announcement-title"
            name="title"
            required
            maxLength={200}
            className={inputClass}
            placeholder="Water maintenance on Saturday"
          />
        </Field>

        <Field label="Category" htmlFor="announcement-category">
          <select
            id="announcement-category"
            name="category"
            defaultValue="GENERAL"
            className={selectClass}
          >
            {ESTATE_ANNOUNCEMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ESTATE_ANNOUNCEMENT_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Notice" htmlFor="announcement-body" className="sm:col-span-3">
          <textarea
            id="announcement-body"
            name="body"
            rows={4}
            required
            maxLength={8000}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Drafting…" : "Draft notice"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditAnnouncementForm({
  projectId,
  announcement,
}: {
  projectId: string;
  announcement: EstateAnnouncementRecord;
}) {
  const [state, formAction, pending] = useActionState(
    updateEstateAnnouncementAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="announcementId" value={announcement.id} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Field
          label="Title"
          htmlFor={`announcement-title-${announcement.id}`}
          className="sm:col-span-2"
        >
          <input
            id={`announcement-title-${announcement.id}`}
            name="title"
            required
            maxLength={200}
            defaultValue={announcement.title}
            className={inputClass}
          />
        </Field>

        <Field label="Category" htmlFor={`announcement-category-${announcement.id}`}>
          <select
            id={`announcement-category-${announcement.id}`}
            name="category"
            defaultValue={announcement.category}
            className={selectClass}
          >
            {ESTATE_ANNOUNCEMENT_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {ESTATE_ANNOUNCEMENT_CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </Field>

        <Field
          label="Notice"
          htmlFor={`announcement-body-${announcement.id}`}
          className="sm:col-span-3"
        >
          <textarea
            id={`announcement-body-${announcement.id}`}
            name="body"
            rows={4}
            required
            maxLength={8000}
            defaultValue={announcement.body}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save notice"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function PublishAnnouncementButton({
  projectId,
  announcementId,
}: {
  projectId: string;
  announcementId: string;
}) {
  return (
    <ActionForm
      action={publishEstateAnnouncementAction}
      fields={{ projectId, announcementId }}
      submitLabel="Publish"
      pendingLabel="Publishing…"
    />
  );
}

export function ArchiveAnnouncementButton({
  projectId,
  announcementId,
}: {
  projectId: string;
  announcementId: string;
}) {
  return (
    <ActionForm
      action={archiveEstateAnnouncementAction}
      fields={{ projectId, announcementId }}
      submitLabel="Archive"
      pendingLabel="Archiving…"
    />
  );
}

export function DeleteAnnouncementButton({
  projectId,
  announcementId,
  title,
}: {
  projectId: string;
  announcementId: string;
  title: string;
}) {
  return (
    <ActionForm
      action={deleteEstateAnnouncementAction}
      fields={{ projectId, announcementId }}
      submitLabel={`Remove ${title}`}
      pendingLabel="Removing…"
      danger
      inline
    />
  );
}

/* ------------------------------------------------------------------ */
/* Service charges                                                     */
/* ------------------------------------------------------------------ */

export function CreateServiceChargeForm({
  projectId,
  units,
  stakeholders,
}: {
  projectId: string;
  units: EstateOption[];
  stakeholders: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(
    createServiceChargeAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Period" htmlFor="service-charge-period">
          <input
            id="service-charge-period"
            name="periodLabel"
            required
            maxLength={60}
            className={inputClass}
            placeholder="2026 Q1"
          />
        </Field>

        <Field label="Unit" htmlFor="service-charge-unit" hint="Optional">
          <select id="service-charge-unit" name="unitId" className={selectClass}>
            <option value="">Whole estate</option>
            <OptionList options={units} />
          </select>
        </Field>

        <Field label="Client" htmlFor="service-charge-stakeholder" hint="Optional">
          <select id="service-charge-stakeholder" name="stakeholderId" className={selectClass}>
            <option value="">Not linked to a client</option>
            <OptionList options={stakeholders} />
          </select>
        </Field>

        <Field label="Amount" htmlFor="service-charge-amount" hint="Optional">
          <input
            id="service-charge-amount"
            name="amount"
            type="number"
            step="0.01"
            min={0}
            className={inputClass}
          />
        </Field>

        <Field label="Currency" htmlFor="service-charge-currency" hint="Optional">
          <input
            id="service-charge-currency"
            name="currency"
            maxLength={3}
            className={inputClass}
            placeholder="USD"
          />
        </Field>

        <Field label="Due date" htmlFor="service-charge-due" hint="Optional">
          <input id="service-charge-due" name="dueDate" type="date" className={inputClass} />
        </Field>

        <Field
          label="Notes"
          htmlFor="service-charge-notes"
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id="service-charge-notes"
            name="notes"
            rows={2}
            maxLength={2000}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Draft statement"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditServiceChargeForm({
  projectId,
  charge,
  units,
  stakeholders,
}: {
  projectId: string;
  charge: ServiceChargeRecord;
  units: EstateOption[];
  stakeholders: EstateOption[];
}) {
  const [state, formAction, pending] = useActionState(
    updateServiceChargeAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="serviceChargeId" value={charge.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Period" htmlFor={`service-charge-period-${charge.id}`}>
          <input
            id={`service-charge-period-${charge.id}`}
            name="periodLabel"
            required
            maxLength={60}
            defaultValue={charge.periodLabel}
            className={inputClass}
          />
        </Field>

        <Field label="Unit" htmlFor={`service-charge-unit-${charge.id}`} hint="Optional">
          <select
            id={`service-charge-unit-${charge.id}`}
            name="unitId"
            defaultValue={charge.unitId ?? ""}
            className={selectClass}
          >
            <option value="">Whole estate</option>
            <OptionList options={units} />
          </select>
        </Field>

        <Field label="Client" htmlFor={`service-charge-stakeholder-${charge.id}`} hint="Optional">
          <select
            id={`service-charge-stakeholder-${charge.id}`}
            name="stakeholderId"
            defaultValue={charge.stakeholderId ?? ""}
            className={selectClass}
          >
            <option value="">Not linked to a client</option>
            <OptionList options={stakeholders} />
          </select>
        </Field>

        <Field label="Amount" htmlFor={`service-charge-amount-${charge.id}`} hint="Optional">
          <input
            id={`service-charge-amount-${charge.id}`}
            name="amount"
            type="number"
            step="0.01"
            min={0}
            defaultValue={charge.amount ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Currency" htmlFor={`service-charge-currency-${charge.id}`} hint="Optional">
          <input
            id={`service-charge-currency-${charge.id}`}
            name="currency"
            maxLength={3}
            defaultValue={charge.currency}
            className={inputClass}
          />
        </Field>

        <Field label="Due date" htmlFor={`service-charge-due-${charge.id}`} hint="Optional">
          <input
            id={`service-charge-due-${charge.id}`}
            name="dueDate"
            type="date"
            defaultValue={charge.dueDate ?? ""}
            className={inputClass}
          />
        </Field>

        <Field
          label="Notes"
          htmlFor={`service-charge-notes-${charge.id}`}
          hint="Optional"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id={`service-charge-notes-${charge.id}`}
            name="notes"
            rows={2}
            maxLength={2000}
            defaultValue={charge.notes ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save statement"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function IssueServiceChargeButton({
  projectId,
  serviceChargeId,
}: {
  projectId: string;
  serviceChargeId: string;
}) {
  return (
    <ActionForm
      action={issueServiceChargeAction}
      fields={{ projectId, serviceChargeId }}
      submitLabel="Issue"
      pendingLabel="Issuing…"
    />
  );
}

export function PayServiceChargeButton({
  projectId,
  serviceChargeId,
}: {
  projectId: string;
  serviceChargeId: string;
}) {
  return (
    <ActionForm
      action={payServiceChargeAction}
      fields={{ projectId, serviceChargeId }}
      submitLabel="Record payment"
      pendingLabel="Saving…"
    />
  );
}

export function VoidServiceChargeButton({
  projectId,
  serviceChargeId,
}: {
  projectId: string;
  serviceChargeId: string;
}) {
  return (
    <ActionForm
      action={voidServiceChargeAction}
      fields={{ projectId, serviceChargeId }}
      submitLabel="Void"
      pendingLabel="Voiding…"
    />
  );
}

export function DeleteServiceChargeButton({
  projectId,
  serviceChargeId,
  periodLabel,
}: {
  projectId: string;
  serviceChargeId: string;
  periodLabel: string;
}) {
  return (
    <ActionForm
      action={deleteServiceChargeAction}
      fields={{ projectId, serviceChargeId }}
      submitLabel={`Remove ${periodLabel}`}
      pendingLabel="Removing…"
      danger
      inline
    />
  );
}

/* ------------------------------------------------------------------ */
/* Management transfers                                                */
/* ------------------------------------------------------------------ */

export function CreateManagementTransferForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(
    createManagementTransferAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Type" htmlFor="transfer-type">
          <select
            id="transfer-type"
            name="type"
            defaultValue="DEVELOPER_TO_ASSOCIATION"
            className={selectClass}
          >
            {MANAGEMENT_TRANSFER_TYPES.map((type) => (
              <option key={type} value={type}>
                {MANAGEMENT_TRANSFER_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From" htmlFor="transfer-from">
          <input
            id="transfer-from"
            name="fromPartyName"
            required
            maxLength={160}
            className={inputClass}
            placeholder="The developer"
          />
        </Field>

        <Field label="To" htmlFor="transfer-to">
          <input
            id="transfer-to"
            name="toPartyName"
            required
            maxLength={160}
            className={inputClass}
            placeholder="Residents' association"
          />
        </Field>

        <Field label="Effective date" htmlFor="transfer-effective" hint="Optional">
          <input id="transfer-effective" name="effectiveDate" type="date" className={inputClass} />
        </Field>

        <Field label="Notes" htmlFor="transfer-notes" hint="Optional" className="sm:col-span-2">
          <textarea
            id="transfer-notes"
            name="notes"
            rows={2}
            maxLength={4000}
            className={inputClass}
          />
        </Field>

        <Field
          label="Checklist"
          htmlFor="transfer-items"
          hint="One step per line"
          className="sm:col-span-2 lg:col-span-3"
        >
          <textarea
            id="transfer-items"
            name="items"
            rows={4}
            className={inputClass}
            placeholder={
              "Hand over as-built drawings\nTransfer plant and equipment\nIntroduce the maintenance contractor"
            }
          />
        </Field>
      </div>

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Recording…" : "Draft transfer"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function EditManagementTransferForm({
  projectId,
  transfer,
}: {
  projectId: string;
  transfer: ManagementTransferRecord;
}) {
  const [state, formAction, pending] = useActionState(
    updateManagementTransferAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transferId" value={transfer.id} />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Type" htmlFor={`transfer-type-${transfer.id}`}>
          <select
            id={`transfer-type-${transfer.id}`}
            name="type"
            defaultValue={transfer.type}
            className={selectClass}
          >
            {MANAGEMENT_TRANSFER_TYPES.map((type) => (
              <option key={type} value={type}>
                {MANAGEMENT_TRANSFER_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </Field>

        <Field label="From" htmlFor={`transfer-from-${transfer.id}`}>
          <input
            id={`transfer-from-${transfer.id}`}
            name="fromPartyName"
            required
            maxLength={160}
            defaultValue={transfer.fromPartyName}
            className={inputClass}
          />
        </Field>

        <Field label="To" htmlFor={`transfer-to-${transfer.id}`}>
          <input
            id={`transfer-to-${transfer.id}`}
            name="toPartyName"
            required
            maxLength={160}
            defaultValue={transfer.toPartyName}
            className={inputClass}
          />
        </Field>

        <Field label="Effective date" htmlFor={`transfer-effective-${transfer.id}`} hint="Optional">
          <input
            id={`transfer-effective-${transfer.id}`}
            name="effectiveDate"
            type="date"
            defaultValue={transfer.effectiveDate ?? ""}
            className={inputClass}
          />
        </Field>

        <Field
          label="Notes"
          htmlFor={`transfer-notes-${transfer.id}`}
          hint="Optional"
          className="sm:col-span-2"
        >
          <textarea
            id={`transfer-notes-${transfer.id}`}
            name="notes"
            rows={2}
            maxLength={4000}
            defaultValue={transfer.notes ?? ""}
            className={inputClass}
          />
        </Field>
      </div>

      <div>
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save transfer"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function AddTransferItemForm({
  projectId,
  transferId,
}: {
  projectId: string;
  transferId: string;
}) {
  const [state, formAction, pending] = useActionState(
    addManagementTransferItemAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transferId" value={transferId} />

      <Field label="New step" htmlFor={`transfer-item-label-${transferId}`} className="grow">
        <input
          id={`transfer-item-label-${transferId}`}
          name="label"
          required
          maxLength={200}
          className={inputClass}
          placeholder="Add a checklist step"
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Adding…" : "Add step"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function UpdateTransferItemForm({
  projectId,
  transferId,
  item,
}: {
  projectId: string;
  transferId: string;
  item: ManagementTransferItemRecord;
}) {
  const [state, formAction, pending] = useActionState(
    updateManagementTransferItemAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transferId" value={transferId} />
      <input type="hidden" name="itemId" value={item.id} />

      <Field label="Step" htmlFor={`transfer-item-label-${item.id}`} className="grow">
        <input
          id={`transfer-item-label-${item.id}`}
          name="label"
          required
          maxLength={200}
          defaultValue={item.label}
          className={inputClass}
        />
      </Field>

      <Field label="Status" htmlFor={`transfer-item-status-${item.id}`} className="w-40">
        <select
          id={`transfer-item-status-${item.id}`}
          name="status"
          defaultValue={item.status}
          className={selectClass}
        >
          {MANAGEMENT_TRANSFER_ITEM_STATUSES.map((status) => (
            <option key={status} value={status}>
              {MANAGEMENT_TRANSFER_ITEM_STATUS_LABELS[status]}
            </option>
          ))}
        </select>
      </Field>

      <Field
        label="Notes"
        htmlFor={`transfer-item-notes-${item.id}`}
        hint="Optional"
        className="grow"
      >
        <input
          id={`transfer-item-notes-${item.id}`}
          name="notes"
          maxLength={1000}
          defaultValue={item.notes ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Saving…" : "Save step"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function StartManagementTransferButton({
  projectId,
  transferId,
}: {
  projectId: string;
  transferId: string;
}) {
  return (
    <ActionForm
      action={startManagementTransferAction}
      fields={{ projectId, transferId }}
      submitLabel="Start transfer"
      pendingLabel="Starting…"
    />
  );
}

export function CompleteManagementTransferForm({
  projectId,
  transfer,
}: {
  projectId: string;
  transfer: ManagementTransferRecord;
}) {
  const [state, formAction, pending] = useActionState(
    completeManagementTransferAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transferId" value={transfer.id} />

      <Field label="Effective date" htmlFor={`transfer-complete-${transfer.id}`} className="w-48">
        <input
          id={`transfer-complete-${transfer.id}`}
          name="effectiveDate"
          type="date"
          defaultValue={transfer.effectiveDate ?? ""}
          className={inputClass}
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="secondary" disabled={pending}>
          {pending ? "Completing…" : "Complete transfer"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function CancelManagementTransferForm({
  projectId,
  transferId,
}: {
  projectId: string;
  transferId: string;
}) {
  const [state, formAction, pending] = useActionState(
    cancelManagementTransferAction,
    EMPTY_ACTION_STATE,
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="transferId" value={transferId} />

      <Field label="Reason" htmlFor={`transfer-cancel-${transferId}`} className="w-64">
        <input
          id={`transfer-cancel-${transferId}`}
          name="cancellationReason"
          maxLength={1000}
          className={inputClass}
          placeholder="Optional"
        />
      </Field>

      <div className="pb-1">
        <Button type="submit" variant="ghost" disabled={pending}>
          {pending ? "Cancelling…" : "Cancel transfer"}
        </Button>
      </div>

      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

export function DeleteManagementTransferButton({
  projectId,
  transferId,
  label,
}: {
  projectId: string;
  transferId: string;
  label: string;
}) {
  return (
    <ActionForm
      action={deleteManagementTransferAction}
      fields={{ projectId, transferId }}
      submitLabel={`Remove ${label}`}
      pendingLabel="Removing…"
      danger
      inline
    />
  );
}
