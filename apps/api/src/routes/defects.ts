import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  acknowledgeDefect,
  assignDefect,
  classifyDefect,
  closeDefect,
  createDefect,
  escalateOwnedDefect,
  findOwnedDefect,
  findOwnedDocumentId,
  findOwnedProjectId,
  findOwnedStakeholder,
  findOwnedUnitProject,
  findOwnedWarranty,
  listDefectsForProject,
  recordAuditEvent,
  resolveDefect,
  respondToDefect,
  softDeleteDefect,
  updateDefect,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  DEFECT_CATEGORIES,
  DEFECT_SEVERITIES,
  DEFECT_STATUSES,
  assertDefectAcknowledgeable,
  assertDefectCloseable,
  assertDefectDetails,
  assertDefectEscalatable,
  assertDefectResolvable,
  normaliseOptionalText,
  summariseDefects,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface DefectRoutesOptions {
  env: ServerEnv;
}

/**
 * Defect routes: after-sales cases the organisation works on a client's behalf.
 *
 * A defect case is scoped through its owning project, so another tenant's case
 * can never be reached even if its opaque id is known. Reads need `defect:read`;
 * every write needs `defect:manage`. The lifecycle guards live in `@ems/domain`,
 * so a case can never be resolved unless it is being worked, never closed
 * unless the client has confirmed it, and never acknowledged twice.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const defectIdSchema = z.object({ defectId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const defectFields = {
  unitId: optionalId,
  stakeholderId: optionalId,
  warrantyId: optionalId,
  reference: z.string().trim().max(120).nullish(),
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  location: z.string().trim().max(200).nullish(),
  category: z.enum(DEFECT_CATEGORIES),
  severity: z.enum(DEFECT_SEVERITIES),
  status: z.enum(DEFECT_STATUSES),
};

const createDefectSchema = z.object({
  ...defectFields,
  category: defectFields.category.default("OTHER"),
  severity: defectFields.severity.default("MEDIUM"),
  status: defectFields.status.default("REPORTED"),
  raisedByClient: z.boolean().optional(),
});
const updateDefectSchema = z.object(defectFields).partial();

const classifyDefectSchema = z.object({
  category: z.enum(DEFECT_CATEGORIES).optional(),
  severity: z.enum(DEFECT_SEVERITIES).optional(),
});

const assignDefectSchema = z.object({
  assignedToUserId: z
    .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
    .optional(),
});

const respondDefectSchema = z.object({
  responseNote: z.string().trim().min(1).max(4000),
});

const resolveDefectSchema = z.object({
  resolutionNote: z.string().trim().min(1).max(4000),
  evidenceDocumentId: optionalId,
});

const escalateDefectSchema = z.object({
  escalationNote: z.string().trim().min(1).max(4000),
});

const listQuerySchema = z.object({ status: z.enum(DEFECT_STATUSES).optional() });

export const registerDefectRoutes: FastifyPluginAsync<DefectRoutesOptions> = async (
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

  async function assertWarrantyOnProject(
    organisationId: string,
    projectId: string,
    warrantyId: string | null | undefined,
  ): Promise<void> {
    if (warrantyId === null || warrantyId === undefined) {
      return;
    }
    const warranty = await findOwnedWarranty(prisma, organisationId, warrantyId);
    if (!warranty || warranty.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The warranty period does not belong to this project.",
      );
    }
  }

  async function assertEvidence(organisationId: string, documentId: string | null | undefined) {
    if (documentId === null || documentId === undefined) {
      return;
    }
    if (!(await findOwnedDocumentId(prisma, organisationId, documentId))) {
      throw new ApiError(422, "invalid_reference", "The evidence document was not found.");
    }
  }

  /** A case may only be assigned to someone who already belongs to the organisation. */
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

  async function requireDefect(organisationId: string, defectId: string) {
    const defect = await findOwnedDefect(prisma, organisationId, defectId);
    if (!defect) {
      throw notFound("Defect case");
    }
    return defect;
  }

  app.get("/projects/:projectId/defects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const { status } = listQuerySchema.parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const defects = await listDefectsForProject(prisma, context.organisationId, projectId, {
      ...(status ? { status } : {}),
    });

    return reply.send({
      defects,
      summary: summariseDefects(defects.map((defect) => ({ status: defect.status }))),
    });
  });

  app.post("/projects/:projectId/defects", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createDefectSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertUnitOnProject(context.organisationId, projectId, input.unitId);
    await assertStakeholderOnProject(context.organisationId, projectId, input.stakeholderId);
    await assertWarrantyOnProject(context.organisationId, projectId, input.warrantyId);
    assertDefectDetails({ title: input.title });

    const defect = await createDefect(prisma, {
      projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      warrantyId: input.warrantyId ?? null,
      reference: input.reference ?? null,
      title: input.title,
      description: input.description ?? null,
      location: input.location ?? null,
      category: input.category,
      severity: input.severity,
      status: input.status,
      raisedByClient: input.raisedByClient ?? false,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectCreated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId, title: defect.title, category: defect.category },
    });

    return reply.status(201).send({ defect });
  });

  app.patch("/defects/:defectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = updateDefectSchema.parse(request.body);

    const existing = await requireDefect(context.organisationId, defectId);

    await assertUnitOnProject(context.organisationId, existing.projectId, input.unitId);
    await assertStakeholderOnProject(
      context.organisationId,
      existing.projectId,
      input.stakeholderId,
    );
    await assertWarrantyOnProject(context.organisationId, existing.projectId, input.warrantyId);

    if (input.title !== undefined) {
      assertDefectDetails({ title: input.title });
    }

    const defect = await updateDefect(prisma, context.organisationId, defectId, {
      ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
      ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
      ...(input.warrantyId === undefined ? {} : { warrantyId: input.warrantyId }),
      ...(input.reference === undefined ? {} : { reference: input.reference }),
      ...(input.title === undefined ? {} : { title: input.title }),
      ...(input.description === undefined ? {} : { description: input.description }),
      ...(input.location === undefined ? {} : { location: input.location }),
      ...(input.category === undefined ? {} : { category: input.category }),
      ...(input.severity === undefined ? {} : { severity: input.severity }),
    });

    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectUpdated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId, changed: Object.keys(input) },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/classify", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = classifyDefectSchema.parse(request.body ?? {});

    await requireDefect(context.organisationId, defectId);

    const defect = await classifyDefect(prisma, context.organisationId, defectId, {
      ...(input.category === undefined ? {} : { category: input.category }),
      ...(input.severity === undefined ? {} : { severity: input.severity }),
    });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectUpdated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: {
        projectId: defect.projectId,
        category: defect.category,
        severity: defect.severity,
        via: "classify",
      },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/assign", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = assignDefectSchema.parse(request.body ?? {});

    await requireDefect(context.organisationId, defectId);

    if (input.assignedToUserId) {
      await assertOrganisationMember(context.organisationId, input.assignedToUserId);
    }

    const defect = await assignDefect(
      prisma,
      context.organisationId,
      defectId,
      input.assignedToUserId ?? null,
    );
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectAssigned,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId, assignedToUserId: defect.assignedToUserId },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/acknowledge", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);

    const existing = await requireDefect(context.organisationId, defectId);
    assertDefectAcknowledgeable(existing.status);

    const defect = await acknowledgeDefect(prisma, context.organisationId, defectId, {
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectAcknowledged,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/respond", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = respondDefectSchema.parse(request.body);

    const existing = await requireDefect(context.organisationId, defectId);
    assertDefectResolvable(existing.status);

    const defect = await respondToDefect(prisma, context.organisationId, defectId, {
      responseNote: input.responseNote,
      respondedByUserId: context.userId,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectResponded,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/resolve", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = resolveDefectSchema.parse(request.body);

    const existing = await requireDefect(context.organisationId, defectId);
    assertDefectResolvable(existing.status);
    await assertEvidence(context.organisationId, input.evidenceDocumentId);

    const defect = await resolveDefect(prisma, context.organisationId, defectId, {
      resolutionNote: input.resolutionNote,
      evidenceDocumentId: input.evidenceDocumentId ?? null,
      resolvedByUserId: context.userId,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectResolved,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId, evidenceDocumentId: defect.evidenceDocumentId },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/escalate", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);
    const input = escalateDefectSchema.parse(request.body);

    const existing = await requireDefect(context.organisationId, defectId);
    assertDefectEscalatable(existing.status);

    const defect = await escalateOwnedDefect(prisma, context.organisationId, defectId, {
      escalationNote: input.escalationNote,
      at: new Date(),
    });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectEscalated,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId },
    });

    return reply.send({ defect });
  });

  app.post("/defects/:defectId/close", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);

    const existing = await requireDefect(context.organisationId, defectId);
    assertDefectCloseable(existing.status);

    const defect = await closeDefect(prisma, context.organisationId, defectId, { at: new Date() });
    if (!defect) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectClosed,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: defect.id,
      metadata: { projectId: defect.projectId },
    });

    return reply.send({ defect });
  });

  app.delete("/defects/:defectId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "defect:manage");
    const { defectId } = defectIdSchema.parse(request.params);

    await requireDefect(context.organisationId, defectId);

    const removed = await softDeleteDefect(prisma, context.organisationId, defectId, new Date());
    if (!removed) {
      throw notFound("Defect case");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.defectDeleted,
      entityType: AUDIT_ENTITY_TYPES.defect,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, title: removed.title },
    });

    return reply.status(204).send();
  });
};
