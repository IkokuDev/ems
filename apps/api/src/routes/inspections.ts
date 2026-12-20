import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createInspection,
  createReinspection,
  findOwnedInspection,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  listInspectionsForProject,
  recordAuditEvent,
  softDeleteInspection,
  updateInspection,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  INSPECTION_STATUSES,
  INSPECTION_TYPES,
  assertInspectionDetails,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface InspectionRoutesOptions {
  env: ServerEnv;
}

/**
 * Inspection routes: the structural, MEP, snagging, pre-handover, and final
 * inspections an organisation carries out on a client's unit.
 *
 * An inspection is scoped through its owning project, so another tenant's
 * inspection can never be reached even if its opaque id is known. Reads need
 * `client:read`; every write needs `client:manage`. The domain rule that keeps
 * an outcome consistent with its snag count is applied here, so an interface
 * can never record a clean completion that still leaves snags open.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const inspectionIdSchema = z.object({ inspectionId: z.string().min(1) });

/** A blank string from a form is an absent value, not an invalid one. */
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const inspectionFields = {
  unitId: optionalId,
  stakeholderId: optionalId,
  inspectionType: z.enum(INSPECTION_TYPES),
  status: z.enum(INSPECTION_STATUSES),
  scheduledFor: optionalDate,
  completedAt: optionalDate,
  inspectorName: z.string().trim().max(160).nullish(),
  findings: z.string().trim().max(4000).nullish(),
  openSnags: z.coerce.number().int().min(0).max(100000),
};

const createInspectionSchema = z.object({
  ...inspectionFields,
  openSnags: inspectionFields.openSnags.default(0),
});
const updateInspectionSchema = z.object(inspectionFields).partial();

const reinspectionSchema = z.object({ scheduledFor: optionalDate });

export const registerInspectionRoutes: FastifyPluginAsync<InspectionRoutesOptions> = async (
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

  /** A unit may only be attached to an inspection on the same project. */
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

  /** A stakeholder named on an inspection must belong to the same project. */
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

  /** Load an inspection the caller may reach, or 404. */
  async function requireInspection(organisationId: string, inspectionId: string) {
    const inspection = await findOwnedInspection(prisma, organisationId, inspectionId);
    if (!inspection) {
      throw notFound("Inspection");
    }
    return inspection;
  }

  app.get("/projects/:projectId/inspections", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const inspections = await listInspectionsForProject(prisma, context.organisationId, projectId);

    return reply.send({ inspections });
  });

  app.post("/projects/:projectId/inspections", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createInspectionSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertInspectionDetails({
      inspectionType: input.inspectionType,
      status: input.status,
      openSnags: input.openSnags,
    });

    const inspection = await createInspection(prisma, {
      projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      inspectionType: input.inspectionType,
      status: input.status,
      scheduledFor: input.scheduledFor ?? null,
      completedAt: input.completedAt ?? null,
      inspectorName: input.inspectorName ?? null,
      findings: input.findings ?? null,
      openSnags: input.openSnags,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.inspectionCreated,
      entityType: AUDIT_ENTITY_TYPES.inspection,
      entityId: inspection.id,
      metadata: { projectId, inspectionType: inspection.inspectionType, status: inspection.status },
    });

    return reply.status(201).send({ inspection });
  });

  app.patch("/inspections/:inspectionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { inspectionId } = inspectionIdSchema.parse(request.params);
    const input = updateInspectionSchema.parse(request.body);

    const existing = await requireInspection(context.organisationId, inspectionId);

    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );

    // Validate the record as it will stand after the edit, not just the patch.
    assertInspectionDetails({
      inspectionType: input.inspectionType ?? existing.inspectionType,
      status: input.status ?? existing.status,
      openSnags: input.openSnags ?? existing.openSnags,
    });

    const inspection = await updateInspection(prisma, context.organisationId, inspectionId, {
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.inspectionType === undefined ? {} : { inspectionType: input.inspectionType }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.scheduledFor === undefined ? {} : { scheduledFor: input.scheduledFor }),
      ...(input.completedAt === undefined ? {} : { completedAt: input.completedAt }),
      ...(input.inspectorName === undefined ? {} : { inspectorName: input.inspectorName }),
      ...(input.findings === undefined ? {} : { findings: input.findings }),
      ...(input.openSnags === undefined ? {} : { openSnags: input.openSnags }),
    });

    if (!inspection) {
      throw notFound("Inspection");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.inspectionUpdated,
      entityType: AUDIT_ENTITY_TYPES.inspection,
      entityId: inspection.id,
      metadata: { projectId: inspection.projectId, changed: Object.keys(input) },
    });

    return reply.send({ inspection });
  });

  app.post("/inspections/:inspectionId/reinspect", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { inspectionId } = inspectionIdSchema.parse(request.params);
    const input = reinspectionSchema.parse(request.body ?? {});

    const existing = await requireInspection(context.organisationId, inspectionId);

    // A reinspection repeats the same inspection on the same unit and
    // stakeholder, linked back to the one it repeats so the history is clear.
    const reinspection = await createReinspection(prisma, {
      projectId: existing.projectId,
      unitId: existing.unitId,
      stakeholderId: existing.stakeholderId,
      inspectionType: existing.inspectionType,
      status: "SCHEDULED",
      scheduledFor: input.scheduledFor ?? null,
      openSnags: 0,
      reinspectionOfId: inspectionId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.inspectionCreated,
      entityType: AUDIT_ENTITY_TYPES.inspection,
      entityId: reinspection.id,
      metadata: {
        projectId: reinspection.projectId,
        inspectionType: reinspection.inspectionType,
        reinspectionOfId: inspectionId,
      },
    });

    return reply.status(201).send({ inspection: reinspection });
  });

  app.delete("/inspections/:inspectionId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { inspectionId } = inspectionIdSchema.parse(request.params);

    await requireInspection(context.organisationId, inspectionId);

    const removed = await softDeleteInspection(
      prisma,
      context.organisationId,
      inspectionId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Inspection");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.inspectionDeleted,
      entityType: AUDIT_ENTITY_TYPES.inspection,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, inspectionType: removed.inspectionType },
    });

    return reply.status(204).send();
  });
};
