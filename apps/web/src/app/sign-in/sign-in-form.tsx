"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { Field, FormMessage, inputClass } from "@/components/form";
import { EMPTY_SIGN_IN_STATE } from "./sign-in-state";
import { signInAction } from "./actions";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, EMPTY_SIGN_IN_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <Field label="Work email" htmlFor="email">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          className={inputClass}
          placeholder="you@organisation.com"
        />
      </Field>

      <Field label="Password" htmlFor="password">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={inputClass}
          placeholder="Your password"
        />
      </Field>

      <FormMessage error={state.error} />

      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
