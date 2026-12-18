"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { WEATHER_CONDITIONS } from "@ems/domain";
import { Field, FormMessage, inputClass, selectClass } from "@/components/form";
import { WEATHER_CONDITION_LABELS } from "@/lib/labels";
import type { SiteUpdateRecord } from "@/lib/api";
import { dateOnly } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import {
  createSiteUpdateAction,
  deleteSiteUpdateAction,
  setSiteUpdateSharedWithClientAction,
  updateSiteUpdateAction,
} from "./actions";

/**
 * Site-update forms: the progress notes filed from site against a project.
 *
 * Every write is scoped to the owning project and authorised by the API, which
 * re-checks the caller's organisation role on each request. Hiding a control
 * here is a convenience, never the guard.
 */

const CHECKBOX_CLASS = "h-4 w-4 rounded border-slate-300";

function SiteUpdateFields({ update }: { update?: SiteUpdateRecord }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Date" htmlFor="site-update-date">
        <input
          id="site-update-date"
          name="updateDate"
          type="date"
          required
          defaultValue={dateOnly(update?.updateDate) ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Weather" htmlFor="site-update-weather">
        <select
          id="site-update-weather"
          name="weather"
          defaultValue={update?.weather ?? "CLEAR"}
          className={selectClass}
        >
          {WEATHER_CONDITIONS.map((value) => (
            <option key={value} value={value}>
              {WEATHER_CONDITION_LABELS[value]}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Title" htmlFor="site-update-title" className="sm:col-span-2">
        <input
          id="site-update-title"
          name="title"
          type="text"
          required
          minLength={2}
          maxLength={160}
          defaultValue={update?.title ?? ""}
          className={inputClass}
          placeholder="Block A second-floor slab poured"
        />
      </Field>

      <Field
        label="Summary"
        htmlFor="site-update-summary"
        className="sm:col-span-2"
        hint="What was done on the day, in your own words."
      >
        <textarea
          id="site-update-summary"
          name="summary"
          required
          rows={4}
          maxLength={4000}
          defaultValue={update?.summary ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Workforce on site" htmlFor="site-update-workforce" hint="People present.">
        <input
          id="site-update-workforce"
          name="workforceOnSite"
          type="number"
          min={0}
          step={1}
          defaultValue={update?.workforceOnSite ?? ""}
          className={inputClass}
        />
      </Field>

      <Field
        label="Progress (%)"
        htmlFor="site-update-progress"
        hint="Optional overall completion, 0–100."
      >
        <input
          id="site-update-progress"
          name="progressPercent"
          type="number"
          min={0}
          max={100}
          step={1}
          defaultValue={update?.progressPercent ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Latitude" htmlFor="site-update-latitude" hint="Optional; needs a longitude.">
        <input
          id="site-update-latitude"
          name="latitude"
          type="number"
          step="any"
          defaultValue={update?.latitude ?? ""}
          className={inputClass}
        />
      </Field>

      <Field label="Longitude" htmlFor="site-update-longitude" hint="Optional; needs a latitude.">
        <input
          id="site-update-longitude"
          name="longitude"
          type="number"
          step="any"
          defaultValue={update?.longitude ?? ""}
          className={inputClass}
        />
      </Field>
    </div>
  );
}

export function CreateSiteUpdateForm({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(createSiteUpdateAction, EMPTY_ACTION_STATE);

  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <summary className="cursor-pointer text-sm font-semibold text-slate-900">
        File a site update
      </summary>

      <form action={formAction} className="mt-4 flex flex-col gap-4">
        <input type="hidden" name="projectId" value={projectId} />
        <SiteUpdateFields />

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="sharedWithClient" className={CHECKBOX_CLASS} />
          Visible to the client
        </label>

        <FormMessage error={state.error} success={state.success} />
        <div>
          <Button type="submit" disabled={pending}>
            {pending ? "Filing…" : "File update"}
          </Button>
        </div>
      </form>
    </details>
  );
}

export function EditSiteUpdateForm({
  projectId,
  update,
}: {
  projectId: string;
  update: SiteUpdateRecord;
}) {
  const [state, formAction, pending] = useActionState(updateSiteUpdateAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="siteUpdateId" value={update.id} />
      <SiteUpdateFields update={update} />
      <FormMessage error={state.error} success={state.success} />
      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save update"}
        </Button>
      </div>
    </form>
  );
}

export function DeleteSiteUpdateButton({
  projectId,
  siteUpdateId,
  title,
}: {
  projectId: string;
  siteUpdateId: string;
  title: string;
}) {
  const [state, formAction, pending] = useActionState(deleteSiteUpdateAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="siteUpdateId" value={siteUpdateId} />
      <button
        type="submit"
        disabled={pending}
        aria-label={`Remove ${title}`}
        className="text-xs font-medium text-rose-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}

/**
 * Toggles whether a note is shown to the client. Uses the dedicated share
 * endpoint so the change is recorded as a share, not an ordinary edit.
 */
export function ShareToggleButton({
  projectId,
  update,
}: {
  projectId: string;
  update: SiteUpdateRecord;
}) {
  const [state, formAction, pending] = useActionState(
    setSiteUpdateSharedWithClientAction,
    EMPTY_ACTION_STATE,
  );

  const nextShared = !update.sharedWithClient;

  return (
    <form action={formAction} className="inline-flex flex-col items-end gap-1">
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="siteUpdateId" value={update.id} />
      <input type="hidden" name="shared" value={String(nextShared)} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs font-medium text-brand-700 hover:underline disabled:text-slate-400"
      >
        {pending ? "…" : nextShared ? "Share with client" : "Hide from client"}
      </button>
      <FormMessage error={state.error} success={state.success} />
    </form>
  );
}
