"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import type { Permission } from "@ems/domain";
import { Avatar, cn } from "@ems/ui";
import { signOutAction } from "@/lib/auth-actions";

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

export type AppShellProps = {
  nav: NavItem[];
  organisationName: string;
  organisationTagline: string;
  userName: string;
  userRole: string;
  isPresentation: boolean;
  children: ReactNode;
};

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({
  nav,
  organisationName,
  organisationTagline,
  userName,
  userRole,
  isPresentation,
  children,
}: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:flex lg:flex-col">
        <div className="border-b border-slate-200 px-5 py-5">
          <Link href="/" className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white"
            >
              RE
            </span>
            <span className="flex flex-col">
              <span className="text-sm font-semibold text-slate-900">{organisationName}</span>
              <span className="text-xs text-slate-500">Development operations</span>
            </span>
          </Link>
        </div>

        <nav aria-label="Platform sections" className="flex flex-1 flex-col gap-1 px-3 py-4">
          {nav.map((item) => {
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-brand-50 text-brand-700"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 px-5 py-4">
          {isPresentation ? (
            <p className="text-xs leading-relaxed text-amber-700">
              Presentation mode — all records shown are fictional demo data.
            </p>
          ) : (
            <p className="text-xs text-slate-500">{organisationTagline}</p>
          )}
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <div className="flex items-center gap-3 lg:hidden">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-xs font-bold text-white"
              >
                RE
              </span>
              <span className="text-sm font-semibold text-slate-900">{organisationName}</span>
            </div>
            <div className="hidden lg:block">
              <p className="text-sm font-semibold text-slate-900">{organisationName}</p>
              <p className="text-xs text-slate-500">{organisationTagline}</p>
            </div>
            <div className="flex items-center gap-3">
              {isPresentation ? (
                <span className="hidden rounded-full bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-800 sm:inline">
                  Demo data
                </span>
              ) : null}
              <div className="flex items-center gap-2">
                <Avatar name={userName} size="sm" />
                <span className="hidden flex-col sm:flex">
                  <span className="text-xs font-semibold text-slate-900">{userName}</span>
                  <span className="text-xs text-slate-500">{userRole}</span>
                </span>
              </div>
              {isPresentation ? null : (
                <form action={signOutAction}>
                  <button
                    type="submit"
                    className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
                  >
                    Sign out
                  </button>
                </form>
              )}
            </div>
          </div>

          <nav
            aria-label="Platform sections"
            className="flex gap-1 overflow-x-auto border-t border-slate-100 px-3 py-2 lg:hidden"
          >
            {nav.map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-brand-50 text-brand-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
