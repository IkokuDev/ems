"use server";

import { AuthError } from "next-auth";
import { signIn } from "@/auth";
import { acceptInvitation, isApiError } from "@/lib/api";

/**
 * Accept an invitation and sign the person in.
 *
 * The API is the authority: it validates the token, checks that an existing
 * account supplies its own password, and only then creates the membership. The
 * action never sets a role or an organisation itself.
 */
export async function acceptInvitationAction(
  _previous: { error: string | null },
  formData: FormData,
): Promise<{ error: string | null }> {
  const token = String(formData.get("token") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const confirmation = String(formData.get("confirmPassword") ?? "");

  if (!token) {
    return { error: "This invitation link is incomplete." };
  }

  if (password.length < 8) {
    return { error: "Choose a password of at least eight characters." };
  }

  if (password !== confirmation) {
    return { error: "The two passwords do not match." };
  }

  let email: string;
  try {
    const accepted = await acceptInvitation({ token, password, name: name || undefined });
    email = accepted.user.email;
  } catch (error) {
    return {
      error: isApiError(error) ? error.message : "The invitation could not be accepted.",
    };
  }

  try {
    await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  } catch (error) {
    if (error instanceof AuthError) {
      return {
        error: "Your invitation was accepted. Sign in with this email address and password.",
      };
    }
    // A successful `signIn` redirects by throwing; let Next.js handle it.
    throw error;
  }

  return { error: null };
}
