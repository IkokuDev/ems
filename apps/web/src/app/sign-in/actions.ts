"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { webServerEnv } from "@/lib/server-env";
import { DEMO_ACCOUNTS } from "./demo-accounts";
import { EMPTY_SIGN_IN_STATE, type SignInState } from "./sign-in-state";

/**
 * Shared password for every seeded demo account. It must match `DEMO_PASSWORD`
 * in `packages/db/prisma/seed.ts`. It stays server-side: the browser only ever
 * submits a role name and the sign-in happens here.
 */
const DEMO_PASSWORD = "DemoPassw0rd!";

/**
 * Sign in through the API-backed credentials provider.
 *
 * `signIn` redirects on success by throwing a framework redirect, so only
 * Auth.js errors are translated into a message; everything else is re-thrown.
 */
export async function signInAction(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Enter your email address and password." };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "The email or password is incorrect." };
    }
    throw error;
  }

  return EMPTY_SIGN_IN_STATE;
}

/**
 * One-click sign-in for the demo dataset.
 *
 * The browser submits a role name only; the matching seeded email and the
 * shared demo password are resolved here, so no credential ever reaches the
 * browser. Disabled unless `DEMO_LOGIN` is switched on, which keeps the entry
 * point out of any deployed environment.
 */
export async function signInAsDemoAction(
  _previous: SignInState,
  formData: FormData,
): Promise<SignInState> {
  if (!webServerEnv.DEMO_LOGIN) {
    return { error: "Demo sign-in is not enabled." };
  }

  const role = String(formData.get("role") ?? "").trim();
  const account = DEMO_ACCOUNTS.find((candidate) => candidate.role === role);

  if (!account) {
    return { error: "Unknown demo account." };
  }

  try {
    await signIn("credentials", {
      email: account.email,
      password: DEMO_PASSWORD,
      // A client's default experience is their client journey; every other role
      // lands on the organisation dashboard.
      redirectTo: account.role === "CLIENT" ? "/portal" : "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error:
          "Sign-in could not be completed. The service may be temporarily unavailable — please try again.",
      };
    }
    throw error;
  }

  return EMPTY_SIGN_IN_STATE;
}
