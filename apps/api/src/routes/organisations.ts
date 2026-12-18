import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  countOwners,
  countPendingInvitations,
  findOrganisationById,
  recordAuditEvent,
  updateOrganisation,
} from "@ems/db";
import { AUDIT_ACTIONS, AUDIT_ENTITY_TYPES, normaliseOptionalText } from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface OrganisationRoutesOptions {
  env: ServerEnv;
}

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();

const updateSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  description: optionalText(2000),
  website: optionalText(300),
  city: optionalText(120),
  region: optionalText(120),
  country: optionalText(120),
  currency: z.string().trim().length(3).toUpperCase().optional(),
  timezone: z.string().trim().min(1).max(64).optional(),
});

export const registerOrganisationRoutes: FastifyPluginAsync<OrganisationRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/organisations/current", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "organisation:read");

    const organisation = await findOrganisationById(prisma, context.organisationId);
    if (!organisation) {
      throw notFound("Organisation");
    }

    const [memberCount, projectCount, pendingInvitations, ownerCount] = await Promise.all([
      prisma.organisationMembership.count({
        where: { organisationId: context.organisationId, deletedAt: null },
      }),
      prisma.project.count({
        where: { organisationId: context.organisationId, deletedAt: null },
      }),
      countPendingInvitations(prisma, context.organisationId),
      countOwners(prisma, context.organisationId),
    ]);

    return reply.send({
      organisation,
      viewerRole: context.role,
      counts: {
        members: memberCount,
        projects: projectCount,
        pendingInvitations,
        owners: ownerCount,
      },
    });
  });

  app.patch("/organisations/current", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "organisation:update");
    const input = updateSchema.parse(request.body);

    const existing = await findOrganisationById(prisma, context.organisationId);
    if (!existing) {
      throw notFound("Organisation");
    }

    const organisation = await updateOrganisation(prisma, context.organisationId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.organisationUpdated,
      entityType: AUDIT_ENTITY_TYPES.organisation,
      entityId: context.organisationId,
      metadata: { changed: Object.keys(input) },
    });

    return reply.send({ organisation });
  });
};
