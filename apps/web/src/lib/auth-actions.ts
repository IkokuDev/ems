"use server";

import { signOut } from "@/auth";

/**
 * Sign out. Server action because it must clear the Auth.js session cookie; it
 * cannot be done from the browser alone.
 */
export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/sign-in" });
}
