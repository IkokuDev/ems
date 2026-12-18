import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createInvitation,
  createUser,
  findInvitationById,
  findInvitationByTokenHash,
  findPendingInvitationForEmail,
  findUserCredentialsByEmail,
  listInvitations,
  recordAuditEvent,
  recordSignIn,
  setUserPassword,
  setInvitationStatus,
  upsertMembership,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertCanInviteRole,
  effectiveInvitationStatus,
  invitationExpiresAt,
  isInvitationUsable,
  normaliseEmail,
  permissionsForRole,
} from "@ems/domain";
import { MEMBERSHIP_ROLES } from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";
import { hashPassword, verifyPassword } from "../auth/password";
import { generateInvitationToken, hashInvitationToken, issueSessionToken } from "../auth/tokens";

export interface InvitationRoutesOptions {
  env: ServerEnv;
}

const createSchema = z.object({
  email: z.string().trim().email().max(254),
  role: z.enum(MEMBERSHIP_ROLES).default("MEMBER"),
});

const acceptSchema = z.object({
  token: z.string().min(10).max(500),
  name: z.string().trim().min(2).max(120).optional(),
  password: z.string().min(8).max(200).optional(),
});

export const registerInvitationRoutes: FastifyPluginAsync<InvitationRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/invitations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:read");
    const now = new Date();
    const invitations = await listInvitations(prisma, context.organisationId);

    return reply.send({
      invitations: invitations.map((invitation) => ({
        ...invitation,
        status: effectiveInvitationStatus(invitation, now),
        tokenHash: undefined,
      })),
    });
  });

  app.post("/invitations", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:invite");
    const input = createSchema.parse(request.body);
    const email = normaliseEmail(input.email);

    assertCanInviteRole(context.role, input.role);

    const existingMember = await prisma.organisationMembership.findFirst({
      where: { organisationId: context.organisationId, deletedAt: null, user: { email } },
      select: { id: true },
    });

    if (existingMember) {
      throw new ApiError(
        409,
        "already_a_member",
        "That person is already a member of this organisation.",
      );
    }

    if (await findPendingInvitationForEmail(prisma, context.organisationId, email)) {
      throw new ApiError(
        409,
        "invitation_pending",
        "An invitation for this address is already pending.",
      );
    }

    const token = generateInvitationToken();
    const invitation = await createInvitation(prisma, {
      organisationId: context.organisationId,
      email,
      role: input.role,
      tokenHash: hashInvitationToken(token),
      invitedByUserId: context.userId,
      expiresAt: invitationExpiresAt(new Date()),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.memberInvited,
      entityType: AUDIT_ENTITY_TYPES.invitation,
      entityId: invitation.id,
      metadata: { email, role: input.role },
    });

    return reply.status(201).send({
      invitation: {
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
      },
      // Shown once: only the hash is stored, so this cannot be recovered later.
      acceptToken: token,
    });
  });

  app.delete("/invitations/:invitationId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "member:invite");
    const { invitationId } = z.object({ invitationId: z.string().min(1) }).parse(request.params);

    const invitation = await findInvitationById(prisma, context.organisationId, invitationId);
    if (!invitation) {
      throw notFound("Invitation");
    }

    if (invitation.status !== "PENDING") {
      throw new ApiError(409, "not_pending", "Only a pending invitation can be revoked.");
    }

    await setInvitationStatus(prisma, context.organisationId, invitationId, "REVOKED", {
      revokedAt: new Date(),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.memberInvitationRevoked,
      entityType: AUDIT_ENTITY_TYPES.invitation,
      entityId: invitationId,
      metadata: { email: invitation.email },
    });

    return reply.status(204).send();
  });

  /**
   * Public: the invitee may not have an account yet. An existing account must
   * supply its own password, which is verified before the membership is added.
   */
  app.post("/invitations/accept", async (request, reply) => {
    const input = acceptSchema.parse(request.body);
    const tokenHash = hashInvitationToken(input.token);

    const invitation = await findInvitationByTokenHash(prisma, tokenHash);
    if (!invitation) {
      throw notFound("Invitation");
    }

    if (!isInvitationUsable(invitation, new Date())) {
      throw new ApiError(
        410,
        "invitation_not_usable",
        effectiveInvitationStatus(invitation, new Date()) === "EXPIRED"
          ? "This invitation has expired."
          : "This invitation is no longer valid.",
      );
    }

    const existingUser = await findUserCredentialsByEmail(prisma, invitation.email);
    let userId: string;
    let userEmail: string;
    let userName: string | null;

    if (existingUser) {
      if (existingUser.passwordHash) {
        const valid = await verifyPassword(input.password ?? "", existingUser.passwordHash);
        if (!valid) {
          throw new ApiError(
            401,
            "invalid_credentials",
            "The password for this account is incorrect.",
          );
        }
      } else {
        if (!input.password) {
          throw new ApiError(422, "password_required", "Set a password to activate this account.");
        }
        await setUserPassword(prisma, existingUser.id, await hashPassword(input.password));
      }

      userId = existingUser.id;
      userEmail = existingUser.email;
      userName = existingUser.name;
    } else {
      if (!input.password) {
        throw new ApiError(
          422,
          "password_required",
          "A password is required to create your account.",
        );
      }

      const created = await createUser(prisma, {
        email: invitation.email,
        name: input.name ?? null,
        passwordHash: await hashPassword(input.password),
      });

      userId = created.id;
      userEmail = created.email;
      userName = created.name;
    }

    const membership = await upsertMembership(prisma, {
      organisationId: invitation.organisationId,
      userId,
      role: invitation.role,
    });

    await setInvitationStatus(prisma, invitation.organisationId, invitation.id, "ACCEPTED", {
      acceptedAt: new Date(),
      acceptedByUserId: userId,
    });

    await recordSignIn(prisma, userId, new Date());

    await recordAuditEvent(prisma, {
      organisationId: invitation.organisationId,
      actorUserId: userId,
      action: AUDIT_ACTIONS.memberInvitationAccepted,
      entityType: AUDIT_ENTITY_TYPES.invitation,
      entityId: invitation.id,
      metadata: { email: userEmail, role: invitation.role },
    });

    const session = await issueSessionToken(env.AUTH_SECRET, { userId, email: userEmail });

    return reply.send({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      user: { id: userId, email: userEmail, name: userName },
      organisation: {
        id: invitation.organisation.id,
        name: invitation.organisation.name,
        slug: invitation.organisation.slug,
        role: membership.role,
        permissions: permissionsForRole(membership.role),
      },
      invitation: { id: invitation.id, email: invitation.email, role: invitation.role },
    });
  });
};
