import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createWarranty,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  findOwnedWarranty,
  listWarrantiesForProject,
  recordAuditEvent,
  softDeleteWarranty,
  updateWarranty,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  WARRANTY_KINDS,
  assertWarrantyPeriod,
  normaliseOptionalText,
  warrantyStatus,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface WarrantyRoutesOptions {
  env: ServerEnv;
}

/**
 * Warranty-period routes: the defects-liability or warranty cover recorded
 * against a unit (or a whole project), the reference a defect case is reported
 * against.
 *
 * A period is scoped through its owning project, so another tenant's period can
 * never be reached even if its opaque id is known. Reads need `client:read`;
 * every write needs `client:manage`. A period's status (scheduled, active,
 * expired) is derived from its dates in `@ems/domain`, never stored.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const warrantyIdSchema = z.object({ warrantyId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();
const optionalDate = z
  .preprocess(
    (value) => (value === "" || value === null ? null : value),
    z.coerce.date().nullable(),
  )
  .optional();

const warrantyFields = {
  unitId: optionalId,
  stakeholderId: optionalId,
  label: z.string().trim().min(1).max(200),
  kind: z.enum(WARRANTY_KINDS),
  startDate: optionalDate,
  endDate: optionalDate,
  notes: optionalText(2000),
};

const createWarrantySchema = z.object({
  ...warrantyFields,
  kind: warrantyFields.kind.default("COMPREHENSIVE"),
});
const updateWarrantySchema = z.object(warrantyFields).partial();

export const registerWarrantyRoutes: FastifyPluginAsync<WarrantyRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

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

  async function requireWarranty(organisationId: string, warrantyId: string) {
    const warranty = await findOwnedWarranty(prisma, organisationId, warrantyId);
    if (!warranty) {
      throw notFound("Warranty period");
    }
    return warranty;
  }

  app.get("/projects/:projectId/warranties", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const warranties = await listWarrantiesForProject(prisma, context.organisationId, projectId);
    const now = new Date();

    return reply.send({
      warranties: warranties.map((warranty) => ({
        ...warranty,
        status: warrantyStatus(warranty, now),
      })),
    });
  });

  app.post("/projects/:projectId/warranties", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createWarrantySchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertWarrantyPeriod({
      label: input.label,
      period: { startDate: input.startDate ?? null, endDate: input.endDate ?? null },
    });

    const warranty = await createWarranty(prisma, {
      projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      kind: input.kind,
      startDate: input.startDate ?? null,
      endDate: input.endDate ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.warrantyCreated,
      entityType: AUDIT_ENTITY_TYPES.warranty,
      entityId: warranty.id,
      metadata: { projectId, label: warranty.label, kind: warranty.kind },
    });

    return reply.status(201).send({
      warranty: { ...warranty, status: warrantyStatus(warranty, new Date()) },
    });
  });

  app.patch("/warranties/:warrantyId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { warrantyId } = warrantyIdSchema.parse(request.params);
    const input = updateWarrantySchema.parse(request.body);

    const existing = await requireWarranty(context.organisationId, warrantyId);

    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );

    if (input.label !== undefined || input.startDate !== undefined || input.endDate !== undefined) {
      assertWarrantyPeriod({
        label: input.label ?? existing.label,
        period: {
          startDate: input.startDate ?? existing.startDate,
          endDate: input.endDate ?? existing.endDate,
        },
      });
    }

    const warranty = await updateWarranty(prisma, context.organisationId, warrantyId, {
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(input.kind === undefined ? {} : { kind: input.kind }),
      ...(input.startDate === undefined ? {} : { startDate: input.startDate }),
      ...(input.endDate === undefined ? {} : { endDate: input.endDate }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });

    if (!warranty) {
      throw notFound("Warranty period");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.warrantyUpdated,
      entityType: AUDIT_ENTITY_TYPES.warranty,
      entityId: warranty.id,
      metadata: { projectId: warranty.projectId, changed: Object.keys(input) },
    });

    return reply.send({ warranty: { ...warranty, status: warrantyStatus(warranty, new Date()) } });
  });

  app.delete("/warranties/:warrantyId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { warrantyId } = warrantyIdSchema.parse(request.params);

    await requireWarranty(context.organisationId, warrantyId);

    const removed = await softDeleteWarranty(
      prisma,
      context.organisationId,
      warrantyId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Warranty period");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.warrantyDeleted,
      entityType: AUDIT_ENTITY_TYPES.warranty,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, label: removed.label },
    });

    return reply.status(204).send();
  });
};
