import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createAccessDevice,
  findOwnedAccessDevice,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  issueAccessDevice,
  listAccessDevicesForProject,
  recordAuditEvent,
  returnAccessDevice,
  softDeleteAccessDevice,
  updateAccessDevice,
} from "@ems/db";
import {
  ACCESS_DEVICE_KINDS,
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  assertAccessDeviceDetails,
  assertAccessDeviceIssuable,
  assertAccessDeviceReturnable,
  normaliseOptionalText,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface AccessDeviceRoutesOptions {
  env: ServerEnv;
}

/**
 * Access-device routes: the keys, fobs, cards, and codes handed over with a
 * unit.
 *
 * A device is scoped through its owning project, so another tenant's device can
 * never be reached even if its opaque id is known. Reads need `client:read`;
 * every write needs `client:manage`. A device is issued once and returned once;
 * the domain rules reject a double issue or a return of something never issued.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const accessDeviceIdSchema = z.object({ accessDeviceId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const accessDeviceFields = {
  unitId: optionalId,
  stakeholderId: optionalId,
  label: z.string().trim().min(1).max(200),
  kind: z.enum(ACCESS_DEVICE_KINDS),
  reference: z.string().trim().max(200).nullish(),
  notes: optionalText(2000),
};

const createAccessDeviceSchema = z.object({
  ...accessDeviceFields,
  kind: accessDeviceFields.kind.default("KEY"),
});
const updateAccessDeviceSchema = z.object(accessDeviceFields).partial();

export const registerAccessDeviceRoutes: FastifyPluginAsync<AccessDeviceRoutesOptions> = async (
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

  async function requireAccessDevice(organisationId: string, accessDeviceId: string) {
    const device = await findOwnedAccessDevice(prisma, organisationId, accessDeviceId);
    if (!device) {
      throw notFound("Access device");
    }
    return device;
  }

  app.get("/projects/:projectId/access-devices", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const accessDevices = await listAccessDevicesForProject(
      prisma,
      context.organisationId,
      projectId,
    );

    return reply.send({ accessDevices });
  });

  app.post("/projects/:projectId/access-devices", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createAccessDeviceSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    assertAccessDeviceDetails({ label: input.label, kind: input.kind });

    const device = await createAccessDevice(prisma, {
      projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      label: input.label,
      kind: input.kind,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.accessDeviceCreated,
      entityType: AUDIT_ENTITY_TYPES.accessDevice,
      entityId: device.id,
      metadata: { projectId, label: device.label, kind: device.kind },
    });

    return reply.status(201).send({ accessDevice: device });
  });

  app.patch("/access-devices/:accessDeviceId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { accessDeviceId } = accessDeviceIdSchema.parse(request.params);
    const input = updateAccessDeviceSchema.parse(request.body);

    const existing = await requireAccessDevice(context.organisationId, accessDeviceId);

    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );

    if (input.label !== undefined || input.kind !== undefined) {
      assertAccessDeviceDetails({
        label: input.label ?? existing.label,
        kind: input.kind ?? existing.kind,
      });
    }

    const device = await updateAccessDevice(prisma, context.organisationId, accessDeviceId, {
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.label === undefined ? {} : { label: input.label }),
      ...(input.kind === undefined ? {} : { kind: input.kind }),
      ...(input.reference === undefined ? {} : { reference: input.reference }),
      ...(input.notes === undefined ? {} : { notes: input.notes }),
    });

    if (!device) {
      throw notFound("Access device");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.accessDeviceUpdated,
      entityType: AUDIT_ENTITY_TYPES.accessDevice,
      entityId: device.id,
      metadata: { projectId: device.projectId, changed: Object.keys(input) },
    });

    return reply.send({ accessDevice: device });
  });

  app.post("/access-devices/:accessDeviceId/issue", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { accessDeviceId } = accessDeviceIdSchema.parse(request.params);

    const existing = await requireAccessDevice(context.organisationId, accessDeviceId);
    assertAccessDeviceIssuable(existing.issuedAt);

    const device = await issueAccessDevice(prisma, context.organisationId, accessDeviceId, {
      issuedByUserId: context.userId,
      at: new Date(),
    });
    if (!device) {
      throw notFound("Access device");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.accessDeviceIssued,
      entityType: AUDIT_ENTITY_TYPES.accessDevice,
      entityId: device.id,
      metadata: { projectId: device.projectId, label: device.label },
    });

    return reply.send({ accessDevice: device });
  });

  app.post("/access-devices/:accessDeviceId/return", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { accessDeviceId } = accessDeviceIdSchema.parse(request.params);

    const existing = await requireAccessDevice(context.organisationId, accessDeviceId);
    assertAccessDeviceReturnable({ issuedAt: existing.issuedAt, returnedAt: existing.returnedAt });

    const device = await returnAccessDevice(prisma, context.organisationId, accessDeviceId, {
      at: new Date(),
    });
    if (!device) {
      throw notFound("Access device");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.accessDeviceReturned,
      entityType: AUDIT_ENTITY_TYPES.accessDevice,
      entityId: device.id,
      metadata: { projectId: device.projectId, label: device.label },
    });

    return reply.send({ accessDevice: device });
  });

  app.delete("/access-devices/:accessDeviceId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "client:manage");
    const { accessDeviceId } = accessDeviceIdSchema.parse(request.params);

    await requireAccessDevice(context.organisationId, accessDeviceId);

    const removed = await softDeleteAccessDevice(
      prisma,
      context.organisationId,
      accessDeviceId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Access device");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.accessDeviceDeleted,
      entityType: AUDIT_ENTITY_TYPES.accessDevice,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, label: removed.label },
    });

    return reply.status(204).send();
  });
};
