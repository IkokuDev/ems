import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  countOwners,
  findMembershipById,
  listMemberships,
  recordAuditEvent,
  softDeleteMembership,
  updateMembershipRole,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertCanAssignRole,
  assertCanManageMember,
  assertOwnerRemains,
  assignableRolesFor,
  normaliseOptionalText,
} from "@ems/domain";
import { MEMBERSHIP_ROLES } from "@ems/domain";
import type { MembershipRole } from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface MemberRoutesOptions {
  env: ServerEnv;
}

const updateSchema = z.object({
  role: z.enum(MEMBERSHIP_ROLES).optional(),
  jobTitle: z.string().max(120).transform(normaliseOptionalText).nullable().optional(),
});

export const registerMemberRoutes: FastifyPluginAsync<MemberRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/members", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:read");
    const members = await listMemberships(prisma, context.organisationId);

    return reply.send({
      members,
      viewerRole: context.role,
      assignableRoles: assignableRolesFor(context.role),
    });
  });

  app.patch("/members/:membershipId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:manage");
    const { membershipId } = z.object({ membershipId: z.string().min(1) }).parse(request.params);
    const input = updateSchema.parse(request.body);

    const target = await findMembershipById(prisma, context.organisationId, membershipId);
    if (!target) {
      throw notFound("Member");
    }

    assertCanManageMember(context.role, target.role);

    const nextRole: MembershipRole = input.role ?? target.role;

    if (input.role && input.role !== target.role) {
      assertCanAssignRole(context.role, input.role);

      if (target.role === "OWNER" && input.role !== "OWNER") {
        assertOwnerRemains((await countOwners(prisma, context.organisationId)) - 1);
      }
    }

    const membership = await updateMembershipRole(
      prisma,
      context.organisationId,
      membershipId,
      nextRole,
      input.jobTitle === undefined ? undefined : input.jobTitle,
    );

    if (nextRole !== target.role) {
      await recordAuditEvent(prisma, {
        organisationId: context.organisationId,
        actorUserId: context.userId,
        action: AUDIT_ACTIONS.memberRoleChanged,
        entityType: AUDIT_ENTITY_TYPES.membership,
        entityId: membershipId,
        metadata: { from: target.role, to: nextRole },
      });
    }

    return reply.send({ member: membership });
  });

  app.delete("/members/:membershipId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:manage");
    const { membershipId } = z.object({ membershipId: z.string().min(1) }).parse(request.params);

    const target = await findMembershipById(prisma, context.organisationId, membershipId);
    if (!target) {
      throw notFound("Member");
    }

    assertCanManageMember(context.role, target.role);

    if (target.role === "OWNER") {
      assertOwnerRemains((await countOwners(prisma, context.organisationId)) - 1);
    }

    if (target.userId === context.userId) {
      throw new ApiError(422, "cannot_remove_self", "You cannot remove your own membership.");
    }

    await softDeleteMembership(prisma, context.organisationId, membershipId, new Date());

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.memberRemoved,
      entityType: AUDIT_ENTITY_TYPES.membership,
      entityId: membershipId,
      metadata: { role: target.role, email: target.user.email },
    });

    return reply.status(204).send();
  });
};
