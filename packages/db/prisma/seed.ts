/**
 * Seed the fictional demonstration dataset.
 *
 * Everything here is fictional and idempotent: re-running the seed updates the
 * same records rather than duplicating them. It exists so the live-mode
 * application can be explored without a real customer's data.
 *
 * The password hash is produced by the API's own hashing routine (imported
 * directly from the API source) so seeded sign-in credentials are verified by
 * exactly the same code path as a real sign-in.
 */
import { createHash } from "node:crypto";
import { MembershipRole, PrismaClient, ProjectRole } from "@prisma/client";
import type { ProjectHealth, ProjectStatus, ProjectType } from "@prisma/client";
import { hashPassword } from "../../../apps/api/src/auth/password";

const prisma = new PrismaClient();

const DEMO_PASSWORD = "DemoPassw0rd!";
// Deterministic so re-seeding does not create a second pending invitation.
const DEMO_INVITATION_TOKEN = "seeded-demo-invitation-token-not-usable-in-production";

interface DemoMember {
  email: string;
  name: string;
  role: MembershipRole;
  jobTitle: string;
}

const MEMBERS: DemoMember[] = [
  {
    email: "owner@example.com",
    name: "Amara Okonkwo",
    role: "OWNER",
    jobTitle: "Managing Director",
  },
  {
    email: "admin@example.com",
    name: "Tunde Bello",
    role: "ADMIN",
    jobTitle: "Head of Operations",
  },
  {
    email: "manager@example.com",
    name: "Chiamaka Eze",
    role: "MANAGER",
    jobTitle: "Development Manager",
  },
  {
    email: "member@example.com",
    name: "Ifeanyi Nwosu",
    role: "MEMBER",
    jobTitle: "Project Engineer",
  },
  { email: "viewer@example.com", name: "Zainab Musa", role: "VIEWER", jobTitle: "Analyst" },
  {
    email: "contractor@example.com",
    name: "Site Works Ltd",
    role: "CONTRACTOR",
    jobTitle: "Main contractor",
  },
  {
    email: "client@example.com",
    name: "Grace Adeyemi",
    role: "CLIENT",
    jobTitle: "Off-plan buyer",
  },
];

interface DemoProject {
  name: string;
  slug: string;
  code: string;
  type: ProjectType;
  status: ProjectStatus;
  health: ProjectHealth;
  description: string;
  addressLine: string;
  city: string;
  region: string;
  country: string;
  latitude: number;
  longitude: number;
  budgetAmount: number;
  startDate: string;
  targetCompletionDate: string;
  managerEmail: string;
}

const PROJECTS: DemoProject[] = [
  {
    name: "Marine Drive Estate",
    slug: "marine-drive-estate",
    code: "MDE-01",
    type: "RESIDENTIAL",
    status: "ACTIVE",
    health: "ON_TRACK",
    description: "42-unit gated residential estate with shared amenities.",
    addressLine: "Plot 12, Marine Drive",
    city: "Lagos",
    region: "Lagos State",
    country: "Nigeria",
    latitude: 6.4281,
    longitude: 3.4219,
    budgetAmount: 1_850_000_000,
    startDate: "2025-03-01",
    targetCompletionDate: "2027-02-28",
    managerEmail: "manager@example.com",
  },
  {
    name: "Aberdeen Heights",
    slug: "aberdeen-heights",
    code: "ABH-02",
    type: "MIXED_USE",
    status: "ACTIVE",
    health: "AT_RISK",
    description: "Retail podium with eight residential floors above.",
    addressLine: "5 Aberdeen Road",
    city: "Abuja",
    region: "Federal Capital Territory",
    country: "Nigeria",
    latitude: 9.0579,
    longitude: 7.4951,
    budgetAmount: 3_400_000_000,
    startDate: "2024-09-15",
    targetCompletionDate: "2026-12-31",
    managerEmail: "manager@example.com",
  },
  {
    name: "Lekki Logistics Park",
    slug: "lekki-logistics-park",
    code: "LLP-03",
    type: "LOGISTICS",
    status: "PLANNING",
    health: "ON_TRACK",
    description: "Warehousing and distribution park on a 12-hectare site.",
    addressLine: "Km 42, Lekki-Epe Expressway",
    city: "Lekki",
    region: "Lagos State",
    country: "Nigeria",
    latitude: 6.4698,
    longitude: 3.5852,
    budgetAmount: 5_100_000_000,
    startDate: "2026-04-01",
    targetCompletionDate: "2028-06-30",
    managerEmail: "admin@example.com",
  },
  {
    name: "Palm Court Retail",
    slug: "palm-court-retail",
    code: "PCR-04",
    type: "RETAIL",
    status: "ON_HOLD",
    health: "DELAYED",
    description: "Neighbourhood retail centre, paused pending a site re-survey.",
    addressLine: "18 Palm Court Avenue",
    city: "Port Harcourt",
    region: "Rivers State",
    country: "Nigeria",
    latitude: 4.8156,
    longitude: 7.0498,
    budgetAmount: 780_000_000,
    startDate: "2025-07-01",
    targetCompletionDate: "2026-11-30",
    managerEmail: "admin@example.com",
  },
];

