import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createAsset,
  createBuilding,
  createPhase,
  createUnit,
  findOrganisationById,
  findOwnedAsset,
  findOwnedBuildingProject,
  findOwnedPhase,
  findOwnedProjectId,
  findOwnedUnit,
  findOwnedUnitProject,
  projectStructure,
  recordAuditEvent,
  softDeleteAsset,
  softDeleteBuilding,
  softDeletePhase,
  softDeleteUnit,
  updateAsset,
  updateBuilding,
  updatePhase,
  updateUnit,
} from "@ems/db";
import {
  ASSET_CATEGORIES,
  ASSET_STATUSES,
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  BUILDING_STATUSES,
  PHASE_STATUSES,
  UNIT_STATUSES,
  UNIT_TYPES,
  assertAssetDetails,
  assertProjectSchedule,
  assertUnitDetails,
  normaliseOptionalText,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface StructureRoutesOptions {
  env: ServerEnv;
}

/**
 * Delivery-structure routes.
 *
 * A project is broken into phases, buildings, units, and assets. All four are
 * scoped through the owning project's organisation, so the same permission that
 * governs a project (`project:read` to view, `project:update` to change)
 * governs its structure. Cross-project references — a building pointing at
 * another project's phase, a unit at another project's building — are rejected
 * rather than silently accepted.
 */

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();

const optionalNumber = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable()).optional();

const optionalWholeNumber = (min: number) =>
  z
    .preprocess(
      (value) => (value === "" ? null : value),
      z.coerce.number().int().min(min).nullable(),
    )
    .optional();

const optionalDate = () =>
  z.preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable()).optional();

const projectIdSchema = z.object({ projectId: z.string().min(1) });

const phaseFields = {
  name: z.string().trim().min(2).max(160),
  code: optionalText(40),
  description: optionalText(2000),
  sequence: z.coerce.number().int().min(1).max(1000).optional(),
  status: z.enum(PHASE_STATUSES),
  startDate: optionalDate(),
  targetCompletionDate: optionalDate(),
  actualCompletionDate: optionalDate(),
};

const createPhaseSchema = z.object({
  ...phaseFields,
  status: phaseFields.status.default("PLANNED"),
});

const updatePhaseSchema = z.object(phaseFields).partial();

const buildingFields = {
  name: z.string().trim().min(2).max(160),
  code: optionalText(40),
  description: optionalText(2000),
  projectPhaseId: z.string().min(1).nullable().optional(),
  floors: optionalWholeNumber(0),
  status: z.enum(BUILDING_STATUSES),
};

const createBuildingSchema = z.object({
  ...buildingFields,
  status: buildingFields.status.default("PLANNED"),
});

const updateBuildingSchema = z.object(buildingFields).partial();

const unitFields = {
  name: z.string().trim().min(1).max(120),
  unitType: z.enum(UNIT_TYPES),
  status: z.enum(UNIT_STATUSES),
  bedrooms: optionalWholeNumber(0),
  bathrooms: optionalWholeNumber(0),
  floorArea: optionalNumber(),
  priceAmount: optionalNumber(),
  currency: z.string().trim().length(3).toUpperCase(),
  notes: optionalText(2000),
  buildingId: z.string().min(1).optional(),
};

const createUnitSchema = z.object({
  ...unitFields,
  unitType: unitFields.unitType.default("APARTMENT"),
  status: unitFields.status.default("AVAILABLE"),
  currency: unitFields.currency.optional(),
  buildingId: z.string().min(1),
});

const updateUnitSchema = z.object(unitFields).partial();

const assetFields = {
  name: z.string().trim().min(2).max(160),
  category: z.enum(ASSET_CATEGORIES),
  status: z.enum(ASSET_STATUSES),
  serialNumber: optionalText(120),
  quantity: z.coerce.number().int().optional(),
  valueAmount: optionalNumber(),
  currency: z.string().trim().length(3).toUpperCase(),
  acquiredOn: optionalDate(),
  notes: optionalText(2000),
  buildingId: z.string().min(1).nullable().optional(),
  unitId: z.string().min(1).nullable().optional(),
};

const createAssetSchema = z.object({
  ...assetFields,
  category: assetFields.category.default("EQUIPMENT"),
  status: assetFields.status.default("PLANNED"),
  currency: assetFields.currency.optional(),
});

const updateAssetSchema = z.object(assetFields).partial();

const phaseIdSchema = z.object({ phaseId: z.string().min(1) });
const buildingIdSchema = z.object({ buildingId: z.string().min(1) });
const unitIdSchema = z.object({ unitId: z.string().min(1) });
const assetIdSchema = z.object({ assetId: z.string().min(1) });

