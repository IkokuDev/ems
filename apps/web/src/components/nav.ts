import type { Permission } from "@ems/domain";

export type NavItem = {
  href: string;
  label: string;
  /**
   * When present, the item is shown only to a member whose role holds this
   * permission. Hiding an item is a convenience, never a guard — every route
   * enforces its own permission server-side.
   */
  permission?: Permission;
};

/** Sections of the presentation build, which renders fictional demo data. */
export const PRESENTATION_NAV: NavItem[] = [
  { href: "/dashboard", label: "Organisation" },
  { href: "/projects", label: "Projects" },
  { href: "/team", label: "Team" },
  { href: "/progress", label: "Progress" },
  { href: "/reports", label: "Reports" },
  { href: "/portal", label: "Client portal" },
];

/** Sections of the live build. Everything here reads real organisation records. */
export const LIVE_NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", permission: "organisation:read" },
  { href: "/projects", label: "Projects", permission: "project:read" },
  { href: "/reports", label: "Reports", permission: "report:read" },
  { href: "/documents", label: "Documents", permission: "document:read" },
  { href: "/clients", label: "Clients", permission: "client:read" },
  { href: "/activity", label: "Activity", permission: "audit:read" },
  { href: "/team", label: "Team", permission: "member:read" },
  { href: "/settings", label: "Settings", permission: "organisation:update" },
  { href: "/portal", label: "Client portal", permission: "portal:read" },
];
