import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  assignProjectMember,
  createProject,
  findOrganisationById,
  findProjectById,
  findOwnedProjectId,
  listProjects,
  listProjectMembers,
  recordAuditEvent,
  removeProjectMember,
  softDeleteProject,
  updateProject,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  PROJECT_HEALTHS,
  PROJECT_ROLES,
  PROJECT_STATUSES,
  PROJECT_TYPES,
  assertProjectCoordinates,
  assertProjectSchedule,
  normaliseOptionalText,
  projectSlug,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ProjectRoutesOptions {
  env: ServerEnv;
}

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();

const optionalNumber = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable()).optional();

const optionalDate = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable()).optional();

const projectFields = {
  name: z.string().trim().min(2).max(160),
  code: optionalText(40),
  type: z.enum(PROJECT_TYPES),
  status: z.enum(PROJECT_STATUSES),
  health: z.enum(PROJECT_HEALTHS),
  description: optionalText(2000),
  addressLine: optionalText(200),
  city: optionalText(120),
  region: optionalText(120),
  country: optionalText(120),
  latitude: optionalNumber(),
  longitude: optionalNumber(),
  budgetAmount: optionalNumber(),
  currency: z.string().trim().length(3).toUpperCase(),
  startDate: optionalDate(),
  targetCompletionDate: optionalDate(),
  actualCompletionDate: optionalDate(),
  managerUserId: z.string().min(1).nullable().optional(),
};

const createProjectSchema = z.object({
  ...projectFields,
  type: projectFields.type.default("RESIDENTIAL"),
  status: projectFields.status.default("PLANNING"),
  health: projectFields.health.default("ON_TRACK"),
  currency: projectFields.currency.optional(),
});

const updateProjectSchema = z.object(projectFields).partial();

const listQuerySchema = z.object({
  status: z.enum(PROJECT_STATUSES).optional(),
  type: z.enum(PROJECT_TYPES).optional(),
  search: z.string().trim().max(120).optional(),
});

const projectIdSchema = z.object({ projectId: z.string().min(1) });

const assignSchema = z.object({
  userId: z.string().min(1),
  projectRole: z.enum(PROJECT_ROLES),
  isPrimary: z.boolean().optional(),
});

