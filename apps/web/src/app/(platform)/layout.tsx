import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { demoOrganisation, demoTeam } from "@/demo";
import { webEnv } from "@/lib/env";

/**
 * Shared shell for the internal presentation views. This is a server component
 * so that environment flags are resolved at build time and never evaluated in
 * the browser bundle.
 */
export default function PlatformLayout({ children }: { children: ReactNode }) {
  const isPresentation = webEnv.NEXT_PUBLIC_APP_MODE === "presentation";
  const currentUser = demoTeam.find((member) => member.id === "tm_oyelaran");

  return (
    <AppShell
      organisationName={demoOrganisation.shortName}
      organisationTagline={demoOrganisation.tagline}
      userName={currentUser?.name ?? "Demo User"}
      userRole={currentUser?.jobTitle ?? "Administrator"}
      isPresentation={isPresentation}
    >
      {children}
    </AppShell>
  );
}