export const registerStructureRoutes: FastifyPluginAsync<StructureRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  /** Confirm the project belongs to the caller's organisation before any write. */
  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  /** A phase referenced by a building must live in the same project. */
  async function assertPhaseInProject(projectId: string, phaseId: string): Promise<void> {
    const phase = await prisma.projectPhase.findFirst({
      where: { id: phaseId, projectId, deletedAt: null },
      select: { id: true },
    });

    if (!phase) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected phase does not belong to this project.",
      );
    }
  }

  /** A building referenced by a unit or asset must live in the same project. */
  async function assertBuildingInProject(
    organisationId: string,
    projectId: string,
    buildingId: string,
  ): Promise<void> {
    const building = await findOwnedBuildingProject(prisma, organisationId, buildingId);

    if (!building || building.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected building does not belong to this project.",
      );
    }
  }

  async function assertUnitInProject(
    organisationId: string,
    projectId: string,
    unitId: string,
  ): Promise<void> {
    const unit = await findOwnedUnitProject(prisma, organisationId, unitId);

    if (!unit || unit.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected unit does not belong to this project.",
      );
    }
  }

  async function organisationCurrency(organisationId: string): Promise<string> {
    const organisation = await findOrganisationById(prisma, organisationId);
    return organisation?.currency ?? "NGN";
  }

  app.get("/projects/:projectId/structure", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const structure = await projectStructure(prisma, context.organisationId, projectId);

    return reply.send({
      structure,
      counts: {
        phases: structure.phases.length,
        buildings: structure.buildings.length,
        units: structure.units.length,
        assets: structure.assets.length,
      },
    });
  });

  /* ---------------------------------------------------------------- */
  /* Phases                                                            */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/phases", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createPhaseSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertProjectSchedule(input);

    const phase = await createPhase(prisma, projectId, {
      ...input,
      sequence: input.sequence ?? 1,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.phaseCreated,
      entityType: AUDIT_ENTITY_TYPES.projectPhase,
      entityId: phase.id,
      metadata: { projectId, name: phase.name },
    });

    return reply.status(201).send({ phase });
  });

  app.patch("/phases/:phaseId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { phaseId } = phaseIdSchema.parse(request.params);
    const input = updatePhaseSchema.parse(request.body);

    const existing = await findOwnedPhase(prisma, context.organisationId, phaseId);
    if (!existing) {
      throw notFound("Phase");
    }

    assertProjectSchedule({
      startDate: pickDate(input.startDate, existing.startDate),
      targetCompletionDate: pickDate(input.targetCompletionDate, existing.targetCompletionDate),
      actualCompletionDate: pickDate(input.actualCompletionDate, existing.actualCompletionDate),
    });

    const phase = await updatePhase(prisma, context.organisationId, phaseId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.phaseUpdated,
      entityType: AUDIT_ENTITY_TYPES.projectPhase,
      entityId: phaseId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ phase });
  });

  app.delete("/phases/:phaseId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { phaseId } = phaseIdSchema.parse(request.params);

    const removed = await softDeletePhase(prisma, context.organisationId, phaseId, new Date());
    if (!removed) {
      throw notFound("Phase");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.phaseDeleted,
      entityType: AUDIT_ENTITY_TYPES.projectPhase,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  /* ---------------------------------------------------------------- */
  /* Buildings                                                         */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/buildings", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createBuildingSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    if (input.projectPhaseId) {
      await assertPhaseInProject(projectId, input.projectPhaseId);
    }

    const building = await createBuilding(prisma, projectId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.buildingCreated,
      entityType: AUDIT_ENTITY_TYPES.building,
      entityId: building.id,
      metadata: { projectId, name: building.name },
    });

    return reply.status(201).send({ building });
  });

  app.patch("/buildings/:buildingId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { buildingId } = buildingIdSchema.parse(request.params);
    const input = updateBuildingSchema.parse(request.body);

    const existing = await findOwnedBuildingProject(prisma, context.organisationId, buildingId);
    if (!existing) {
      throw notFound("Building");
    }

    if (input.projectPhaseId) {
      await assertPhaseInProject(existing.projectId, input.projectPhaseId);
    }

    const building = await updateBuilding(prisma, context.organisationId, buildingId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.buildingUpdated,
      entityType: AUDIT_ENTITY_TYPES.building,
      entityId: buildingId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ building });
  });

  app.delete("/buildings/:buildingId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { buildingId } = buildingIdSchema.parse(request.params);

    const removed = await softDeleteBuilding(
      prisma,
      context.organisationId,
      buildingId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Building");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.buildingDeleted,
      entityType: AUDIT_ENTITY_TYPES.building,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  /* ---------------------------------------------------------------- */
  /* Units                                                             */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/units", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createUnitSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertBuildingInProject(context.organisationId, projectId, input.buildingId);
    assertUnitDetails(input);

    const { buildingId, ...rest } = input;
    const unit = await createUnit(prisma, buildingId, {
      ...rest,
      currency: rest.currency ?? (await organisationCurrency(context.organisationId)),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.unitCreated,
      entityType: AUDIT_ENTITY_TYPES.unit,
      entityId: unit.id,
      metadata: { projectId, buildingId, name: unit.name },
    });

    return reply.status(201).send({ unit });
  });

  app.patch("/units/:unitId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { unitId } = unitIdSchema.parse(request.params);
    const input = updateUnitSchema.parse(request.body);

    const existing = await findOwnedUnit(prisma, context.organisationId, unitId);
    if (!existing) {
      throw notFound("Unit");
    }

    if (input.buildingId) {
      await assertBuildingInProject(
        context.organisationId,
        existing.building.projectId,
        input.buildingId,
      );
    }

    assertUnitDetails({
      bedrooms: pickNumber(input.bedrooms, existing.bedrooms),
      bathrooms: pickNumber(input.bathrooms, existing.bathrooms),
      floorArea: pickNumber(input.floorArea, existing.floorArea),
      priceAmount: pickNumber(input.priceAmount, existing.priceAmount),
    });

    const { buildingId, ...rest } = input;
    const unit = await updateUnit(prisma, context.organisationId, unitId, {
      ...rest,
      ...(buildingId ? { buildingId } : {}),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.unitUpdated,
      entityType: AUDIT_ENTITY_TYPES.unit,
      entityId: unitId,
      metadata: { projectId: existing.building.projectId, changed: Object.keys(input) },
    });

    return reply.send({ unit });
  });

  app.delete("/units/:unitId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { unitId } = unitIdSchema.parse(request.params);

    const removed = await softDeleteUnit(prisma, context.organisationId, unitId, new Date());
    if (!removed) {
      throw notFound("Unit");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.unitDeleted,
      entityType: AUDIT_ENTITY_TYPES.unit,
      entityId: removed.id,
      metadata: { buildingId: removed.buildingId, name: removed.name },
    });

    return reply.status(204).send();
  });

  /* ---------------------------------------------------------------- */
  /* Assets                                                            */
  /* ---------------------------------------------------------------- */

  app.post("/projects/:projectId/assets", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createAssetSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);

    if (input.buildingId) {
      await assertBuildingInProject(context.organisationId, projectId, input.buildingId);
    }

    if (input.unitId) {
      await assertUnitInProject(context.organisationId, projectId, input.unitId);
    }

    assertAssetDetails(input);

    const asset = await createAsset(prisma, projectId, {
      ...input,
      currency: input.currency ?? (await organisationCurrency(context.organisationId)),
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.assetCreated,
      entityType: AUDIT_ENTITY_TYPES.asset,
      entityId: asset.id,
      metadata: { projectId, name: asset.name },
    });

    return reply.status(201).send({ asset });
  });

  app.patch("/assets/:assetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { assetId } = assetIdSchema.parse(request.params);
    const input = updateAssetSchema.parse(request.body);

    const existing = await findOwnedAsset(prisma, context.organisationId, assetId);
    if (!existing) {
      throw notFound("Asset");
    }

    if (input.buildingId) {
      await assertBuildingInProject(context.organisationId, existing.projectId, input.buildingId);
    }

    if (input.unitId) {
      await assertUnitInProject(context.organisationId, existing.projectId, input.unitId);
    }

    assertAssetDetails({
      quantity: pickNumber(input.quantity, existing.quantity),
      valueAmount: pickNumber(input.valueAmount, existing.valueAmount),
    });

    const asset = await updateAsset(prisma, context.organisationId, assetId, input);

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.assetUpdated,
      entityType: AUDIT_ENTITY_TYPES.asset,
      entityId: assetId,
      metadata: { projectId: existing.projectId, changed: Object.keys(input) },
    });

    return reply.send({ asset });
  });

  app.delete("/assets/:assetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "project:update");
    const { assetId } = assetIdSchema.parse(request.params);

    const removed = await softDeleteAsset(prisma, context.organisationId, assetId, new Date());
    if (!removed) {
      throw notFound("Asset");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.assetDeleted,
      entityType: AUDIT_ENTITY_TYPES.asset,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });
};

/** Prisma returns Decimal for numeric columns; normalise back to a number. */
function toNumber(value: unknown): number | null {
  if (value === null || value === undefined) {
    return null;
  }

  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

/** An absent field keeps the stored value; an explicit null clears it. */
function pickNumber(input: number | null | undefined, existing: unknown): number | null {
  return input === undefined ? toNumber(existing) : input;
}

/** An absent date keeps the stored value; an explicit null clears it. */
function pickDate(input: Date | null | undefined, existing: Date | null): Date | null {
  return input === undefined ? existing : input;
}