async function main(): Promise<void> {
  const passwordHash = await hashPassword(DEMO_PASSWORD);

  const organisation = await prisma.organisation.upsert({
    where: { slug: "demo-development-co" },
    update: {
      name: "Demo Development Co.",
      description: "Fictional estate developer used for demonstration purposes.",
      website: "https://example.com",
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      currency: "NGN",
      timezone: "Africa/Lagos",
    },
    create: {
      name: "Demo Development Co.",
      slug: "demo-development-co",
      description: "Fictional estate developer used for demonstration purposes.",
      website: "https://example.com",
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      currency: "NGN",
      timezone: "Africa/Lagos",
    },
  });

  const userIdByEmail = new Map<string, string>();

  for (const member of MEMBERS) {
    const user = await prisma.user.upsert({
      where: { email: member.email },
      update: { name: member.name, passwordHash },
      create: { email: member.email, name: member.name, passwordHash },
    });

    userIdByEmail.set(member.email, user.id);

    await prisma.organisationMembership.upsert({
      where: { organisationId_userId: { organisationId: organisation.id, userId: user.id } },
      update: { role: member.role, jobTitle: member.jobTitle, deletedAt: null },
      create: {
        organisationId: organisation.id,
        userId: user.id,
        role: member.role,
        jobTitle: member.jobTitle,
      },
    });
  }

  const ownerId = userIdByEmail.get("owner@example.com");

  for (const project of PROJECTS) {
    const managerUserId = userIdByEmail.get(project.managerEmail) ?? null;

    const record = await prisma.project.upsert({
      where: { organisationId_slug: { organisationId: organisation.id, slug: project.slug } },
      update: {
        name: project.name,
        code: project.code,
        type: project.type,
        status: project.status,
        health: project.health,
        description: project.description,
        addressLine: project.addressLine,
        city: project.city,
        region: project.region,
        country: project.country,
        latitude: project.latitude,
        longitude: project.longitude,
        budgetAmount: project.budgetAmount,
        currency: "NGN",
        startDate: new Date(project.startDate),
        targetCompletionDate: new Date(project.targetCompletionDate),
        managerUserId,
        deletedAt: null,
      },
      create: {
        organisationId: organisation.id,
        name: project.name,
        slug: project.slug,
        code: project.code,
        type: project.type,
        status: project.status,
        health: project.health,
        description: project.description,
        addressLine: project.addressLine,
        city: project.city,
        region: project.region,
        country: project.country,
        latitude: project.latitude,
        longitude: project.longitude,
        budgetAmount: project.budgetAmount,
        currency: "NGN",
        startDate: new Date(project.startDate),
        targetCompletionDate: new Date(project.targetCompletionDate),
        managerUserId,
        createdByUserId: ownerId ?? null,
      },
    });

    if (managerUserId) {
      await prisma.projectMembership.upsert({
        where: { projectId_userId: { projectId: record.id, userId: managerUserId } },
        update: { projectRole: ProjectRole.PROJECT_MANAGER, isPrimary: true, deletedAt: null },
        create: {
          projectId: record.id,
          userId: managerUserId,
          projectRole: ProjectRole.PROJECT_MANAGER,
          isPrimary: true,
        },
      });
    }

    const engineerId = userIdByEmail.get("member@example.com");
    if (engineerId) {
      await prisma.projectMembership.upsert({
        where: { projectId_userId: { projectId: record.id, userId: engineerId } },
        update: { projectRole: ProjectRole.SITE_SUPERVISOR, deletedAt: null },
        create: {
          projectId: record.id,
          userId: engineerId,
          projectRole: ProjectRole.SITE_SUPERVISOR,
        },
      });
    }
  }

  await prisma.invitation.upsert({
    where: { tokenHash: createHash("sha256").update(DEMO_INVITATION_TOKEN).digest("hex") },
    update: {},
    create: {
      organisationId: organisation.id,
      email: "newcomer@example.com",
      role: MembershipRole.MEMBER,
      tokenHash: createHash("sha256").update(DEMO_INVITATION_TOKEN).digest("hex"),
      invitedByUserId: ownerId ?? null,
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
    },
  });

  console.log(
    `Seeded "${organisation.name}" with ${MEMBERS.length} members and ${PROJECTS.length} projects.`,
  );
  console.log(`Demo sign-in: owner@example.com / ${DEMO_PASSWORD}`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
