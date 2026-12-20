import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  assignSnag,
  createSnag,
  findOwnedInspection,
  findOwnedProjectId,
  findOwnedSnag,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listSnagsForProject,
  recordAuditEvent,
  resolveSnag,
  softDeleteSnag,
  updateSnag,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  SNAG_STATUSES,
  assertSnagDetails,
  assertSnagResolvable,
  normaliseOptionalText,
  summariseSnags,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface SnagRoutesOptions {
  env: ServerEnv;
}

/**
 * Snag routes: the defects an inspection leaves behind.
 *
 * A snag is scoped through its owning project, so another tenant's snag can
 * never be reached even if its opaque id is known. Reads need `client:read`;
 * every write needs `client:manage`. The lifecycle guards live in
 * `@ems/domain`, so an interface can never confirm a snag that was never
 * resolved, nor resolve one that is already closed.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const snagIdSchema = z.object({ snagId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();

const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const snagFields = {
  inspectionId: optionalId,
  unitId: optionalId,
  stakeholderId: optionalId,
  sequence: z.coerce.number().int().min(0).max(100000).optional(),
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  location: z.string().trim().max(200).nullish(),
  status: z.enum(SNAG_STATUSES),
};

const createSnagSchema = z.object({
  ...snagFields,
  status: snagFields.status.default("OPEN"),
  raisedByClient: z.boolean().optional(),
});
const updateSnagSchema = z.object(snagFields).partial();

const assignSnagSchema = z.object({
  assignedToUserId: z
    .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
    .optional(),
});

const resolveSnagSchema = z.object({
  resolutionNote: z.string().trim().min(1).max(4000),
  evidenceDocumentId: optionalId,
});

export const registerSnagRoutes: FastifyPluginAsync<SnagRoutesOptions> = async (app, options) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any read or write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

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

  async function assertStakeholderOnProject(
    organisationId: string,
    projectId: string,
    stakeholderId: string | null | undefined,
  ): Promise<void> {
    if (stakeholderId === null || stakeholderId === undefined) {
      return;
    }
    const stakeholder = await findOwnedStakeholder(prisma, organisationId, stakeholderId);
    if (!stakeholder || stakeholder.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
    }
  }

  async function assertInspectionOnProject(
    organisationId: string,
    projectId: string,
    inspectionId: string | null | undefined,
  ): Promise<void> {
    if (inspectionId === null || inspectionId === undefined) {
      return;
    }
    const inspection = await findOwnedInspection(prisma, organisationId, inspectionId);
    if (!inspection || inspection.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The inspection does not belong to this project.",
      );
    }
  }

  /** A snag may only be assigned to someone who already belongs to the organisation. */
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

  async function requireSnag(organisationId: string, snagId: string) {
    const snag = await findOwnedSnag(prisma, organisationId, snagId);
    if (!snag) {
      throw notFound("Snag");
    }
    return snag;
  }

  app.get("/projects/:projectId/snags", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const snags = await listSnagsForProject(prisma, context.organisationId, projectId);

    return reply.send({ snags, summary: summariseSnags(snags.map((s) => ({ status: s.status }))) });
  });

  app.post("/projects/:projectId/snags", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createSnagSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertInspectionOnProject(context.organisationId, projectId, input.inspectionId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertSnagDetails({ title: input.title });

    const snag = await createSnag(prisma, {
      projectId,
      inspectionId: input.inspectionId ?? null,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      sequence: input.sequence ?? 1,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      status: input.status,
      raisedByClient: input.raisedByClient ?? false,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagCreated,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId, title: snag.title, status: snag.status },
    });

    return reply.status(201).send({ snag });
  });

  app.patch("/snags/:snagId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { snagId } = snagIdSchema.parse(request.params);
    const input = updateSnagSchema.parse(request.body);

    const existing = await requireSnag(context.organisationId, snagId);

    await assertInspectionOnProject(context.organisationId, existing.projectId, input.inspectionId);
    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );

    if (input.title !== undefined) {
      assertSnagDetails({ title: input.title });
    }

    const snag = await updateSnag(prisma, context.organisationId, snagId, {
      ...(input.inspectionId === undefined ? {} : { inspectionId: input.inspectionId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.sequence === undefined ? {} : { sequence: input.sequence }),
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.location === undefined ? {} : { location: input.location }),
    });

    if (!snag) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagUpdated,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId: snag.projectId, changed: Object.keys(input) },
    });

    return reply.send({ snag });
  });

  app.post("/snags/:snagId/assign", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { snagId } = snagIdSchema.parse(request.params);
    const input = assignSnagSchema.parse(request.body ?? {});

    await requireSnag(context.organisationId, snagId);

    if (input.assignedToUserId) {
      await assertOrganisationMember(context.organisationId, input.assignedToUserId);
    }

    const snag = await assignSnag(
      prisma,
      context.organisationId,
      snagId,
      input.assignedToUserId ?? null,
    );
    if (!snag) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagUpdated,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId: snag.projectId, assignedToUserId: snag.assignedToUserId },
    });

    return reply.send({ snag });
  });

  app.post("/snags/:snagId/resolve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { snagId } = snagIdSchema.parse(request.params);
    const input = resolveSnagSchema.parse(request.body);

    const existing = await requireSnag(context.organisationId, snagId);
    assertSnagResolvable(existing.status);

    const snag = await resolveSnag(prisma, context.organisationId, snagId, {
      resolutionNote: input.resolutionNote,
      evidenceDocumentId: input.evidenceDocumentId ?? null,
      resolvedByUserId: context.userId,
      at: new Date(),
    });
    if (!snag) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagResolved,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: snag.id,
      metadata: { projectId: snag.projectId, evidenceDocumentId: snag.evidenceDocumentId },
    });

    return reply.send({ snag });
  });

  app.delete("/snags/:snagId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { snagId } = snagIdSchema.parse(request.params);

    await requireSnag(context.organisationId, snagId);

    const removed = await softDeleteSnag(prisma, context.organisationId, snagId, new Date());
    if (!removed) {
      throw notFound("Snag");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.snagDeleted,
      entityType: AUDIT_ENTITY_TYPES.snag,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
