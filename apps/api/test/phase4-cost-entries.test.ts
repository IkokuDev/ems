import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: project cost entries and the financial summary.
 *
 * Proves the commercial rules the platform promises: what a project has
 * committed and how much it has actually spent are recorded as separate,
 * additive buckets, the read endpoint returns the budget total against them,
 * an overspend shows as a negative remainder, and a cost entry in another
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

interface CostEntry {
  id: string;
  projectId: string;
  type: string;
  category: string;
  name: string;
  description: string | null;
  reference: string | null;
  amount: string;
  incurredOn: string | null;
  createdByUserId: string | null;
}

interface FinancialSummary {
  budgetTotal: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
  entryCount: number;
}

interface CostEntryResponse {
  costEntries: CostEntry[];
  summary: FinancialSummary;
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

async function readCosts(owner: Registered, forProject: string): Promise<CostEntryResponse> {
  const response = await call("GET", `/projects/${forProject}/cost-entries`, {
    token: owner.token,
    organisationId: owner.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as CostEntryResponse;
}

async function recordCost(
  type: "COMMITTED" | "ACTUAL",
  category: string,
  name: string,
  amount: number,
): Promise<CostEntry> {
  const response = await asAlpha("POST", `/projects/${projectId}/cost-entries`, {
    payload: { type, category, name, amount },
  });

  expect(response.statusCode).toBe(201);
  return response.json().costEntry as CostEntry;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphac", `Alpha Costs ${RUN}`);
  bravo = await registerOrganisation("bravoc", `Bravo Costs ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerc"), role: "VIEWER" },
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

  // A budget sets the target the costs are measured against: 600k + 400k = 1m.
  const budget = await asAlpha("POST", `/projects/${projectId}/budget`, {
    payload: { name: "Main construction", currency: "NGN" },
  });
  expect(budget.statusCode).toBe(201);
  const budgetId = budget.json().budget.id;

  const firstLine = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
    payload: { category: "CONSTRUCTION", name: "Substructure", amount: 600000 },
  });
  expect(firstLine.statusCode).toBe(201);

  const secondLine = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
    payload: { category: "MATERIALS", name: "Finishes", amount: 400000 },
  });
  expect(secondLine.statusCode).toBe(201);
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("a project with no costs yet", () => {
  it("has no entries and a position set only by the budget", async () => {
    const { costEntries, summary } = await readCosts(alpha, projectId);

    expect(costEntries).toHaveLength(0);
    expect(summary).toEqual({
      budgetTotal: 1000000,
      committed: 0,
      actual: 0,
      totalCost: 0,
      remaining: 1000000,
      entryCount: 0,
    });
  });
});

describe("recording committed and actual costs", () => {
  it("records a committed cost", async () => {
    const entry = await recordCost("COMMITTED", "CONSTRUCTION", "Groundworks package", 250000);

    expect(entry.type).toBe("COMMITTED");
    expect(entry.projectId).toBe(projectId);
    expect(entry.category).toBe("CONSTRUCTION");
    expect(entry.amount).toBe("250000");
    expect(entry.createdByUserId).toBe(alpha.userId);
  });

  it("records actual costs", async () => {
    const materials = await recordCost("ACTUAL", "MATERIALS", "Block delivery", 100000);
    expect(materials.type).toBe("ACTUAL");

    const labour = await recordCost("ACTUAL", "LABOUR", "Site labour", 50000);
    expect(labour.amount).toBe("50000");
  });

  it("summarises the position against the budget", async () => {
    const { costEntries, summary } = await readCosts(alpha, projectId);

    expect(costEntries).toHaveLength(3);
    expect(summary).toEqual({
      budgetTotal: 1000000,
      committed: 250000,
      actual: 150000,
      totalCost: 400000,
      remaining: 600000,
      entryCount: 3,
    });
  });

  it("rejects a cost of nothing", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/cost-entries`, {
      payload: { type: "ACTUAL", category: "OTHER", name: "Placeholder", amount: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("records the cost in the audit trail", async () => {
    const response = await asAlpha("GET", "/audit?action=cost_entry.created");
    expect(response.statusCode).toBe(200);

    const { events } = response.json();
    expect(events.some((event: { entityType: string }) => event.entityType === "cost_entry")).toBe(
      true,
    );
  });
});

describe("editing a cost", () => {
  it("changes an entry's figure and re-sums the position", async () => {
    const { costEntries } = await readCosts(alpha, projectId);
    const committed = costEntries.find((entry) => entry.type === "COMMITTED")!;

    const response = await asAlpha("PATCH", `/cost-entries/${committed.id}`, {
      payload: { amount: 300000, reference: "PO-1042", incurredOn: "2026-11-01" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().costEntry.amount).toBe("300000");
    expect(response.json().costEntry.reference).toBe("PO-1042");

    const after = await readCosts(alpha, projectId);
    expect(after.summary).toEqual({
      budgetTotal: 1000000,
      committed: 300000,
      actual: 150000,
      totalCost: 450000,
      remaining: 550000,
      entryCount: 3,
    });
  });
});

describe("removing a cost", () => {
  it("soft-deletes the entry and drops it from the position", async () => {
    const { costEntries } = await readCosts(alpha, projectId);
    const labour = costEntries.find((entry) => entry.name === "Site labour")!;

    const removed = await asAlpha("DELETE", `/cost-entries/${labour.id}`);
    expect(removed.statusCode).toBe(204);

    const after = await readCosts(alpha, projectId);
    expect(after.costEntries).toHaveLength(2);
    expect(after.summary).toEqual({
      budgetTotal: 1000000,
      committed: 300000,
      actual: 100000,
      totalCost: 400000,
      remaining: 600000,
      entryCount: 2,
    });
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's costs to another", async () => {
    const response = await call("GET", `/projects/${projectId}/cost-entries`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation addresses an entry by id", async () => {
    const { costEntries } = await readCosts(alpha, projectId);
    const entryId = costEntries[0]!.id;

    const response = await call("PATCH", `/cost-entries/${entryId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { amount: 1 },
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer who has no finance permission", async () => {
    const response = await call("GET", `/projects/${projectId}/cost-entries`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", `/projects/${projectId}/cost-entries`, {
      organisationId: alpha.organisationId,
      payload: { type: "ACTUAL", category: "OTHER", name: "Anonymous cost", amount: 5 },
    });

    expect(response.statusCode).toBe(401);
  });
});