export const registerProjectRoutes: FastifyPluginAsync<ProjectRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  app.get("/projects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");
    const query = listQuerySchema.parse(request.query);

    return reply.send({
      projects: await listProjects(prisma, context.organisationId, query),
    });
  });

  app.post("/projects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:create");
    const input = createProjectSchema.parse(request.body);

    assertProjectSchedule(input);
    assertProjectCoordinates(input);

    if (input.managerUserId) {
      await assertOrganisationMember(context.organisationId, input.managerUserId);
    }

    const organisation = await findOrganisationById(prisma, context.organisationId);

    const project = await createProject(prisma, {
      ...input,
      organisationId: context.organisationId,
      slug: projectSlug(input.name),
      currency: input.currency ?? organisation?.currency ?? "NGN",
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.projectCreated,
      entityType: AUDIT_ENTITY_TYPES.project,
      entityId: project.id,
      metadata: { name: project.name, slug: project.slug },
    });

    return reply.status(201).send({ project });
  });

  app.get("/projects/:projectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");
    const { projectId } = projectIdSchema.parse(request.params);

    const project = await findProjectById(prisma, context.organisationId, projectId);
    if (!project) {
      throw notFound("Project");
    }

    return reply.send({ project });
  });

  app.patch("/projects/:projectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = updateProjectSchema.parse(request.body);

    const existing = await findProjectById(prisma, context.organisationId, projectId);
    if (!existing) {
      throw notFound("Project");
    }

    // An absent field is not the same as a cleared one: `??` would treat an
    // explicit `null` as "keep the stored value", which lets a client clear one
    // coordinate without the other and slip past the all-or-nothing guard.
    assertProjectSchedule({
      startDate: pickDate(input.startDate, existing.startDate),
      targetCompletionDate: pickDate(input.targetCompletionDate, existing.targetCompletionDate),
      actualCompletionDate: pickDate(input.actualCompletionDate, existing.actualCompletionDate),
    });

    assertProjectCoordinates({
      latitude: pickNumber(input.latitude, existing.latitude),
      longitude: pickNumber(input.longitude, existing.longitude),
    });

    if (input.managerUserId) {
      await assertOrganisationMember(context.organisationId, input.managerUserId);
    }

    const project = await updateProject(prisma, context.organisationId, projectId, {
      ...input,
      ...(input.name ? { slug: projectSlug(input.name) } : {}),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.projectUpdated,
      entityType: AUDIT_ENTITY_TYPES.project,
      entityId: projectId,
      metadata: { changed: Object.keys(input) },
    });

    return reply.send({ project });
  });

  app.delete("/projects/:projectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:delete");
    const { projectId } = projectIdSchema.parse(request.params);

    const existing = await findProjectById(prisma, context.organisationId, projectId);
    if (!existing) {
      throw notFound("Project");
    }

    await softDeleteProject(prisma, context.organisationId, projectId, new Date());

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.projectArchived,
      entityType: AUDIT_ENTITY_TYPES.project,
      entityId: projectId,
      metadata: { name: existing.name },
    });

    return reply.status(204).send();
  });

  app.get("/projects/:projectId/team", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");
    const { projectId } = projectIdSchema.parse(request.params);

    if (!(await findOwnedProjectId(prisma, context.organisationId, projectId))) {
      throw notFound("Project");
    }

    return reply.send({
      members: await listProjectMembers(prisma, context.organisationId, projectId),
    });
  });

  app.post("/projects/:projectId/team", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = assignSchema.parse(request.body);

    if (!(await findOwnedProjectId(prisma, context.organisationId, projectId))) {
      throw notFound("Project");
    }

    await assertOrganisationMember(context.organisationId, input.userId);

    const member = await assignProjectMember(prisma, {
      projectId,
      userId: input.userId,
      projectRole: input.projectRole,
      isPrimary: input.isPrimary ?? false,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.projectMemberAssigned,
      entityType: AUDIT_ENTITY_TYPES.projectMembership,
      entityId: member.id,
      metadata: { projectId, userId: input.userId, projectRole: input.projectRole },
    });

    return reply.status(201).send({ member });
  });

  app.delete("/projects/:projectId/team/:membershipId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId, membershipId } = z
      .object({ projectId: z.string().min(1), membershipId: z.string().min(1) })
      .parse(request.params);

    const removed = await removeProjectMember(
      prisma,
      context.organisationId,
      membershipId,
      new Date(),
    );

    if (!removed) {
      throw notFound("Project team member");
    }

    if (removed.projectId !== projectId) {
      throw notFound("Project team member");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.projectMemberRemoved,
      entityType: AUDIT_ENTITY_TYPES.projectMembership,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, userId: removed.userId },
    });

    return reply.status(204).send();
  });

  async function assertOrganisationMember(organisationId: string, userId: string): Promise<void> {
    const membership = await prisma.organisationMembership.findFirst({
      where: { organisationId, userId, deletedAt: null },
      select: { id: true },
    });

    if (!membership) {
      throw new ApiError(
        422,
        "not_a_member",
        "The selected person is not a member of this organisation.",
      );
    }
  }
};

/** Prisma returns Decimal for numeric columns; normalise back to a number. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Resolve a patchable numeric field. An absent field keeps the stored value;
 * an explicit `null` clears it. Using `??` here would collapse the two and let
 * a client clear one coordinate while the other silently reverted to storage.
 */
function pickNumber(input: number | null | undefined, existing: unknown): number | null {
  return input === undefined ? toNumber(existing) : input;
}

/** Resolve a patchable date field with the same absent-versus-cleared rule. */
function pickDate(input: Date | null | undefined, existing: Date | null): Date | null {
  return input === undefined ? existing : input;
}
