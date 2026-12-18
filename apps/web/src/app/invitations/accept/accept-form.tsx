"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { Field, FormMessage, inputClass } from "@/components/form";
import { acceptInvitationAction } from "./actions";

export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(acceptInvitationAction, {
    error: null,
  } as { error: string | null });

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="token" value={token} />

      <Field label="Your name" htmlFor="name" hint="Used only if your account is created now.">
        <input id="name" name="name" maxLength={120} autoComplete="name" className={inputClass} />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        hint="At least eight characters. If you already have an account, enter its existing password."
      >
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>

      <Field label="Confirm password" htmlFor="confirmPassword">
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          className={inputClass}
        />
      </Field>

      <FormMessage error={state.error} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Accepting…" : "Accept invitation"}
      </Button>
    </form>
  );
}
