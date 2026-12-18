/**
 * Minimal seed to prove the database wiring end to end.
 *
 * It is idempotent and creates a single demo organisation plus an owner user.
 * Phase 1 replaces this with the full fictional presentation dataset.
 */
import { PrismaClient, MembershipRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main(): Promise<void> {
  const organisation = await prisma.organisation.upsert({
    where: { slug: "demo-development-co" },
    update: {},
    create: {
      name: "Demo Development Co.",
      slug: "demo-development-co",
    },
  });

  const user = await prisma.user.upsert({
    where: { email: "owner@example.com" },
    update: {},
    create: {
      email: "owner@example.com",
      name: "Demo Owner",
    },
  });

  await prisma.organisationMembership.upsert({
    where: {
      organisationId_userId: {
        organisationId: organisation.id,
        userId: user.id,
      },
    },
    update: {},
    create: {
      organisationId: organisation.id,
      userId: user.id,
      role: MembershipRole.OWNER,
    },
  });

  console.log(`Seeded organisation "${organisation.name}" with owner ${user.email}.`);
}

main()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });
