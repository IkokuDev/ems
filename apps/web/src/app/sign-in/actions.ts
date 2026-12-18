"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";

export interface SignInState {
  error: string | null;
}

export const EMPTY_SIGN_IN_STATE: SignInState = { error: null };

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
