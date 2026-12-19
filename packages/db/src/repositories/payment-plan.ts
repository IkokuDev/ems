import type { Prisma, PrismaClient, PaymentMethod } from "@prisma/client";

/**
 * Payment-plan repository.
 *
 * A payment milestone and a payment both hang off a project, the record that
 * carries `organisationId`. Every read and write is therefore filtered through
 * the owning project's organisation, so a plan item belonging to another tenant
 * can never be reached even if its opaque id is known.
 *
 * The plan records what a project expects to receive; receipts record what has
 * arrived. Nothing is frozen — a plan is a living forecast — so a milestone and
 * a payment are edited and removed freely, and whether an instalment is settled
 * is always derived from the payments recorded against it.
 */

const paymentMilestoneSelect = {
  id: true,
  projectId: true,
  name: true,
  description: true,
  sequence: true,
  dueDate: true,
  amount: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.PaymentMilestoneSelect;

const paymentSelect = {
  id: true,
  projectId: true,
  paymentMilestoneId: true,
  amount: true,
  receivedOn: true,
  method: true,
  reference: true,
  notes: true,
  recordedByUserId: true,
  createdAt: true,
  updatedAt: true,
  paymentMilestone: { select: { id: true, name: true } },
  recordedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.PaymentSelect;

export type PaymentMilestoneRecord = Prisma.PaymentMilestoneGetPayload<{
  select: typeof paymentMilestoneSelect;
}>;
export type PaymentRecord = Prisma.PaymentGetPayload<{ select: typeof paymentSelect }>;

/* ------------------------------------------------------------------ */
/* Ownership checks and reads                                          */
/* ------------------------------------------------------------------ */

/** The live instalments for a project, in plan order. */
export function listPaymentMilestonesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.paymentMilestone.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ sequence: "asc" }, { createdAt: "asc" }],
    select: paymentMilestoneSelect,
  });
}

/** The live receipts for a project, most recently received first. */
export function listPaymentsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
) {
  return db.payment.findMany({
    where: { projectId, deletedAt: null, project: { organisationId, deletedAt: null } },
    orderBy: [{ receivedOn: "desc" }, { createdAt: "desc" }],
    select: paymentSelect,
  });
}

export function findOwnedPaymentMilestone(
  db: PrismaClient,
  organisationId: string,
  paymentMilestoneId: string,
) {
  return db.paymentMilestone.findFirst({
    where: {
      id: paymentMilestoneId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
    },
    select: paymentMilestoneSelect,
  });
}

/** The project id of a plan item, for validating a reference to it. */
export function findOwnedPaymentMilestoneProject(
  db: PrismaClient,
  organisationId: string,
  paymentMilestoneId: string,
) {
  return db.paymentMilestone.findFirst({
    where: {
      id: paymentMilestoneId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
    },
    select: { id: true, projectId: true },
  });
}

export function findOwnedPayment(db: PrismaClient, organisationId: string, paymentId: string) {
  return db.payment.findFirst({
    where: { id: paymentId, deletedAt: null, project: { organisationId, deletedAt: null } },
    select: paymentSelect,
  });
}

/* ------------------------------------------------------------------ */
/* Payment-milestone writes                                            */
/* ------------------------------------------------------------------ */

export interface PaymentMilestoneCreateInput {
  name: string;
  description?: string | null;
  sequence?: number;
  dueDate?: Date | null;
  amount: number;
}

export function createPaymentMilestone(
  db: PrismaClient,
  projectId: string,
  input: PaymentMilestoneCreateInput,
) {
  return db.paymentMilestone.create({
    data: {
      projectId,
      name: input.name,
      description: input.description ?? null,
      sequence: input.sequence ?? 1,
      dueDate: input.dueDate ?? null,
      amount: input.amount,
    },
    select: paymentMilestoneSelect,
  });
}

export type PaymentMilestoneUpdateInput = Partial<PaymentMilestoneCreateInput>;

export async function updatePaymentMilestone(
  db: PrismaClient,
  organisationId: string,
  paymentMilestoneId: string,
  data: PaymentMilestoneUpdateInput,
) {
  const owned = await findOwnedPaymentMilestone(db, organisationId, paymentMilestoneId);
  if (!owned) {
    return null;
  }

  return db.paymentMilestone.update({
    where: { id: paymentMilestoneId },
    data,
    select: paymentMilestoneSelect,
  });
}

export async function softDeletePaymentMilestone(
  db: PrismaClient,
  organisationId: string,
  paymentMilestoneId: string,
  at: Date,
) {
  const owned = await findOwnedPaymentMilestone(db, organisationId, paymentMilestoneId);
  if (!owned) {
    return null;
  }

  // Removing an instalment leaves the money that arrived against it: the
  // receipts are detached so they become unattributed, rather than cascading
  // away. A soft delete does not fire the schema's `SetNull`, so it is done here.
  return db.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { paymentMilestoneId, deletedAt: null },
      data: { paymentMilestoneId: null },
    });

    return tx.paymentMilestone.update({
      where: { id: paymentMilestoneId },
      data: { deletedAt: at },
      select: { id: true, projectId: true, name: true },
    });
  });
}

/* ------------------------------------------------------------------ */
/* Payment writes                                                      */
/* ------------------------------------------------------------------ */

export interface PaymentCreateInput {
  paymentMilestoneId?: string | null;
  amount: number;
  receivedOn: Date;
  method: PaymentMethod;
  reference?: string | null;
  notes?: string | null;
  recordedByUserId?: string | null;
}

export function createPayment(db: PrismaClient, projectId: string, input: PaymentCreateInput) {
  return db.payment.create({
    data: {
      projectId,
      paymentMilestoneId: input.paymentMilestoneId ?? null,
      amount: input.amount,
      receivedOn: input.receivedOn,
      method: input.method,
      reference: input.reference ?? null,
      notes: input.notes ?? null,
      recordedByUserId: input.recordedByUserId ?? null,
    },
    select: paymentSelect,
  });
}

export type PaymentUpdateInput = Partial<Omit<PaymentCreateInput, "recordedByUserId">>;

export async function updatePayment(
  db: PrismaClient,
  organisationId: string,
  paymentId: string,
  data: PaymentUpdateInput,
) {
  const owned = await findOwnedPayment(db, organisationId, paymentId);
  if (!owned) {
    return null;
  }

  return db.payment.update({ where: { id: paymentId }, data, select: paymentSelect });
}

export async function softDeletePayment(
  db: PrismaClient,
  organisationId: string,
  paymentId: string,
  at: Date,
) {
  const owned = await findOwnedPayment(db, organisationId, paymentId);
  if (!owned) {
    return null;
  }

  return db.payment.update({
    where: { id: paymentId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, amount: true },
  });
}
