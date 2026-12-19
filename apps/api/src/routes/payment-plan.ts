import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { prisma } from "@ems/db";
import {
  createPayment,
  createPaymentMilestone,
  findOwnedPayment,
  findOwnedPaymentMilestone,
  findOwnedPaymentMilestoneProject,
  findOwnedProjectId,
  listPaymentMilestonesForProject,
  listPaymentsForProject,
  recordAuditEvent,
  softDeletePayment,
  softDeletePaymentMilestone,
  updatePayment,
  updatePaymentMilestone,
} from "@ems/db";
import {
  AUDIT_ACTIONS,
  AUDIT_ENTITY_TYPES,
  PAYMENT_METHODS,
  assertPaymentAmount,
  summarisePaymentPlan,
} from "@ems/domain";
import type { ServerEnv } from "@ems/config";
import { ApiError, notFound } from "../errors";
import { requireOrganisation } from "../auth/guards";

export interface PaymentPlanRoutesOptions {
  env: ServerEnv;
}

/**
 * Payment-plan routes.
 *
 * A project's payment plan is what it expects to receive, milestone by
 * milestone, together with the payments that have arrived against it. Both hang
 * off the project exactly as every other project record does, so they are
 * scoped through the owning project's organisation and a record in another
 * tenant can never be reached even if its opaque id is known.
 *
 * Reads need `finance:read`; every write needs `finance:manage`. The read
 * endpoint returns the plan, the receipts, and the derived position — what is
 * scheduled, what has been received, and what remains outstanding — so the
 * interface never has to re-derive the arithmetic itself.
 */

const projectIdSchema = z.object({ projectId: z.string().min(1) });
const paymentMilestoneIdSchema = z.object({ paymentMilestoneId: z.string().min(1) });
const paymentIdSchema = z.object({ paymentId: z.string().min(1) });

/** A blank string from a form is an absent date, not an invalid one. */
const optionalDate = z
  .preprocess((value) => (value === "" ? null : value), z.coerce.date().nullable())
  .optional();

/** A blank select is "not attributed", not an empty id. */
const optionalId = z
  .preprocess((value) => (value === "" ? null : value), z.string().trim().min(1).nullable())
  .optional();

const paymentMilestoneFields = {
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).nullish(),
  sequence: z.coerce.number().int().min(0).max(100000).optional(),
  dueDate: optionalDate,
  amount: z.coerce.number(),
};

const createPaymentMilestoneSchema = z.object(paymentMilestoneFields);
const updatePaymentMilestoneSchema = z.object(paymentMilestoneFields).partial();

const paymentFields = {
  paymentMilestoneId: optionalId,
  amount: z.coerce.number(),
  receivedOn: optionalDate,
  method: z.enum(PAYMENT_METHODS),
  reference: z.string().trim().max(120).nullish(),
  notes: z.string().trim().max(1000).nullish(),
};

const createPaymentSchema = z.object(paymentFields);
const updatePaymentSchema = z.object(paymentFields).partial();

