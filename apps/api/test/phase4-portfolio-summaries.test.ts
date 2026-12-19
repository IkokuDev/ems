import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: the portfolio financial summary.
 *
 * Proves the commercial roll-up the platform promises: every project in an
 * organisation is reported once with its budget moved by its approved
 * variations, the committed and actual costs it has recorded, and what is left;
 * an overspend shows as a negative remainder; a project without a budget record
 * falls back to the amount recorded on the project itself; the column totals
 * are the sum of the rows; and no other organisation's figures can ever appear.
 * The surface reads finances, so it is refused to anyone without `finance:read`
 * and to anyone unauthenticated.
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

interface FinancialPosition {
  projectId: string;
  name: string;
  code: string | null;
  currency: string;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
  costEntryCount: number;
  variationCount: number;
}

interface FinancialTotals {
  projectCount: number;
  budgetTotal: number;
  netApprovedVariations: number;
  revisedBudget: number;
  committed: number;
  actual: number;
  totalCost: number;
  remaining: number;
}

interface FinancialsResponse {
  currency: string;
  totals: FinancialTotals;
  positions: FinancialPosition[];
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let riversideId: string;
let hillcrestId: string;
let overrunId: string;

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

async function createProject(name: string, budgetAmount?: number): Promise<string> {
  const response = await asAlpha("POST", "/projects", {
    payload: {
      name,
      type: "RESIDENTIAL",
      status: "ACTIVE",
      ...(budgetAmount === undefined ? {} : { budgetAmount }),
    },
  });

  expect(response.statusCode).toBe(201);
  return response.json().project.id as string;
}

async function readFinancials(who: Registered): Promise<FinancialsResponse> {
  const response = await call("GET", "/portfolio/financials", {
    token: who.token,
    organisationId: who.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as FinancialsResponse;
}

function positionFor(body: FinancialsResponse, name: string): FinancialPosition {
  const position = body.positions.find((item) => item.name === name);
  if (!position) {
    throw new Error(`No financial position for ${name}.`);
  }
  return position;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphaf", `Alpha Financials ${RUN}`);
  bravo = await registerOrganisation("bravof", `Bravo Financials ${RUN}`);

  // A project funded by a real budget record rather than a quick figure.
  riversideId = await createProject("Riverside Estate");

  const budget = await asAlpha("POST", `/projects/${riversideId}/budget`, {
    payload: { name: "Riverside main budget", currency: "NGN" },
  });
  expect(budget.statusCode).toBe(201);
  const budgetId = budget.json().budget.id as string;

  for (const [category, amount] of [
    ["CONSTRUCTION", 700000],
    ["PROFESSIONAL_FEES", 300000],
  ] as const) {
    const line = await asAlpha("POST", `/budgets/${budgetId}/lines`, {
      payload: { category, name: `${category} package`, amount },
    });
    expect(line.statusCode).toBe(201);
  }

  const committed = await asAlpha("POST", `/projects/${riversideId}/cost-entries`, {
    payload: {
      type: "COMMITTED",
      category: "CONSTRUCTION",
      name: "Piling contract",
      amount: 250000,
    },
  });
  expect(committed.statusCode).toBe(201);

  const actual = await asAlpha("POST", `/projects/${riversideId}/cost-entries`, {
    payload: { type: "ACTUAL", category: "CONSTRUCTION", name: "Groundworks", amount: 100000 },
  });
  expect(actual.statusCode).toBe(201);

  // An approved addition moves the revised contract; a draft still must not.
  const addition = await asAlpha("POST", `/projects/${riversideId}/variations`, {
    payload: { title: "Extra drainage", type: "ADDITION", amount: 100000 },
  });
  expect(addition.statusCode).toBe(201);
  const additionId = addition.json().variation.id as string;

  const submitted = await asAlpha("POST", `/variations/${additionId}/submit`);
  expect(submitted.statusCode).toBe(200);

  const approved = await asAlpha("POST", `/variations/${additionId}/approve`);
  expect(approved.statusCode).toBe(200);

  const draft = await asAlpha("POST", `/projects/${riversideId}/variations`, {
    payload: { title: "Speculative upgrade", type: "ADDITION", amount: 900000 },
  });
  expect(draft.statusCode).toBe(201);

  // A project with only the quick budget figure, and no costs.
  hillcrestId = await createProject("Hillcrest Park", 500000);

  // A project that has already spent past its recorded budget.
  overrunId = await createProject("Overrun Close", 100000);
  const overrun = await asAlpha("POST", `/projects/${overrunId}/cost-entries`, {
    payload: { type: "ACTUAL", category: "CONSTRUCTION", name: "Remedial works", amount: 150000 },
  });
  expect(overrun.statusCode).toBe(201);

  // The viewer may read the portfolio overview but must not read finances.
  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerf"), role: "VIEWER" },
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
  // The setup seeds several projects and their finances over a remote database;
  // give the hook room for the connection to warm up.
}, 180000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("portfolio financial summary", () => {
  it("reports each project's position from its budget, costs, and variations", async () => {
    const body = await readFinancials(alpha);
    const riverside = positionFor(body, "Riverside Estate");

    expect(riverside.projectId).toBe(riversideId);
    expect(riverside.budgetTotal).toBe(1000000);
    expect(riverside.netApprovedVariations).toBe(100000);
    expect(riverside.revisedBudget).toBe(1100000);
    expect(riverside.committed).toBe(250000);
    expect(riverside.actual).toBe(100000);
    expect(riverside.totalCost).toBe(350000);
    expect(riverside.remaining).toBe(750000);
    expect(riverside.variationCount).toBe(2);
    expect(riverside.costEntryCount).toBe(2);
  });

  it("ignores variations that have not been approved", async () => {
    const body = await readFinancials(alpha);
    const riverside = positionFor(body, "Riverside Estate");

    expect(riverside.netApprovedVariations).toBe(100000);
  });

  it("falls back to the project's recorded budget when no budget exists", async () => {
    const body = await readFinancials(alpha);
    const hillcrest = positionFor(body, "Hillcrest Park");

    expect(hillcrest.projectId).toBe(hillcrestId);
    expect(hillcrest.budgetTotal).toBe(500000);
    expect(hillcrest.revisedBudget).toBe(500000);
    expect(hillcrest.totalCost).toBe(0);
    expect(hillcrest.remaining).toBe(500000);
  });

  it("surfaces an overspend as a negative remainder", async () => {
    const body = await readFinancials(alpha);
    const overrun = positionFor(body, "Overrun Close");

    expect(overrun.totalCost).toBe(150000);
    expect(overrun.remaining).toBe(-50000);
  });

  it("totals every column across the portfolio", async () => {
    const body = await readFinancials(alpha);

    expect(body.totals).toEqual({
      projectCount: 3,
      budgetTotal: 1600000,
      netApprovedVariations: 100000,
      revisedBudget: 1700000,
      committed: 250000,
      actual: 250000,
      totalCost: 500000,
      remaining: 1200000,
    });
  });

  it("keeps the portfolio total equal to the sum of the rows", async () => {
    const body = await readFinancials(alpha);

    const remaining = body.positions.reduce((sum, position) => sum + position.remaining, 0);
    expect(body.totals.remaining).toBeCloseTo(remaining, 2);
  });

  it("never exposes one organisation's finances to another", async () => {
    const body = await readFinancials(bravo);

    expect(body.positions).toHaveLength(0);
    expect(body.totals.projectCount).toBe(0);
  });
});

describe("permission and isolation", () => {
  it("denies a viewer who may read the portfolio but not the finances", async () => {
    const overview = await call("GET", "/portfolio/summary", {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(overview.statusCode).toBe(200);

    const response = await call("GET", "/portfolio/financials", {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated read", async () => {
    const response = await call("GET", "/portfolio/financials", {
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(401);
  });
});
