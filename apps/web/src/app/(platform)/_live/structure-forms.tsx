"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  BUILDING_STATUSES,
  PHASE_STATUSES,
  UNIT_STATUSES,
  UNIT_TYPES,
} from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import {
  ASSET_CATEGORY_LABELS,
  ASSET_STATUS_LABELS,
  BUILDING_STATUS_LABELS,
  PHASE_STATUS_LABELS,
  UNIT_STATUS_LABELS,
  UNIT_TYPE_LABELS,
} from "@/lib/labels";
import type { AssetRecord, BuildingRecord, PhaseRecord, UnitRecord } from "@/lib/api";
import { dateOnly, decimalToNumber } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createAssetAction,
  createBuildingAction,
  createPhaseAction,
  createUnitAction,
  deleteAssetAction,
  deleteBuildingAction,
  deletePhaseAction,
  deleteUnitAction,
  updateAssetAction,
  updateBuildingAction,
  updatePhaseAction,
  updateUnitAction,
} from "./actions";

/**
 * Delivery-structure forms: phases, buildings, units, and assets.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Hiding a control
 * here is a convenience, never the guard.
 */

/* ------------------------------------------------------------------ */
/* Shared controls                                                     */
/* ------------------------------------------------------------------ */

function SelectOptions<T extends string>({
  values,
  labels,
  selected,
}: {
  values: readonly T[];
  labels: Record<T, string>;
  selected?: T;
}) {
  return (
    <>
      {values.map((value) => (
        <option key={value} value={value}>
          {labels[value]}
        </option>
      ))}
      {selected && !values.includes(selected) ? (
        <option value={selected}>{labels[selected]}</option>
      ) : null}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Phases                                                              */
/* ------------------------------------------------------------------ */

function PhaseFields({ phase }: { phase?: PhaseRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Phase name" htmlFor="phase-name" className="sm:col-span-2">
        <input
          id="phase-name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={phase?.name ?? ""}
          className={inputClass}
          placeholder="Phase 1 — Infrastructure"
        />
      </Field>

      <Field label="Reference code" htmlFor="phase-code" hint="Optional internal reference.">
        <input
          id="phase-code"
          name="code"
          maxLength={40}
          defaultValue={phase?.code ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Sequence" htmlFor="phase-sequence" hint="Order the phases are delivered in.">
        <input
          id="phase-sequence"
          name="sequence"
          type="number"
          min={0}
          step={1}
          defaultValue={phase?.sequence ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Status" htmlFor="phase-status">
        <select
          id="phase-status"
          name="status"
          defaultValue={phase?.status ?? "PLANNED"}
          className={selectClass}
        >
          <SelectOptions
            values={PHASE_STATUSES}
            labels={PHASE_STATUS_LABELS}
            selected={phase?.status}
          />
        </select>
      </Field>

      <Field label="Description" htmlFor="phase-description" className="sm:col-span-2">
        <textarea
          id="phase-description"
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={phase?.description ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Start date" htmlFor="phase-start">
        <input
          id="phase-start"
          name="startDate"
          type="date"
          defaultValue={dateOnly(phase?.startDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Target completion" htmlFor="phase-target">
        <input
          id="phase-target"
          name="targetCompletionDate"
          type="date"
          defaultValue={dateOnly(phase?.targetCompletionDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Actual completion" htmlFor="phase-actual">
        <input
          id="phase-actual"
          name="actualCompletionDate"
          type="date"
          defaultValue={dateOnly(phase?.actualCompletionDate) ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreatePhaseForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createPhaseAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add a delivery phase
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <PhaseFields />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add phase"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditPhaseForm({ projectId, phase }: { projectId: string; phase: PhaseRecord }) {
  const [state, formAction, pending] = useActionState(updatePhaseAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="phaseId" value={phase.id} />
      <PhaseFields phase={phase} />
      <FormMessage error={state.error} success={state.success} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save phase"}
        </Button>
      </div>
    </form>
  );
}

export function DeletePhaseButton({
  projectId,
  phaseId,
  phaseName,
}: {
  projectId: string;
  phaseId: string;
  phaseName: string;
}) {
  const [state, formAction, pending] = useActionState(deletePhaseAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="phaseId" value={phaseId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${phaseName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Buildings                                                           */
/* ------------------------------------------------------------------ */

function BuildingFields({
  building,
  phases,
}: {
  building?: BuildingRecord;
  phases: PhaseRecord[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Building name" htmlFor="building-name" className="sm:col-span-2">
        <input
          id="building-name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={building?.name ?? ""}
          className={inputClass}
          placeholder="Block A"
        />
      </Field>

      <Field label="Reference code" htmlFor="building-code">
        <input
          id="building-code"
          name="code"
          maxLength={40}
          defaultValue={building?.code ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Phase" htmlFor="building-phase" hint="A building may stand outside any phase.">
        <select
          id="building-phase"
          name="projectPhaseId"
          defaultValue={building?.projectPhaseId ?? ""}
          className={selectClass}
        >
          <option value="">Not assigned</option>
          {phases.map((phase) => (
            <option key={phase.id} value={phase.id}>
              {phase.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Floors" htmlFor="building-floors">
        <input
          id="building-floors"
          name="floors"
          type="number"
          min={0}
          step={1}
          defaultValue={building?.floors ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Status" htmlFor="building-status">
        <select
          id="building-status"
          name="status"
          defaultValue={building?.status ?? "PLANNED"}
          className={selectClass}
        >
          <SelectOptions
            values={BUILDING_STATUSES}
            labels={BUILDING_STATUS_LABELS}
            selected={building?.status}
          />
        </select>
      </Field>

      <Field label="Description" htmlFor="building-description" className="sm:col-span-2">
        <textarea
          id="building-description"
          name="description"
          rows={2}
          maxLength={2000}
          defaultValue={building?.description ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateBuildingForm({
  projectId,
  phases,
}: {
  projectId: string;
  phases: PhaseRecord[];
}) {
  const [state, formAction, pending] = useActionState(createBuildingAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add a building
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <BuildingFields phases={phases} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add building"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditBuildingForm({
  projectId,
  building,
  phases,
}: {
  projectId: string;
  building: BuildingRecord;
  phases: PhaseRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateBuildingAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="buildingId" value={building.id} />
      <BuildingFields building={building} phases={phases} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save building"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteBuildingButton({
  projectId,
  buildingId,
  buildingName,
}: {
  projectId: string;
  buildingId: string;
  buildingName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteBuildingAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="buildingId" value={buildingId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${buildingName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Units                                                               */
/* ------------------------------------------------------------------ */

function UnitFields({ unit, buildings }: { unit?: UnitRecord; buildings: BuildingRecord[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Building" htmlFor="unit-building">
        <select
          id="unit-building"
          name="buildingId"
          required
          defaultValue={unit?.buildingId ?? buildings[0]?.id ?? ""}
          className={selectClass}
        >
          {buildings.map((building) => (
            <option key={building.id} value={building.id}>
              {building.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Unit name or number" htmlFor="unit-name">
        <input
          id="unit-name"
          name="name"
          required
          maxLength={80}
          defaultValue={unit?.name ?? ""}
          className={inputClass}
          placeholder="A-1201"
        />
      </Field>

      <Field label="Type" htmlFor="unit-type">
        <select
          id="unit-type"
          name="unitType"
          defaultValue={unit?.unitType ?? "APARTMENT"}
          className={selectClass}
        >
          <SelectOptions values={UNIT_TYPES} labels={UNIT_TYPE_LABELS} selected={unit?.unitType} />
        </select>
      </Field>

      <Field label="Status" htmlFor="unit-status">
        <select
          id="unit-status"
          name="status"
          defaultValue={unit?.status ?? "AVAILABLE"}
          className={selectClass}
        >
          <SelectOptions
            values={UNIT_STATUSES}
            labels={UNIT_STATUS_LABELS}
            selected={unit?.status}
          />
        </select>
      </Field>

      <Field label="Bedrooms" htmlFor="unit-bedrooms">
        <input
          id="unit-bedrooms"
          name="bedrooms"
          type="number"
          min={0}
          step={1}
          defaultValue={unit?.bedrooms ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Bathrooms" htmlFor="unit-bathrooms">
        <input
          id="unit-bathrooms"
          name="bathrooms"
          type="number"
          min={0}
          step={1}
          defaultValue={unit?.bathrooms ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Floor area (m²)" htmlFor="unit-area">
        <input
          id="unit-area"
          name="floorArea"
          type="number"
          min={0}
          step="0.01"
          defaultValue={decimalToNumber(unit?.floorArea) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Price" htmlFor="unit-price">
        <input
          id="unit-price"
          name="priceAmount"
          type="number"
          min={0}
          step="0.01"
          defaultValue={decimalToNumber(unit?.priceAmount) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Currency" htmlFor="unit-currency" hint="Blank keeps the organisation default.">
        <input
          id="unit-currency"
          name="currency"
          maxLength={3}
          minLength={3}
          defaultValue={unit?.currency ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Notes" htmlFor="unit-notes" className="sm:col-span-2">
        <textarea
          id="unit-notes"
          name="notes"
          rows={2}
          maxLength={2000}
          defaultValue={unit?.notes ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateUnitForm({
  projectId,
  buildings,
}: {
  projectId: string;
  buildings: BuildingRecord[];
}) {
  const [state, formAction, pending] = useActionState(createUnitAction, EMPTY_ACTION_STATE);

  if (buildings.length === 0) {
    return (
      <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <summary className="cursor-pointer text-sm font-semibold text-slate-900">
          Add a unit
        </summary>
        <p className="mt-4 text-sm text-slate-500">
          A unit belongs to a building. Add a building first.
        </p>
      </details>
    );
  }

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">Add a unit</summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <UnitFields buildings={buildings} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add unit"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditUnitForm({
  projectId,
  unit,
  buildings,
}: {
  projectId: string;
  unit: UnitRecord;
  buildings: BuildingRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateUnitAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="unitId" value={unit.id} />
      <UnitFields unit={unit} buildings={buildings} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save unit"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteUnitButton({
  projectId,
  unitId,
  unitName,
}: {
  projectId: string;
  unitId: string;
  unitName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteUnitAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="unitId" value={unitId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${unitName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Assets                                                              */
/* ------------------------------------------------------------------ */

function AssetFields({
  asset,
  buildings,
  units,
}: {
  asset?: AssetRecord;
  buildings: BuildingRecord[];
  units: UnitRecord[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Asset name" htmlFor="asset-name" className="sm:col-span-2">
        <input
          id="asset-name"
          name="name"
          required
          minLength={2}
          maxLength={160}
          defaultValue={asset?.name ?? ""}
          className={inputClass}
          placeholder="Standby generator 500kVA"
        />
      </Field>

      <Field label="Category" htmlFor="asset-category">
        <select
          id="asset-category"
          name="category"
          defaultValue={asset?.category ?? "EQUIPMENT"}
          className={selectClass}
        >
          <SelectOptions
            values={ASSET_CATEGORIES}
            labels={ASSET_CATEGORY_LABELS}
            selected={asset?.category}
          />
        </select>
      </Field>

      <Field label="Status" htmlFor="asset-status">
        <select
          id="asset-status"
          name="status"
          defaultValue={asset?.status ?? "PLANNED"}
          className={selectClass}
        >
          <SelectOptions
            values={ASSET_STATUSES}
            labels={ASSET_STATUS_LABELS}
            selected={asset?.status}
          />
        </select>
      </Field>

      <Field label="Serial number" htmlFor="asset-serial">
        <input
          id="asset-serial"
          name="serialNumber"
          maxLength={80}
          defaultValue={asset?.serialNumber ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Quantity" htmlFor="asset-quantity" hint="At least one.">
        <input
          id="asset-quantity"
          name="quantity"
          type="number"
          min={1}
          step={1}
          defaultValue={asset?.quantity ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Value" htmlFor="asset-value">
        <input
          id="asset-value"
          name="valueAmount"
          type="number"
          min={0}
          step="0.01"
          defaultValue={decimalToNumber(asset?.valueAmount) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Currency" htmlFor="asset-currency" hint="Blank keeps the organisation default.">
        <input
          id="asset-currency"
          name="currency"
          maxLength={3}
          minLength={3}
          defaultValue={asset?.currency ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Acquired on" htmlFor="asset-acquired">
        <input
          id="asset-acquired"
          name="acquiredOn"
          type="date"
          defaultValue={dateOnly(asset?.acquiredOn) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Building" htmlFor="asset-building" hint="Optional.">
        <select
          id="asset-building"
          name="buildingId"
          defaultValue={asset?.buildingId ?? ""}
          className={selectClass}
        >
          <option value="">Unassigned</option>
          {buildings.map((building) => (
            <option key={building.id} value={building.id}>
              {building.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Unit" htmlFor="asset-unit" hint="Optional.">
        <select
          id="asset-unit"
          name="unitId"
          defaultValue={asset?.unitId ?? ""}
          className={selectClass}
        >
          <option value="">Unassigned</option>
          {units.map((unit) => (
            <option key={unit.id} value={unit.id}>
              {unit.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Notes" htmlFor="asset-notes" className="sm:col-span-2">
        <textarea
          id="asset-notes"
          name="notes"
          rows={2}
          maxLength={2000}
          defaultValue={asset?.notes ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateAssetForm({
  projectId,
  buildings,
  units,
}: {
  projectId: string;
  buildings: BuildingRecord[];
  units: UnitRecord[];
}) {
  const [state, formAction, pending] = useActionState(createAssetAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        Add an asset
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <AssetFields buildings={buildings} units={units} />
        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Adding…" : "Add asset"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditAssetForm({
  projectId,
  asset,
  buildings,
  units,
}: {
  projectId: string;
  asset: AssetRecord;
  buildings: BuildingRecord[];
  units: UnitRecord[];
}) {
  const [state, formAction, pending] = useActionState(updateAssetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="assetId" value={asset.id} />
      <AssetFields asset={asset} buildings={buildings} units={units} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save asset"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteAssetButton({
  projectId,
  assetId,
  assetName,
}: {
  projectId: string;
  assetId: string;
  assetName: string;
}) {
  const [state, formAction, pending] = useActionState(deleteAssetAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="assetId" value={assetId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${assetName}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
