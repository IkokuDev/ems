"use client";

import { useActionState } from "react";
import { Button } from "@ems/ui";
import { FormMessage } from "@/components/form";
import { EMPTY_SIGN_IN_STATE } from "./sign-in-state";
import { signInAsDemoAction } from "./actions";
import { DEMO_ACCOUNTS } from "./demo-accounts";

/**
 * One-click sign-in for the seeded demo dataset.
 *
 * Rendered on /sign-in only when `DEMO_LOGIN` is enabled. Each button submits a
 * role name to the server action, which resolves the account and performs the
 * sign-in, so no credential is exposed to the browser.
 */
export function DemoSignIn() {
  const [state, formAction, pending] = useActionState(signInAsDemoAction, EMPTY_SIGN_IN_STATE);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <div>
        <h2 className="text-sm font-semibold text-slate-900">Demo accounts</h2>
        <p className="mt-1 text-xs text-slate-500">
          One click signs you in to the seeded dataset. Use these to see how each role experiences
          the platform.
        </p>
      </div>

      <div className="grid gap-2 sm:grid-cols-2">
        {DEMO_ACCOUNTS.map((account) => (
          <Button
            key={account.role}
            type="submit"
            name="role"
            value={account.role}
            variant="secondary"
            disabled={pending}
            className="h-auto flex-col items-start gap-0.5 py-2 text-left"
          >
            <span className="font-semibold">{account.label}</span>
            <span className="text-xs font-normal text-slate-500">{account.summary}</span>
          </Button>
        ))}
      </div>

      <FormMessage error={state.error} />
    </form>
  );
}
