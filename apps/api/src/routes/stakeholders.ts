import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createStakeholder,
  findMembershipForUser,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  grantStakeholderAccess,
  listStakeholdersForOrganisation,
  listStakeholdersForProject,
  recordAuditEvent,
  revokeStakeholderAccess,
  softDeleteStakeholder,
  updateStakeholder,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  STAKEHOLDER_RELATIONSHIPS,
  assertStakeholderDetails,
  normaliseEmail,
  normaliseStakeholderName,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface StakeholderRoutesOptions {
  env: ServerEnv;
}

/**
 * Stakeholder routes: the client register and the explicit grant of portal
 * access.
 *
 * A stakeholder carries its organisation directly and also belongs to a
 * project, so it is both readable across the register and scoped through the
 * owning project. Reads need `client:read`; adding, editing, removing, and
 * granting or revoking portal access all need `client:manage`.
 *
 * A relationship and portal access are separate facts: creating a stakeholder
 * records who someone is to a development, while access is only granted once
 * the person has a user account linked and the grant is stamped.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const stakeholderIdSchema = z.object({ stakeholderId: z.string().min(1) });

const stakeholderFields = {
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(60).nullish(),
  relationship: z.enum(STAKEHOLDER_RELATIONSHIPS),
  unitId: z.string().trim().min(1).nullish(),
  notes: z.string().trim().max(2000).nullish(),
};

const createStakeholderSchema = z.object(stakeholderFields);
const updateStakeholderSchema = z.object(stakeholderFields).partial();
const grantAccessSchema = z.object({ userId: z.string().trim().min(1) });

export const registerStakeholderRoutes: FastifyPluginAsync<StakeholderRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** A unit may only be attached to a stakeholder on the same project. */
  async function assertUnitOnProject(
    organisationId: string,
    projectId: string,
    unitId: string | null | undefined,
  ): Promise<void> {
    if (unitId === null || unitId === undefined) {
      return;
    }

    const owned = await findOwnedUnitProject(prisma, organisationId, unitId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
    }
  }

  /** Load a stakeholder the caller may reach, or 404. */
  async function requireStakeholder(organisationId: string, stakeholderId: string) {
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder) {
      throw notFound("Stakeholder");
    }
    return stakeholder;
  }

  app.get("/stakeholders", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const query = z
      .object({ projectId: z.string().trim().min(1).optional() })
      .parse(request.query ?? {});

    if (query.projectId) {
      await assertProject(context.organisationId, query.projectId);
    }

    const stakeholders = await listStakeholdersForOrganisation(prisma, context.organisationId, {
      ...(query.projectId ? { projectId: query.projectId } : {}),
    });

    return reply.send({ stakeholders });
  });

  app.get("/projects/:projectId/stakeholders", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const stakeholders = await listStakeholdersForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ stakeholders });
  });

  app.post("/projects/:projectId/stakeholders", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createStakeholderSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);

    assertStakeholderDetails({
      name: input.name,
      email: input.email,
      relationship: input.relationship,
    });

    const stakeholder = await createStakeholder(prisma, {
      organisationId: context.organisationId,
      projectId,
      unitId: input.unitId ?? null,
      name: normaliseStakeholderName(input.name),
      email: normaliseEmail(input.email),
      phone: input.phone ?? null,
      relationship: input.relationship,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.stakeholderCreated,
      entityType: AUDIT_ENTITY_TYPES.stakeholder,
      entityId: stakeholder.id,
      metadata: {
        projectId,
        name: stakeholder.name,
        relationship: stakeholder.relationship,
      },
    });

    return reply.status(201).send({ stakeholder });
  });

  app.patch("/stakeholders/:stakeholderId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { stakeholderId } = stakeholderIdSchema.parse(request.params);
    const input = updateStakeholderSchema.parse(request.body);

    const existing = await requireStakeholder(context.organisationId, stakeholderId);

    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);

    // Validate the merged result so a partial patch cannot leave the record invalid.
    assertStakeholderDetails({
      name: input.name ?? existing.name,
      email: input.email ?? existing.email,
      relationship: input.relationship ?? existing.relationship,
    });

    const stakeholder = await updateStakeholder(prisma, context.organisationId, stakeholderId, {
      ...(input.name === undefined ? {} : { name: normaliseStakeholderName(input.name) }),
      ...(input.email === undefined ? {} : { email: normaliseEmail(input.email) }),
      ...(input.phone === undefined ? {} : { phone: input.phone }),
      ...(input.relationship === undefined ? {} : { relationship: input.relationship }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });

    if (!stakeholder) {
      throw notFound("Stakeholder");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.stakeholderUpdated,
      entityType: AUDIT_ENTITY_TYPES.stakeholder,
      entityId: stakeholder.id,
      metadata: { projectId: stakeholder.projectId, changed: Object.keys(input) },
    });

    return reply.send({ stakeholder });
  });

  app.delete("/stakeholders/:stakeholderId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { stakeholderId } = stakeholderIdSchema.parse(request.params);

    await requireStakeholder(context.organisationId, stakeholderId);

    const removed = await softDeleteStakeholder(
      prisma,
      context.organisationId,
      stakeholderId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Stakeholder");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.stakeholderDeleted,
      entityType: AUDIT_ENTITY_TYPES.stakeholder,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  app.post("/stakeholders/:stakeholderId/access", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { stakeholderId } = stakeholderIdSchema.parse(request.params);
    const { userId } = grantAccessSchema.parse(request.body);

    await requireStakeholder(context.organisationId, stakeholderId);

    // Portal access is only meaningful for someone who is already a member of
    // this organisation; the account and the relationship are linked here.
    const membership = await findMembershipForUser(prisma, context.organisationId, userId);
    if (!membership) {
      throw new ApiError(
        422,
        "invalid_reference",
        "That user is not a member of this organisation.",
      );
    }

    const stakeholder = await grantStakeholderAccess(
      prisma,
      context.organisationId,
      stakeholderId,
      userId,
      new Date(),
    );
    if (!stakeholder) {
      throw notFound("Stakeholder");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.stakeholderAccessGranted,
      entityType: AUDIT_ENTITY_TYPES.stakeholder,
      entityId: stakeholder.id,
      metadata: { projectId: stakeholder.projectId, userId },
    });

    return reply.send({ stakeholder });
  });

  app.delete("/stakeholders/:stakeholderId/access", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { stakeholderId } = stakeholderIdSchema.parse(request.params);

    await requireStakeholder(context.organisationId, stakeholderId);

    const stakeholder = await revokeStakeholderAccess(
      prisma,
      context.organisationId,
      stakeholderId,
    );
    if (!stakeholder) {
      throw notFound("Stakeholder");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.stakeholderAccessRevoked,
      entityType: AUDIT_ENTITY_TYPES.stakeholder,
      entityId: stakeholder.id,
      metadata: { projectId: stakeholder.projectId },
    });

    return reply.send({ stakeholder });
  });
};
