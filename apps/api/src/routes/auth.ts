import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createUser,
  findOrganisationBySlug,
  findUserByEmail,
  findUserCredentialsByEmail,
  recordAuditEvent,
  recordSignIn,
  upsertMembership,
  listMembershipsForUser,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  normaliseEmail,
  permissionsForRole,
  slugify,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError } from "../errors";
import { authenticateRequest } from "../auth/guards";
import { hashPassword, verifyPassword } from "../auth/password";
import { issueSessionToken } from "../auth/tokens";

export interface AuthRoutesOptions {
  env: ServerEnv;
}

const passwordSchema = z.string().min(8, "Use at least 8 characters.").max(200);

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  password: passwordSchema,
  organisationName: z.string().trim().min(2).max(160),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(200),
});

/** Slug for a new organisation, disambiguated if the plain slug is taken. */
async function uniqueOrganisationSlug(base: string): Promise<string> {
  const root = slugify(base) || "organisation";

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = attempt === 0 ? root : `${root}-${attempt + 1}`;
    const existing = await findOrganisationBySlug(prisma, candidate);
    if (!existing) {
      return candidate;
    }
  }

  return `${root}-${Date.now().toString(36)}`;
}

async function describeAccount(userId: string) {
  const memberships = await listMembershipsForUser(prisma, userId);

  return memberships.map((membership) => ({
    organisationId: membership.organisation.id,
    name: membership.organisation.name,
    slug: membership.organisation.slug,
    role: membership.role,
    permissions: permissionsForRole(membership.role),
  }));
}

export const registerAuthRoutes: FastifyPluginAsync<AuthRoutesOptions> = async (app, options) => {
  const { env } = options;

  app.post("/auth/register", async (request, reply) => {
    const input = registerSchema.parse(request.body);
    const email = normaliseEmail(input.email);

    const existing = await findUserByEmail(prisma, email);
    if (existing) {
      throw new ApiError(409, "email_in_use", "An account already exists for this email address.");
    }

    const passwordHash = await hashPassword(input.password);
    const user = await createUser(prisma, { email, name: input.name, passwordHash });
    const slug = await uniqueOrganisationSlug(input.organisationName);

    const organisation = await prisma.organisation.create({
      data: { name: input.organisationName, slug },
      select: { id: true, name: true, slug: true },
    });

    await upsertMembership(prisma, {
      organisationId: organisation.id,
      userId: user.id,
      role: "OWNER",
    });

    await recordAuditEvent(prisma, {
      organisationId: organisation.id,
      actorUserId: user.id,
      action: AUDIT_ACTIONS.organisationRegistered,
      entityType: AUDIT_ENTITY_TYPES.organisation,
      entityId: organisation.id,
      metadata: { name: organisation.name, slug: organisation.slug },
    });

    const session = await issueSessionToken(env.AUTH_SECRET, {
      userId: user.id,
      email: user.email,
    });

    return reply.status(201).send({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      user: { id: user.id, email: user.email, name: user.name },
      organisations: await describeAccount(user.id),
    });
  });

  app.post("/auth/login", async (request, reply) => {
    const input = loginSchema.parse(request.body);
    const email = normaliseEmail(input.email);

    const credentials = await findUserCredentialsByEmail(prisma, email);
    const valid = await verifyPassword(input.password, credentials?.passwordHash);

    if (!credentials || !valid) {
      throw new ApiError(401, "invalid_credentials", "The email or password is incorrect.");
    }

    await recordSignIn(prisma, credentials.id, new Date());

    const session = await issueSessionToken(env.AUTH_SECRET, {
      userId: credentials.id,
      email: credentials.email,
    });

    return reply.send({
      token: session.token,
      expiresAt: session.expiresAt.toISOString(),
      user: { id: credentials.id, email: credentials.email, name: credentials.name },
      organisations: await describeAccount(credentials.id),
    });
  });

  app.get("/auth/me", async (request, reply) => {
    const auth = await authenticateRequest(request, env.AUTH_SECRET);

    return reply.send({
      user: { id: auth.userId, email: auth.email },
      organisations: await describeAccount(auth.userId),
    });
  });
};
