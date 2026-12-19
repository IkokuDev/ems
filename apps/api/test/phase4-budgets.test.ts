import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: project budgets and their category lines.
 *
 * Proves the commercial rules the platform promises: a project has at most one
 * live budget, only a draft may be changed or approved, an approved budget is
 * frozen, the total is the sum of the live lines, and a budget in another
 * organisation can never be reached. The write surface is refused to anyone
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

interface BudgetLine {
  id: string;
  budgetId: string;
  category: string;
  name: string;
  description: string | null;
  amount: string;
}

interface Budget {
  id: string;
  projectId: string;
  name: string;
  status: string;
  currency: string;
  notes: string | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  approvedBy: { id: string; name: string | null; email: string } | null;
  lines: BudgetLine[];
}

interface BudgetResponse {
  budget: Budget | null;
  summary: { total: number; lineCount: number } | null;
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let projectId: string;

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

async function readBudget(owner: Registered, forProject: string): Promise<BudgetResponse> {
  const response = await call("GET", `/projects/${forProject}/budget`, {
    token: owner.token,
    organisationId: owner.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as BudgetResponse;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphab", `Alpha Budgets ${RUN}`);
  bravo = await registerOrganisation("bravob", `Bravo Budgets ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerb"), role: "VIEWER" },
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

describe("matching a budget to its project", () => {
  it("starts with no budget for a fresh project", async () => {
    const { budget, summary } = await readBudget(alpha, projectId);

    expect(budget).toBeNull();
    expect(summary).toBeNull();
  });
});

describe("drafting a budget and its lines", () => {
  let budgetId = "";

  it("creates a draft budget for the project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/budget`, {
      payload: { name: "Main construction", currency: "ngn", notes: "Planning-stage estimate." },
    });

    expect(response.statusCode).toBe(201);
    const { budget, summary } = response.json() as BudgetResponse;

    expect(budget?.status).toBe("DRAFT");
    expect(budget?.projectId).toBe(projectId);
    expect(budget?.currency).toBe("NGN");
    expect(budget?.lines).toHaveLength(0);
    expect(summary).toEqual({ total: 0, lineCount: 0 });

    budgetId = budget!.id;
  });

  it("refuses a second live budget for the same project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/budget`, {
      payload: { name: "Another budget", currency: "NGN" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("adds category lines and sums them into the total", async () => {
    const first = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
      payload: { category: "LAND", name: "Land acquisition", amount: 1000.5 },
    });
    expect(first.statusCode).toBe(201);
    expect(first.json().budgetLine.amount).toBe("1000.5");

    const second = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
      payload: { category: "CONSTRUCTION", name: "Substructure", amount: 2000 },
    });
    expect(second.statusCode).toBe(201);

    const { budget, summary } = await readBudget(alpha, projectId);
    expect(budget?.lines).toHaveLength(2);
    expect(summary).toEqual({ total: 3000.5, lineCount: 2 });
  });

  it("rejects a line that allocates nothing", async () => {
    const response = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
      payload: { category: "OTHER", name: "Placeholder", amount: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("edits a line's figure", async () => {
    const { budget } = await readBudget(alpha, projectId);
    const line = budget!.lines[0]!;

    const response = await asAlpha("PATCH", `/budget-lines/${line.id}`, {
      payload: { amount: 1500.25 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().budgetLine.amount).toBe("1500.25");

    const after = await readBudget(alpha, projectId);
    expect(after.summary).toEqual({ total: 3500.25, lineCount: 2 });
  });
});

describe("freezing an approved budget", () => {
  let budgetId = "";

  beforeAll(async () => {
    const { budget } = await readBudget(alpha, projectId);
    budgetId = budget!.id;
  });

  it("approves the budget and records the approver", async () => {
    const response = await asAlpha("POST", `/budgets/${budgetId}/approve`);

    expect(response.statusCode).toBe(200);
    const { budget } = response.json() as BudgetResponse;

    expect(budget?.status).toBe("APPROVED");
    expect(budget?.approvedByUserId).toBe(alpha.userId);
    expect(budget?.approvedBy?.id).toBe(alpha.userId);
    expect(budget?.approvedAt).not.toBeNull();
  });

  it("refuses to approve an already approved budget", async () => {
    const response = await asAlpha("POST", `/budgets/${budgetId}/approve`);

    expect(response.statusCode).toBe(422);
  });

  it("refuses to edit the budget once approved", async () => {
    const response = await asAlpha("PATCH", `/budgets/${budgetId}`, {
      payload: { name: "Renamed after approval" },
    });

    expect(response.statusCode).toBe(422);
  });

  it("refuses to add or change lines once approved", async () => {
    const added = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
      payload: { category: "OTHER", name: "Late addition", amount: 5 },
    });
    expect(added.statusCode).toBe(422);

    const { budget } = await readBudget(alpha, projectId);
    const line = budget!.lines[0]!;

    const edited = await asAlpha("PATCH", `/budget-lines/${line.id}`, {
      payload: { amount: 9 },
    });
    expect(edited.statusCode).toBe(422);
  });

  it("records the approval in the audit trail", async () => {
    const response = await asAlpha("GET", "/audit?action=budget.approved");
    expect(response.statusCode).toBe(200);

    const { events } = response.json();
    expect(events.some((event: { entityId: string }) => event.entityId === budgetId)).toBe(true);
  });
});

describe("revising a budget", () => {
  it("deletes the approved budget so a revision can begin", async () => {
    const { budget } = await readBudget(alpha, projectId);
    const existingId = budget!.id;

    const removed = await asAlpha("DELETE", `/budgets/${existingId}`);
    expect(removed.statusCode).toBe(204);

    const after = await readBudget(alpha, projectId);
    expect(after.budget).toBeNull();

    const revision = await asAlpha("POST", `/projects/${projectId}/budget`, {
      payload: { name: "Revised construction budget", currency: "NGN" },
    });
    expect(revision.statusCode).toBe(201);
    expect(revision.json().budget.status).toBe("DRAFT");
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's budget to another", async () => {
    const response = await call("GET", `/projects/${projectId}/budget`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation addresses a budget by id", async () => {
    const { budget } = await readBudget(alpha, projectId);
    const budgetId = budget!.id;

    const response = await call("PATCH", `/budgets/${budgetId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hijacked" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer who has no finance permission", async () => {
    const response = await call("GET", `/projects/${projectId}/budget`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", `/projects/${projectId}/budget`, {
      organisationId: alpha.organisationId,
      payload: { name: "Anonymous budget", currency: "NGN" },
    });

    expect(response.statusCode).toBe(401);
  });
});
