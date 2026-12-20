import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createServiceCharge,
  findOwnedProjectId,
  findOwnedServiceCharge,
  findOwnedStakeholder,
  findOwnedUnitProject,
  issueServiceCharge,
  listServiceChargesForProject,
  markServiceChargePaid,
  recordAuditEvent,
  softDeleteServiceCharge,
  updateServiceCharge,
  voidServiceCharge,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  DomainRuleError,
  SERVICE_CHARGE_STATUSES,
  assertServiceChargeAmount,
  assertServiceChargePeriod,
  isServiceChargeOutstanding,
  normaliseOptionalText,
  summariseServiceCharges,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface ServiceChargeRoutesOptions {
  env: ServerEnv;
}

/**
 * Service-charge routes: the placeholder read model that will carry estate
 * service charges once billing exists.
 *
 * A statement records a period, an amount, a currency, and a due date; it does
 * not compute charges, apply interest, or reconcile payments. It is scoped
 * through its owning project, so another tenant's statement can never be
 * reached even if its opaque id is known. Reads need `estate:read`; every write
 * needs `estate:manage`.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const serviceChargeIdSchema = z.object({ serviceChargeId: z.string().min(1) });

const optionalText = (max: number) =>
  z.string().max(max).transform(normaliseOptionalText).nullable().optional();
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();
const optionalAmount = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.number().nullable())
  .optional();

const serviceChargeFields = {
  unitId: optionalId,
  stakeholderId: optionalId,
  periodLabel: z.string().trim().min(1).max(120),
  amount: optionalAmount,
  currency: z.string().trim().length(3).optional(),
  dueDate: optionalDate,
  notes: optionalText(2000),
};

const createServiceChargeSchema = z.object({
  ...serviceChargeFields,
  status: z.enum(SERVICE_CHARGE_STATUSES).optional(),
});
const updateServiceChargeSchema = z.object(serviceChargeFields).partial();

const listQuerySchema = z.object({ status: z.enum(SERVICE_CHARGE_STATUSES).optional() });

export const registerServiceChargeRoutes: FastifyPluginAsync<ServiceChargeRoutesOptions> = async (
  app,
  options,
) => {
  const { env } = options;

  async function assertProject(organisationId: string, projectId: string): Promise<void> {
    if (!(await findOwnedProjectId(prisma, organisationId, projectId))) {
      throw notFound("Project");
    }
  }

  async function assertTargetsOnProject(
    organisationId: string,
    projectId: string,
    input: { unitId?: string | null; stakeholderId?: string | null },
  ): Promise<void> {
    if (input.unitId !== null && input.unitId !== undefined) {
      const unit = await findOwnedUnitProject(prisma, organisationId, input.unitId);
      if (!unit || unit.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "The unit does not belong to this project.");
      }
    }
    if (input.stakeholderId !== null && input.stakeholderId !== undefined) {
      const stakeholder = await findOwnedStakeholder(prisma, organisationId, input.stakeholderId);
      if (!stakeholder || stakeholder.projectId !== projectId) {
        throw new ApiError(422, "invalid_reference", "That stakeholder is not on this project.");
      }
    }
  }

  async function requireServiceCharge(organisationId: string, serviceChargeId: string) {
    const serviceCharge = await findOwnedServiceCharge(prisma, organisationId, serviceChargeId);
    if (!serviceCharge) {
      throw notFound("Service charge");
    }
    return serviceCharge;
  }

  app.get("/projects/:projectId/service-charges", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:read");
    const { projectId } = projectIdSchema.parse(request.params);
    const { status } = listQuerySchema.parse(request.query ?? {});

    await assertProject(context.organisationId, projectId);

    const serviceCharges = await listServiceChargesForProject(
      prisma,
      context.organisationId,
      projectId,
      { ...(status ? { status } : {}) },
    );

    return reply.send({
      serviceCharges,
      summary: summariseServiceCharges(serviceCharges.map((charge) => ({ status: charge.status }))),
    });
  });

  app.post("/projects/:projectId/service-charges", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createServiceChargeSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    await assertTargetsOnProject(context.organisationId, projectId, input);
    assertServiceChargePeriod({ periodLabel: input.periodLabel });
    assertServiceChargeAmount({ amount: input.amount ?? null });

    const serviceCharge = await createServiceCharge(prisma, {
      organisationId: context.organisationId,
      projectId,
      unitId: input.unitId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      periodLabel: input.periodLabel,
      amount: input.amount ?? null,
      ...(input.currency ? { currency: input.currency } : {}),
      dueDate: input.dueDate ?? null,
      ...(input.status ? { status: input.status } : {}),
      notes: input.notes ?? null,
      createdByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargeCreated,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: serviceCharge.id,
      metadata: { projectId, periodLabel: serviceCharge.periodLabel, amount: input.amount ?? null },
    });

    return reply.status(201).send({ serviceCharge });
  });

  app.patch("/service-charges/:serviceChargeId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceChargeId } = serviceChargeIdSchema.parse(request.params);
    const input = updateServiceChargeSchema.parse(request.body);

    const existing = await requireServiceCharge(context.organisationId, serviceChargeId);

    await assertTargetsOnProject(context.organisationId, existing.projectId, input);
    if (input.periodLabel !== undefined) {
      assertServiceChargePeriod({ periodLabel: input.periodLabel });
    }
    if (input.amount !== undefined) {
      assertServiceChargeAmount({ amount: input.amount });
    }

    const serviceCharge = await updateServiceCharge(
      prisma,
      context.organisationId,
      serviceChargeId,
      {
        ...(input.unitId === undefined ? {} : { unitId: input.unitId }),
        ...(input.stakeholderId === undefined ? {} : { stakeholderId: input.stakeholderId }),
        ...(input.periodLabel === undefined ? {} : { periodLabel: input.periodLabel }),
        ...(input.amount === undefined ? {} : { amount: input.amount }),
        ...(input.currency === undefined ? {} : { currency: input.currency }),
        ...(input.dueDate === undefined ? {} : { dueDate: input.dueDate }),
        ...(input.notes === undefined ? {} : { notes: input.notes }),
      },
    );
    if (!serviceCharge) {
      throw notFound("Service charge");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargeUpdated,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: serviceCharge.id,
      metadata: { projectId: serviceCharge.projectId, changed: Object.keys(input) },
    });

    return reply.send({ serviceCharge });
  });

  app.post("/service-charges/:serviceChargeId/issue", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceChargeId } = serviceChargeIdSchema.parse(request.params);

    const existing = await requireServiceCharge(context.organisationId, serviceChargeId);
    if (existing.status !== "DRAFT") {
      throw new DomainRuleError("Only a drafted service charge can be issued.");
    }

    const serviceCharge = await issueServiceCharge(
      prisma,
      context.organisationId,
      serviceChargeId,
      { at: new Date() },
    );
    if (!serviceCharge) {
      throw notFound("Service charge");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargeIssued,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: serviceCharge.id,
      metadata: { projectId: serviceCharge.projectId, periodLabel: serviceCharge.periodLabel },
    });

    return reply.send({ serviceCharge });
  });

  app.post("/service-charges/:serviceChargeId/pay", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceChargeId } = serviceChargeIdSchema.parse(request.params);

    const existing = await requireServiceCharge(context.organisationId, serviceChargeId);
    if (!isServiceChargeOutstanding(existing.status)) {
      throw new DomainRuleError("Only an issued service charge can be marked paid.");
    }

    const serviceCharge = await markServiceChargePaid(
      prisma,
      context.organisationId,
      serviceChargeId,
      {
        at: new Date(),
      },
    );
    if (!serviceCharge) {
      throw notFound("Service charge");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargePaid,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: serviceCharge.id,
      metadata: { projectId: serviceCharge.projectId, periodLabel: serviceCharge.periodLabel },
    });

    return reply.send({ serviceCharge });
  });

  app.post("/service-charges/:serviceChargeId/void", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceChargeId } = serviceChargeIdSchema.parse(request.params);

    const existing = await requireServiceCharge(context.organisationId, serviceChargeId);
    if (existing.status === "PAID" || existing.status === "VOID") {
      throw new DomainRuleError("A paid or already-voided service charge cannot be voided.");
    }

    const serviceCharge = await voidServiceCharge(prisma, context.organisationId, serviceChargeId);
    if (!serviceCharge) {
      throw notFound("Service charge");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargeVoided,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: serviceCharge.id,
      metadata: { projectId: serviceCharge.projectId, periodLabel: serviceCharge.periodLabel },
    });

    return reply.send({ serviceCharge });
  });

  app.delete("/service-charges/:serviceChargeId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "estate:manage");
    const { serviceChargeId } = serviceChargeIdSchema.parse(request.params);

    await requireServiceCharge(context.organisationId, serviceChargeId);

    const removed = await softDeleteServiceCharge(
      prisma,
      context.organisationId,
      serviceChargeId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Service charge");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.serviceChargeDeleted,
      entityType: AUDIT_ENTITY_TYPES.serviceCharge,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, periodLabel: removed.periodLabel },
    });

    return reply.status(204).send();
  });
};
