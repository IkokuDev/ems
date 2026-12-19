import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { LIVE_NAV, PRESENTATION_NAV } from "@/components/nav";
import { demoOrganisation, demoTeam } from "@/demo";
import { webEnv } from "@/lib/env";
import { MEMBERSHIP_ROLE_LABELS } from "@/lib/labels";
import { hasPermission, requireLiveSession } from "@/lib/session";

/**
 * Shared shell for the platform views. This is a server component so that
 * environment flags are resolved at build time and never evaluated in the
 * browser bundle.
 *
 * In presentation mode the shell shows a hard-coded demo identity; in live mode
 * it resolves the signed-in user and their organisation through Auth.js.
 */
export default async function PlatformLayout({ children }: { children: ReactNode }) {
  const isPresentation = webEnv.NEXT_PUBLIC_APP_MODE === "presentation";

  if (!isPresentation) {
    const session = await requireLiveSession();

    const nav = LIVE_NAV.filter(
      (item) => !item.permission || hasPermission(session, item.permission),
    );

    return (
      <AppShell
        nav={nav}
        organisationName={session.organisation.name}
        organisationTagline={session.organisation.name}
        userName={session.userName}
        userRole={MEMBERSHIP_ROLE_LABELS[session.role]}
        isPresentation={false}
      >
        {children}
      </AppShell>
    );
  }

  const currentUser = demoTeam.find((member) => member.id === "tm_oyelaran");

  return (
    <AppShell
      nav={PRESENTATION_NAV}
      organisationName={demoOrganisation.shortName}
      organisationTagline={demoOrganisation.tagline}
      userName={currentUser?.name ?? "Demo User"}
      userRole={currentUser?.jobTitle ?? "Administrator"}
      isPresentation
    >
      {children}
    </AppShell>
  );
}
