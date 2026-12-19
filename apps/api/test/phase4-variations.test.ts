import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: variations (change orders).
 *
 * Proves the change-order rules the platform promises: a variation is raised as
 * a draft, submitted for a decision, then approved or rejected; only an
 * approved addition or omission moves the revised contract figure; the content
 * is frozen once submitted; a variation in another organisation can never be
 * reached; and the write surface is refused to anyone without `finance:manage`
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

interface Variation {
  id: string;
  projectId: string;
  reference: string | null;
  title: string;
  description: string | null;
  type: string;
  amount: string;
  status: string;
  reason: string | null;
  submittedAt: string | null;
  decidedAt: string | null;
  decidedByUserId: string | null;
  createdByUserId: string | null;
  createdBy: { id: string; name: string | null; email: string } | null;
  decidedBy: { id: string; name: string | null; email: string } | null;
}

interface VariationSummary {
  approvedAdditions: number;
  approvedOmissions: number;
  netApproved: number;
  draftCount: number;
  submittedCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalCount: number;
}

interface VariationResponse {
  variations: Variation[];
  summary: VariationSummary;
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let projectId: string;
let gateProjectId: string;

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

async function readVariations(owner: Registered, forProject: string): Promise<VariationResponse> {
  const response = await call("GET", `/projects/${forProject}/variations`, {
    token: owner.token,
    organisationId: owner.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as VariationResponse;
}

async function raise(
  title: string,
  type: "ADDITION" | "OMISSION",
  amount: number,
  forProject: string = projectId,
): Promise<Variation> {
  const response = await asAlpha("POST", `/projects/${forProject}/variations`, {
    payload: { title, type, amount },
  });

  expect(response.statusCode).toBe(201);
  return response.json().variation as Variation;
}

async function submit(variationId: string) {
  return asAlpha("POST", `/variations/${variationId}/submit`);
}

async function decideOn(variationId: string, decision: "approve" | "reject") {
  return asAlpha("POST", `/variations/${variationId}/${decision}`);
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphav", `Alpha Variations ${RUN}`);
  bravo = await registerOrganisation("bravov", `Bravo Variations ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const gateProject = await asAlpha("POST", "/projects", {
    payload: { name: "Hillside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(gateProject.statusCode).toBe(201);
  gateProjectId = gateProject.json().project.id;

  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerv"), role: "VIEWER" },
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

let depositVariation: Variation;
let omissionVariation: Variation;
let rejectedVariation: Variation;

describe("a project with no variations yet", () => {
  it("has none and changes the contract by nothing", async () => {
    const { variations, summary } = await readVariations(alpha, projectId);

    expect(variations).toHaveLength(0);
    expect(summary).toEqual({
      approvedAdditions: 0,
      approvedOmissions: 0,
      netApproved: 0,
      draftCount: 0,
      submittedCount: 0,
      approvedCount: 0,
      rejectedCount: 0,
      totalCount: 0,
    });
  });
});

describe("raising a variation", () => {
  it("records a draft in the raiser's name", async () => {
    depositVariation = await raise("Additional piling to Block B", "ADDITION", 500000);

    expect(depositVariation.status).toBe("DRAFT");
    expect(depositVariation.amount).toBe("500000");
    expect(depositVariation.type).toBe("ADDITION");
    expect(depositVariation.createdByUserId).toBe(alpha.userId);
    expect(depositVariation.decidedAt).toBeNull();

    const { summary } = await readVariations(alpha, projectId);
    expect(summary.draftCount).toBe(1);
    expect(summary.netApproved).toBe(0);
  });

  it("rejects a variation that changes the contract by nothing", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/variations`, {
      payload: { title: "Zero change", type: "ADDITION", amount: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("edits a draft", async () => {
    const response = await asAlpha("PATCH", `/variations/${depositVariation.id}`, {
      payload: { amount: 600000, reference: "VO-004" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().variation.amount).toBe("600000");
    expect(response.json().variation.reference).toBe("VO-004");
  });
});

describe("moving a variation to a decision", () => {
  it("submits a draft for a decision", async () => {
    const response = await submit(depositVariation.id);

    expect(response.statusCode).toBe(200);
    expect(response.json().variation.status).toBe("SUBMITTED");
    expect(response.json().variation.submittedAt).not.toBeNull();
  });

  it("freezes the content once submitted", async () => {
    const response = await asAlpha("PATCH", `/variations/${depositVariation.id}`, {
      payload: { amount: 1 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("approves a submitted variation and records the decision", async () => {
    const response = await decideOn(depositVariation.id, "approve");

    expect(response.statusCode).toBe(200);
    expect(response.json().variation.status).toBe("APPROVED");
    expect(response.json().variation.decidedByUserId).toBe(alpha.userId);
    expect(response.json().variation.decidedAt).not.toBeNull();

    const { summary } = await readVariations(alpha, projectId);
    expect(summary.approvedAdditions).toBe(600000);
    expect(summary.approvedOmissions).toBe(0);
    expect(summary.netApproved).toBe(600000);
    expect(summary.approvedCount).toBe(1);
    expect(summary.draftCount).toBe(0);
  });

  it("records the approval in the audit trail", async () => {
    const response = await asAlpha("GET", "/audit?action=variation.approved");
    expect(response.statusCode).toBe(200);

    const { events } = response.json();
    expect(
      events.some((event: { entityType: string }) => event.entityType === "variation"),
    ).toBe(true);
  });
});

describe("omissions and rejected changes", () => {
  it("lowers the contract with an approved omission", async () => {
    omissionVariation = await raise("De-scope landscaping", "OMISSION", 200000);
    await submit(omissionVariation.id);
    const response = await decideOn(omissionVariation.id, "approve");
    expect(response.statusCode).toBe(200);

    const { summary } = await readVariations(alpha, projectId);
    expect(summary.approvedAdditions).toBe(600000);
    expect(summary.approvedOmissions).toBe(200000);
    expect(summary.netApproved).toBe(400000);
    expect(summary.approvedCount).toBe(2);
  });

  it("keeps a rejected change for the record without moving the contract", async () => {
    rejectedVariation = await raise("Gold-plated lobby", "ADDITION", 1000000);
    await submit(rejectedVariation.id);
    const response = await decideOn(rejectedVariation.id, "reject");
    expect(response.statusCode).toBe(200);
    expect(response.json().variation.status).toBe("REJECTED");

    const { summary } = await readVariations(alpha, projectId);
    expect(summary).toEqual({
      approvedAdditions: 600000,
      approvedOmissions: 200000,
      netApproved: 400000,
      draftCount: 0,
      submittedCount: 0,
      approvedCount: 2,
      rejectedCount: 1,
      totalCount: 3,
    });
  });
});

describe("the lifecycle gates", () => {
  it("refuses to decide a variation that has not been submitted", async () => {
    const draft = await raise("Still a draft", "ADDITION", 1000, gateProjectId);
    const response = await decideOn(draft.id, "approve");

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to submit a variation that is no longer a draft", async () => {
    const draft = await raise("Already submitted", "ADDITION", 1000, gateProjectId);
    await submit(draft.id);

    const response = await submit(draft.id);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to remove a variation that is no longer a draft", async () => {
    const draft = await raise("Submitted then removed", "ADDITION", 1000, gateProjectId);
    await submit(draft.id);

    const response = await asAlpha("DELETE", `/variations/${draft.id}`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("removes a draft", async () => {
    const draft = await raise("Abandoned draft", "ADDITION", 1000, gateProjectId);

    const response = await asAlpha("DELETE", `/variations/${draft.id}`);
    expect(response.statusCode).toBe(204);

    const { variations } = await readVariations(alpha, gateProjectId);
    expect(variations.some((item) => item.id === draft.id)).toBe(false);
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's variations to another", async () => {
    const response = await call("GET", `/projects/${projectId}/variations`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation raises a variation on the project", async () => {
    const response = await call("POST", `/projects/${projectId}/variations`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { title: "Hostile change", type: "ADDITION", amount: 1000 },
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation addresses a variation by id", async () => {
    const response = await call("PATCH", `/variations/${depositVariation.id}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { amount: 1 },
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation decides a variation", async () => {
    const response = await call("POST", `/variations/${depositVariation.id}/approve`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer who has no finance permission", async () => {
    const response = await call("GET", `/projects/${projectId}/variations`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", `/projects/${projectId}/variations`, {
      organisationId: alpha.organisationId,
      payload: { title: "Anonymous change", type: "ADDITION", amount: 1000 },
    });

    expect(response.statusCode).toBe(401);
  });
});
