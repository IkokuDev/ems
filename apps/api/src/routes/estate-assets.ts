import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createEstateAsset,
  findOwnedBuildingProject,
  findOwnedEstateAsset,
  findOwnedProjectId,
  findOwnedUnitProject,
  listEstateAssetsForProject,
  recordAuditEvent,
  softDeleteEstateAsset,
  updateEstateAsset,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  ESTATE_ASSET_CATEGORIES,
  ESTATE_ASSET_STATUSES,
  assertEstateAssetDetails,
  normaliseOptionalText,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface EstateAssetRoutesOptions {
  env: ServerEnv;
}

/**
 * Estate-asset routes: the register of shared, communal estate assets.
 *
 * A shared asset is told apart from a private unit by having no `unitId`; the
 * domain rule `isSharedEstateAsset` is what the rest of the platform uses to
 * make that distinction. An asset is scoped through its owning project, so
 * another tenant's asset can never be reached even if its opaque id is known.
 * Reads need `estate:read`; every write needs `estate:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const estateAssetIdSchema = z.object({ estateAssetId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const estateAssetFields = {
  buildingId: optionalId,
  unitId: optionalId,
  name: z.string().trim().min(1).max(200),
  category: z.enum(ESTATE_ASSET_CATEGORIES),
  status: z.enum(ESTATE_ASSET_STATUSES),
  location: z.string().trim().max(200).nullish(),
  quantity: z.number().int().min(1).max(100000).optional(),
  notes: optionalText(4000),
};

const createEstateAssetSchema = z.object({
  ...estateAssetFields,
  category: estateAssetFields.category.default("OTHER"),
  status: estateAssetFields.status.default("PLANNED"),
});
const updateEstateAssetSchema = z.object(estateAssetFields).partial();

const listQuerySchema = z.object({ status: z.enum(ESTATE_ASSET_STATUSES).optional() });

export const registerEstateAssetRoutes: FastifyPluginAsync<EstateAssetRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertBuildingOnProject(
    organisationId: string,
    projectId: string,
    buildingId: string | null | undefined,
  ): Promise<void> {
    if (buildingId === null || buildingId === undefined) {
      return;
    }
    const owned = await findOwnedBuildingProject(prisma, organisationId, buildingId);
    if (!owned || owned.projectId !== projectId) {
      throw new ApiError(422, "invalid_reference", "The building does not belong to this project.");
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

  async function requireEstateAsset(organisationId: string, estateAssetId: string) {
    const estateAsset = await findOwnedEstateAsset(prisma, organisationId, estateAssetId);
    if (!estateAsset) {
      throw notFound("Estate asset");
    }
    return estateAsset;
  }

  app.get("/projects/:projectId/estate-assets", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const { status } = listQuerySchema.parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const estateAssets = await listEstateAssetsForProject(
      prisma,
      context.organisationId,
      projectId,
      {
        ...(status ? { status } : {}),
      },
    );

    return reply.send({ estateAssets });
  });

  app.post("/projects/:projectId/estate-assets", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createEstateAssetSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertBuildingOnProject(context.organisationId, projectId, input.buildingId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    assertEstateAssetDetails({ name: input.name });

    const estateAsset = await createEstateAsset(prisma, {
      projectId,
      buildingId: input.buildingId ?? null,
      unitId: input.unitId ?? null,
      name: input.name,
      category: input.category,
      status: input.status,
      location: input.location ?? null,
      ...(input.quantity === undefined ? {} : { quantity: input.quantity }),
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.estateAssetCreated,
      entityType: AUDIT_ENTITY_TYPES.estateAsset,
      entityId: estateAsset.id,
      metadata: { projectId, name: estateAsset.name, category: estateAsset.category },
    });

    return reply.status(201).send({ estateAsset });
  });

  app.patch("/estate-assets/:estateAssetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { estateAssetId } = estateAssetIdSchema.parse(request.params);
    const input = updateEstateAssetSchema.parse(request.body);

    const existing = await requireEstateAsset(context.organisationId, estateAssetId);

    await assertBuildingOnProject(context.organisationId, existing.projectId, input.buildingId);
    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    if (input.name !== undefined) {
      assertEstateAssetDetails({ name: input.name });
    }

    const estateAsset = await updateEstateAsset(prisma, context.organisationId, estateAssetId, {
      ...(input.buildingId === undefined ? {} : { buildingId: input.buildingId }),
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.name === undefined ? {} : { name: input.name }),
      ...(input.category === undefined ? {} : { category: input.category }),
      ...(input.status === undefined ? {} : { status: input.status }),
      ...(input.location === undefined ? {} : { location: input.location }),
      ...(input.quantity === undefined ? {} : { quantity: input.quantity }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });

    if (!estateAsset) {
      throw notFound("Estate asset");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.estateAssetUpdated,
      entityType: AUDIT_ENTITY_TYPES.estateAsset,
      entityId: estateAsset.id,
      metadata: { projectId: estateAsset.projectId, changed: Object.keys(input) },
    });

    return reply.send({ estateAsset });
  });

  app.delete("/estate-assets/:estateAssetId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { estateAssetId } = estateAssetIdSchema.parse(request.params);

    await requireEstateAsset(context.organisationId, estateAssetId);

    const removed = await softDeleteEstateAsset(
      prisma,
      context.organisationId,
      estateAssetId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Estate asset");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.estateAssetDeleted,
      entityType: AUDIT_ENTITY_TYPES.estateAsset,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });
};