export const registerPaymentPlanRoutes: FastifyPluginAsync<PaymentPlanRoutesOptions> = async (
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

  /** A payment may only be attributed to an instalment in the same project. */
  async function assertMilestoneInProject(
    organisationId: string,
    projectId: string,
    paymentMilestoneId: string,
  ): Promise<void> {
    const milestone = await findOwnedPaymentMilestoneProject(
      prisma,
      organisationId,
      paymentMilestoneId,
    );

    if (!milestone || milestone.projectId !== projectId) {
      throw new ApiError(
        422,
        "invalid_reference",
        "The selected payment milestone does not belong to this project.",
      );
    }
  }

  app.get("/projects/:projectId/payments", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:read");
    const { projectId } = projectIdSchema.parse(request.params);

    await assertProject(context.organisationId, projectId);

    const [paymentMilestones, payments] = await Promise.all([
      listPaymentMilestonesForProject(prisma, context.organisationId, projectId),
      listPaymentsForProject(prisma, context.organisationId, projectId),
    ]);

    const summary = summarisePaymentPlan(
      paymentMilestones.map((milestone) => ({
        id: milestone.id,
        amount: Number(milestone.amount),
      })),
      payments.map((payment) => ({
        paymentMilestoneId: payment.paymentMilestoneId,
        amount: Number(payment.amount),
      })),
    );

    return reply.send({ paymentMilestones, payments, summary });
  });

  app.post("/projects/:projectId/payment-milestones", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createPaymentMilestoneSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertPaymentAmount(input.amount);

    const paymentMilestone = await createPaymentMilestone(prisma, projectId, {
      name: input.name,
      description: input.description ?? null,
      sequence: input.sequence,
      dueDate: input.dueDate ?? null,
      amount: input.amount,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentMilestoneCreated,
      entityType: AUDIT_ENTITY_TYPES.paymentMilestone,
      entityId: paymentMilestone.id,
      metadata: { projectId, name: paymentMilestone.name, amount: input.amount },
    });

    return reply.status(201).send({ paymentMilestone });
  });

  app.patch("/payment-milestones/:paymentMilestoneId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { paymentMilestoneId } = paymentMilestoneIdSchema.parse(request.params);
    const input = updatePaymentMilestoneSchema.parse(request.body);

    const existing = await findOwnedPaymentMilestone(
      prisma,
      context.organisationId,
      paymentMilestoneId,
    );
    if (!existing) {
      throw notFound("Payment milestone");
    }

    if (input.amount !== undefined) {
      assertPaymentAmount(input.amount);
    }

    const paymentMilestone = await updatePaymentMilestone(
      prisma,
      context.organisationId,
      paymentMilestoneId,
      input,
    );
    if (!paymentMilestone) {
      throw notFound("Payment milestone");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentMilestoneUpdated,
      entityType: AUDIT_ENTITY_TYPES.paymentMilestone,
      entityId: paymentMilestoneId,
      metadata: { projectId: paymentMilestone.projectId, changed: Object.keys(input) },
    });

    return reply.send({ paymentMilestone });
  });

  app.delete("/payment-milestones/:paymentMilestoneId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { paymentMilestoneId } = paymentMilestoneIdSchema.parse(request.params);

    const removed = await softDeletePaymentMilestone(
      prisma,
      context.organisationId,
      paymentMilestoneId,
      new Date(),
    );
    if (!removed) {
      throw notFound("Payment milestone");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentMilestoneDeleted,
      entityType: AUDIT_ENTITY_TYPES.paymentMilestone,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, name: removed.name },
    });

    return reply.status(204).send();
  });

  app.post("/projects/:projectId/payments", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { projectId } = projectIdSchema.parse(request.params);
    const input = createPaymentSchema.parse(request.body);

    await assertProject(context.organisationId, projectId);
    assertPaymentAmount(input.amount);

    if (input.paymentMilestoneId) {
      await assertMilestoneInProject(context.organisationId, projectId, input.paymentMilestoneId);
    }

    const payment = await createPayment(prisma, projectId, {
      paymentMilestoneId: input.paymentMilestoneId ?? null,
      amount: input.amount,
      receivedOn: input.receivedOn ?? new Date(),
      method: input.method,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      recordedByUserId: context.userId,
    });

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentRecorded,
      entityType: AUDIT_ENTITY_TYPES.payment,
      entityId: payment.id,
      metadata: { projectId, amount: input.amount, method: payment.method },
    });

    return reply.status(201).send({ payment });
  });

  app.patch("/payments/:paymentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { paymentId } = paymentIdSchema.parse(request.params);
    const input = updatePaymentSchema.parse(request.body);

    const existing = await findOwnedPayment(prisma, context.organisationId, paymentId);
    if (!existing) {
      throw notFound("Payment");
    }

    if (input.amount !== undefined) {
      assertPaymentAmount(input.amount);
    }

    if (input.paymentMilestoneId) {
      await assertMilestoneInProject(
        context.organisationId,
        existing.projectId,
        input.paymentMilestoneId,
      );
    }

    const payment = await updatePayment(prisma, context.organisationId, paymentId, {
      paymentMilestoneId: input.paymentMilestoneId,
      amount: input.amount,
      // A blank date on an edit leaves the recorded date untouched.
      receivedOn: input.receivedOn ?? undefined,
      method: input.method,
      reference: input.reference,
      notes: input.notes,
    });
    if (!payment) {
      throw notFound("Payment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentUpdated,
      entityType: AUDIT_ENTITY_TYPES.payment,
      entityId: paymentId,
      metadata: { projectId: payment.projectId, changed: Object.keys(input) },
    });

    return reply.send({ payment });
  });

  app.delete("/payments/:paymentId", async (request, reply) => {
    const context = await requireOrganisation(request, env.AUTH_SECRET, "finance:manage");
    const { paymentId } = paymentIdSchema.parse(request.params);

    const removed = await softDeletePayment(prisma, context.organisationId, paymentId, new Date());
    if (!removed) {
      throw notFound("Payment");
    }

    await recordAuditEvent(prisma, {
      organisationId: context.organisationId,
      actorUserId: context.userId,
      action: AUDIT_ACTIONS.paymentDeleted,
      entityType: AUDIT_ENTITY_TYPES.payment,
      entityId: removed.id,
      metadata: { projectId: removed.projectId, amount: Number(removed.amount) },
    });

    return reply.status(204).send();
  });
};
