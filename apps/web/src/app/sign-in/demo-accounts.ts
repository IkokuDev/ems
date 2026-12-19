/**
 * The seeded demo accounts, mirrored from `packages/db/prisma/seed.ts`.
 *
 * The sign-in page renders one button per entry so the whole application can be
 * explored without typing credentials. This module deliberately holds no
 * secrets: the shared demo password lives only in the server action that
 * performs the sign-in.
 */
export interface DemoAccount {
  role: string;
  label: string;
  email: string;
  summary: string;
}

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    role: "OWNER",
    label: "Owner",
    email: "owner@example.com",
    summary: "Everything, including organisation settings.",
  },
  {
    role: "ADMIN",
    label: "Admin",
    email: "admin@example.com",
    summary: "Everything except deleting the organisation.",
  },
  {
    role: "MANAGER",
    label: "Manager",
    email: "manager@example.com",
    summary: "Projects, documents, finance, and client relations.",
  },
  {
    role: "MEMBER",
    label: "Member",
    email: "member@example.com",
    summary: "Day-to-day delivery; can upload documents.",
  },
  {
    role: "VIEWER",
    label: "Viewer",
    email: "viewer@example.com",
    summary: "Read-only across the organisation.",
  },
  {
    role: "CONTRACTOR",
    label: "Contractor",
    email: "contractor@example.com",
    summary: "Site updates and document uploads.",
  },
  {
    role: "CLIENT",
    label: "Client",
    email: "client@example.com",
    summary: "The client portal only.",
  },
];
