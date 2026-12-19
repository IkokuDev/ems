import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: the payment plan and the payments received against
 * it.
 *
 * Proves the receivables rules the platform promises: a project's plan is a set
 * of scheduled instalments, payments are recorded against the project and may
 * be attributed to an instalment or left unattributed, an instalment's settled
 * state is derived from the money received rather than stored, a receipt
 * attributed to another project is refused, and no plan or receipt in another
 * organisation can ever be reached. The write surface is refused to anyone
 * without `finance:manage` and to anyone unauthenticated.
 */

const RUN = Date.now().toString(36);
const PASSWORD = "correct-horse-battery-staple";

const email = (label: string): string => `${label}-${RUN}@ems-test.example`;

interface Registered {
  token: string;
  userId: string;
  organisationId: string;
}

interface CallOptions {
  token?: string;
  organisationId?: string;
  payload?: object;
}

interface PaymentMilestone {
  id: string;
  projectId: string;
  name: string;
  description: string | null;
  sequence: number;
  dueDate: string | null;
  amount: string;
}

interface Payment {
  id: string;
  projectId: string;
  paymentMilestoneId: string | null;
  amount: string;
  receivedOn: string;
  method: string;
  reference: string | null;
  notes: string | null;
  recordedByUserId: string | null;
  paymentMilestone: { id: string; name: string } | null;
}

interface MilestonePosition {
  paymentMilestoneId: string;
  scheduled: number;
  received: number;
  outstanding: number;
  state: string;
}

interface PaymentPlanSummary {
  scheduledTotal: number;
  received: number;
  outstanding: number;
  milestoneCount: number;
  paymentCount: number;
  milestones: MilestonePosition[];
}

