"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { Field, FormMessage, inputClass } from "@/components/form";
import type { OrganisationRecord } from "@/lib/api";
import { EMPTY_ACTION_STATE } from "./action-state";
import { updateOrganisationAction } from "./actions";

/** The organisation profile form. The API re-checks `organisation:update`. */
export function OrganisationForm({ organisation }: { organisation: OrganisationRecord }) {
  const [state, formAction, pending] = useActionState(updateOrganisationAction, EMPTY_ACTION_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Organisation name" htmlFor="name" className="sm:col-span-2">
          <input
            id="name"
            name="name"
            required
            minLength={2}
            maxLength={160}
            defaultValue={organisation.name}
            className={inputClass}
          />
        </Field>

        <Field label="Description" htmlFor="description" className="sm:col-span-2">
          <textarea
            id="description"
            name="description"
            rows={3}
            maxLength={2000}
            defaultValue={organisation.description ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Website" htmlFor="website">
          <input
            id="website"
            name="website"
            maxLength={200}
            defaultValue={organisation.website ?? ""}
            className={inputClass}
            placeholder="https://organisation.com"
          />
        </Field>

        <Field label="City" htmlFor="city">
          <input
            id="city"
            name="city"
            maxLength={120}
            defaultValue={organisation.city ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Region or state" htmlFor="region">
          <input
            id="region"
            name="region"
            maxLength={120}
            defaultValue={organisation.region ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Country" htmlFor="country">
          <input
            id="country"
            name="country"
            maxLength={120}
            defaultValue={organisation.country ?? ""}
            className={inputClass}
          />
        </Field>

        <Field label="Reporting currency" htmlFor="currency" hint="Three-letter ISO code.">
          <input
            id="currency"
            name="currency"
            maxLength={3}
            minLength={3}
            defaultValue={organisation.currency}
            className={inputClass}
          />
        </Field>

        <Field label="Timezone" htmlFor="timezone" hint="IANA name, e.g. Africa/Lagos.">
          <input
            id="timezone"
            name="timezone"
            maxLength={64}
            defaultValue={organisation.timezone}
            className={inputClass}
          />
        </Field>
      </div>

      <FormMessage error={state.error} success={state.success} />

      <div>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save organisation"}
        </Button>
      </div>
    </form>
  );
}
