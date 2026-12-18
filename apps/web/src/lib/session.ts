import { redirect } from "next/navigation";
import type { MembershipRole, Permission } from "@ems/domain";
import { can } from "@ems/domain";
import { auth } from "@/auth";
import type { AccountOrganisation, ApiSession } from "@/lib/api";

/**
 * Server-side view of the signed-in user.
 *
 * The Auth.js session is assembled at runtime, so its extra fields are typed as
 * optional. This module narrows them once, in one place, so pages and server
 * actions can work with a shape that is guaranteed to be complete — or be sent
 * to the sign-in page.
 */
export interface LiveSession extends ApiSession {
  userId: string;
  email: string;
  userName: string;
  role: MembershipRole;
  permissions: Permission[];
  organisation: AccountOrganisation;
  organisations: AccountOrganisation[];
}

export async function getLiveSession(): Promise<LiveSession | null> {
  const session = await auth();

  const token = session?.apiToken;
  if (!session || !token) {
    return null;
  }

  const organisations = session.organisations ?? [];
  const organisation =
    organisations.find((entry) => entry.organisationId === session.organisationId) ??
    organisations[0];

  if (!organisation) {
    return null;
  }

  return {
    token,
    organisationId: organisation.organisationId,
    userId: session.userId ?? "",
    email: session.user?.email ?? "",
    userName: session.user?.name ?? session.user?.email ?? "Signed-in user",
    role: organisation.role,
    permissions: organisation.permissions,
    organisation,
    organisations,
  };
}

/** Resolve the session or send the visitor to the sign-in page. */
export async function requireLiveSession(): Promise<LiveSession> {
  const session = await getLiveSession();

  if (!session) {
    redirect("/sign-in");
  }

  return session;
}

/** Whether the signed-in user's role grants a permission. Hides actions only. */
export function hasPermission(session: LiveSession, permission: Permission): boolean {
  return can(session.role, permission);
}