interface PaymentPlanResponse {
  paymentMilestones: PaymentMilestone[];
  payments: Payment[];
  summary: PaymentPlanSummary;
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let projectId: string;
let otherProjectId: string;

async function call(method: HTTPMethods, url: string, options: CallOptions = {}) {
  const headers: Record<string, string> = {};
  if (options.token) {
    headers.authorization = `Bearer ${options.token}`;
  }
  if (options.organisationId) {
    headers["x-organisation-id"] = options.organisationId;
  }

  return app.inject({ method, url, headers, payload: options.payload });
}

async function registerOrganisation(label: string, organisationName: string): Promise<Registered> {
  const response = await call("POST", "/auth/register", {
    payload: { name: `${label} Owner`, email: email(label), password: PASSWORD, organisationName },
  });

  expect(response.statusCode).toBe(201);
  const body = response.json();

  return {
    token: body.token,
    userId: body.user.id,
    organisationId: body.organisations[0].organisationId,
  };
}

function asAlpha(method: HTTPMethods, url: string, options: { payload?: object } = {}) {
  return call(method, url, {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: options.payload,
  });
}

async function readPlan(owner: Registered, forProject: string): Promise<PaymentPlanResponse> {
  const response = await call("GET", `/projects/${forProject}/payments`, {
    token: owner.token,
    organisationId: owner.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as PaymentPlanResponse;
}

async function scheduleInstalment(
  name: string,
  amount: number,
  sequence: number,
): Promise<PaymentMilestone> {
  const response = await asAlpha("POST", `/projects/${projectId}/payment-milestones`, {
    payload: { name, amount, sequence },
  });

  expect(response.statusCode).toBe(201);
  return response.json().paymentMilestone as PaymentMilestone;
}

async function recordPayment(amount: number, paymentMilestoneId?: string): Promise<Payment> {
  const response = await asAlpha("POST", `/projects/${projectId}/payments`, {
    payload: { amount, method: "BANK_TRANSFER", paymentMilestoneId },
  });

  expect(response.statusCode).toBe(201);
  return response.json().payment as Payment;
}

function positionOf(summary: PaymentPlanSummary, paymentMilestoneId: string): MilestonePosition {
  const position = summary.milestones.find(
    (item) => item.paymentMilestoneId === paymentMilestoneId,
  );
  expect(position).toBeDefined();
  return position!;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphap", `Alpha Payments ${RUN}`);
  bravo = await registerOrganisation("bravop", `Bravo Payments ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const otherProject = await asAlpha("POST", "/projects", {
    payload: { name: "Hillside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(otherProject.statusCode).toBe(201);
  otherProjectId = otherProject.json().project.id;

  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerp"), role: "VIEWER" },
  });
  expect(invitation.statusCode).toBe(201);

  const accepted = await call("POST", "/invitations/accept", {
    payload: { token: invitation.json().acceptToken, name: "Val Viewer", password: PASSWORD },
  });
  expect(accepted.statusCode).toBe(200);

  const body = accepted.json();
  viewer = {
    token: body.token,
    userId: body.user.id,
    organisationId: alpha.organisationId,
  };
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("a project with no payment plan yet", () => {
  it("has no instalments, no receipts, and an empty position", async () => {
    const { paymentMilestones, payments, summary } = await readPlan(alpha, projectId);

    expect(paymentMilestones).toHaveLength(0);
    expect(payments).toHaveLength(0);
    expect(summary).toEqual({
      scheduledTotal: 0,
      received: 0,
      outstanding: 0,
      milestoneCount: 0,
      paymentCount: 0,
      milestones: [],
    });
  });
});

describe("scheduling instalments", () => {
  it("adds the instalments that make up the plan", async () => {
    const deposit = await scheduleInstalment("Reservation deposit", 200000, 1);
    const substructure = await scheduleInstalment("Substructure", 800000, 2);

    expect(deposit.sequence).toBe(1);
    expect(deposit.amount).toBe("200000");
    expect(substructure.amount).toBe("800000");

    const { summary } = await readPlan(alpha, projectId);
    expect(summary.scheduledTotal).toBe(1000000);
    expect(summary.milestoneCount).toBe(2);
    expect(summary.milestones.every((item) => item.state === "OUTSTANDING")).toBe(true);
  });

  it("rejects an instalment of nothing", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/payment-milestones`, {
      payload: { name: "Placeholder", amount: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });
});

describe("receiving payments", () => {
  it("settles an instalment once the receipt covers it", async () => {
    const { paymentMilestones } = await readPlan(alpha, projectId);
    const deposit = paymentMilestones.find((item) => item.name === "Reservation deposit")!;

    const payment = await recordPayment(200000, deposit.id);
    expect(payment.paymentMilestoneId).toBe(deposit.id);
    expect(payment.recordedByUserId).toBe(alpha.userId);
    expect(payment.paymentMilestone).toEqual({ id: deposit.id, name: "Reservation deposit" });

    const { summary } = await readPlan(alpha, projectId);
    expect(summary.received).toBe(200000);
    expect(summary.outstanding).toBe(800000);
    expect(positionOf(summary, deposit.id).state).toBe("PAID");
  });

  it("part-pays an instalment when only part of it arrives", async () => {
    const { paymentMilestones } = await readPlan(alpha, projectId);
    const substructure = paymentMilestones.find((item) => item.name === "Substructure")!;

    await recordPayment(300000, substructure.id);

    const { summary } = await readPlan(alpha, projectId);
    expect(summary.received).toBe(500000);
    expect(summary.outstanding).toBe(500000);

    const position = positionOf(summary, substructure.id);
    expect(position.received).toBe(300000);
    expect(position.outstanding).toBe(500000);
    expect(position.state).toBe("PART_PAID");
  });

  it("counts an unattributed sum against the position but not against an instalment", async () => {
    await recordPayment(150000);

    const { payments, summary } = await readPlan(alpha, projectId);
    expect(payments).toHaveLength(3);
    expect(summary.received).toBe(650000);
    expect(summary.outstanding).toBe(350000);
    expect(summary.paymentCount).toBe(3);

    // Neither instalment is affected by the unattributed receipt.
    const deposit = summary.milestones.find((item) => item.scheduled === 200000)!;
    const substructure = summary.milestones.find((item) => item.scheduled === 800000)!;
    expect(positionOf(summary, deposit.paymentMilestoneId).state).toBe("PAID");
    expect(positionOf(summary, substructure.paymentMilestoneId).state).toBe("PART_PAID");
  });

  it("rejects a receipt of nothing", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/payments`, {
      payload: { amount: 0, method: "CASH" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to attribute a receipt to an instalment in another project", async () => {
    const foreign = await asAlpha("POST", `/projects/${otherProjectId}/payment-milestones`, {
      payload: { name: "Foreign deposit", amount: 50000 },
    });
    expect(foreign.statusCode).toBe(201);

    const response = await asAlpha("POST", `/projects/${projectId}/payments`, {
      payload: {
        amount: 10000,
        method: "BANK_TRANSFER",
        paymentMilestoneId: foreign.json().paymentMilestone.id,
      },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("records the receipt in the audit trail", async () => {
    const response = await asAlpha("GET", "/audit?action=payment.recorded");
    expect(response.statusCode).toBe(200);

    const { events } = response.json();
    expect(events.some((event: { entityType: string }) => event.entityType === "payment")).toBe(
      true,
    );
  });
});

describe("revising the plan", () => {
  it("re-sums the position when an instalment's amount changes", async () => {
    const { paymentMilestones } = await readPlan(alpha, projectId);
    const deposit = paymentMilestones.find((item) => item.name === "Reservation deposit")!;

    const response = await asAlpha("PATCH", `/payment-milestones/${deposit.id}`, {
      payload: { amount: 250000 },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().paymentMilestone.amount).toBe("250000");

    const { summary } = await readPlan(alpha, projectId);
    expect(summary.scheduledTotal).toBe(1050000);
    expect(summary.received).toBe(650000);
    expect(summary.outstanding).toBe(400000);

    // The deposit is no longer fully covered at the larger amount.
    expect(positionOf(summary, deposit.id).state).toBe("PART_PAID");
  });

  it("returns receipts to unattributed when the instalment they settle is removed", async () => {
    const { paymentMilestones } = await readPlan(alpha, projectId);
    const substructure = paymentMilestones.find((item) => item.name === "Substructure")!;

    const removed = await asAlpha("DELETE", `/payment-milestones/${substructure.id}`);
    expect(removed.statusCode).toBe(204);

    const { paymentMilestones: after, payments, summary } = await readPlan(alpha, projectId);
    expect(after.some((item) => item.id === substructure.id)).toBe(false);

    // The money is still received; it is simply no longer attributed.
    expect(payments.every((payment) => payment.paymentMilestoneId !== substructure.id)).toBe(true);
    expect(summary.scheduledTotal).toBe(250000);
    expect(summary.received).toBe(650000);
    expect(summary.outstanding).toBe(-400000);
  });
});

describe("editing and removing receipts", () => {
  it("changes a receipt's figure and re-sums the position", async () => {
    const { payments } = await readPlan(alpha, projectId);
    const unattributed = payments.find((payment) => payment.paymentMilestoneId === null)!;

    const response = await asAlpha("PATCH", `/payments/${unattributed.id}`, {
      payload: { amount: 100000, reference: "TRF-2201", method: "CARD" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().payment.amount).toBe("100000");
    expect(response.json().payment.reference).toBe("TRF-2201");
    expect(response.json().payment.method).toBe("CARD");

    const { summary } = await readPlan(alpha, projectId);
    expect(summary.received).toBe(600000);
  });

  it("soft-deletes a receipt and drops it from the position", async () => {
    const { payments } = await readPlan(alpha, projectId);
    const deposit = payments.find((payment) => payment.amount === "200000")!;

    const removed = await asAlpha("DELETE", `/payments/${deposit.id}`);
    expect(removed.statusCode).toBe(204);

    const { payments: after, summary } = await readPlan(alpha, projectId);
    expect(after).toHaveLength(2);
    expect(summary.received).toBe(400000);
    expect(summary.paymentCount).toBe(2);
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's plan to another", async () => {
    const response = await call("GET", `/projects/${projectId}/payments`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation schedules an instalment on the project", async () => {
    const response = await call("POST", `/projects/${projectId}/payment-milestones`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hostile instalment", amount: 1000 },
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation addresses an instalment by id", async () => {
    const { paymentMilestones } = await readPlan(alpha, projectId);
    const milestoneId = paymentMilestones[0]!.id;

    const response = await call("PATCH", `/payment-milestones/${milestoneId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { amount: 1 },
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation addresses a receipt by id", async () => {
    const { payments } = await readPlan(alpha, projectId);
    const paymentId = payments[0]!.id;

    const response = await call("DELETE", `/payments/${paymentId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer who has no finance permission", async () => {
    const response = await call("GET", `/projects/${projectId}/payments`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", `/projects/${projectId}/payments`, {
      organisationId: alpha.organisationId,
      payload: { amount: 5000, method: "CASH" },
    });

    expect(response.statusCode).toBe(401);
  });
});
