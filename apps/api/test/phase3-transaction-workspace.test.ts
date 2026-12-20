import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: the transaction workspace and client decisions.
 *
 * Proves the promises this phase makes: a checklist row carries a stage so the
 * paperwork reads as grouped steps; a client acknowledges an approved document
 * once and only once, and only a row the organisation shared with them; a
 * client answers a decision and then acknowledges the revised cost and schedule;
 * a second acknowledgement is refused; another client's row is hidden behind
 * "not found"; and an internal draft never surfaces through the portal.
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

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let member: Registered;
let clientA: Registered;
let clientB: Registered;
let projectId: string;
let stakeholderA: string;
let sharedDoc: string;
let internalDoc: string;
let decisionShared: string;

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

async function inviteIntoAlpha(label: string, role: string, name: string): Promise<Registered> {
  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email(label), role },
  });
  expect(invitation.statusCode).toBe(201);

  const accepted = await call("POST", "/invitations/accept", {
    payload: { token: invitation.json().acceptToken, name, password: PASSWORD },
  });
  expect(accepted.statusCode).toBe(200);

  const body = accepted.json();
  return {
    token: body.token,
    userId: body.user.id,
    organisationId: alpha.organisationId,
  };
}

function asAlpha(method: HTTPMethods, url: string, options: { payload?: object } = {}) {
  return call(method, url, {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: options.payload,
  });
}

function asClientA(url: string, method: HTTPMethods = "GET", payload?: object) {
  return call(method, url, { token: clientA.token, organisationId: alpha.organisationId, payload });
}

function asClientB(url: string, method: HTTPMethods = "GET", payload?: object) {
  return call(method, url, { token: clientB.token, organisationId: alpha.organisationId, payload });
}

function asMember(method: HTTPMethods, url: string) {
  return call(method, url, { token: member.token, organisationId: alpha.organisationId });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphap3", `Alpha Phase Three ${RUN}`);
  bravo = await registerOrganisation("bravop3", `Bravo Phase Three ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Acacia Heights", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberp3", "MEMBER", "Mo Member");
  clientA = await inviteIntoAlpha("clientap3", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp3", "CLIENT", "Ben Client");

  const createStakeholder = async (name: string, label: string, userId: string) => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: { name, email: email(label), relationship: "HOMEOWNER" },
    });
    expect(response.statusCode).toBe(201);
    const id = response.json().stakeholder.id;

    const granted = await asAlpha("POST", `/stakeholders/${id}/access`, { payload: { userId } });
    expect(granted.statusCode).toBe(200);
    return id;
  };

  stakeholderA = await createStakeholder("Ada Client", "clientap3", clientA.userId);
  // Ben is a real client with his own stakeholder record, so the
  // "another client's row is hidden" cases prove scoping rather than absence.
  await createStakeholder("Ben Client", "clientbp3", clientB.userId);

  // A shared checklist row the client should be able to acknowledge, and one
  // the organisation keeps internal.
  const shared = await asAlpha("POST", `/projects/${projectId}/transaction-documents`, {
    payload: {
      stakeholderId: stakeholderA,
      type: "SALE_AGREEMENT",
      group: "AGREEMENT",
      title: "Sale agreement",
      clientVisible: true,
    },
  });
  expect(shared.statusCode).toBe(201);
  sharedDoc = shared.json().transactionDocument.id;
  expect(shared.json().transactionDocument.group).toBe("AGREEMENT");

  const internal = await asAlpha("POST", `/projects/${projectId}/transaction-documents`, {
    payload: {
      stakeholderId: stakeholderA,
      type: "IDENTITY",
      group: "IDENTITY",
      title: "Internal KYC file",
      clientVisible: false,
    },
  });
  expect(internal.statusCode).toBe(201);
  internalDoc = internal.json().transactionDocument.id;

  // Move the shared row to approved so it can be acknowledged.
  for (const status of ["REQUESTED", "RECEIVED", "APPROVED"]) {
    const moved = await asAlpha("POST", `/transaction-documents/${sharedDoc}/status`, {
      payload: { status },
    });
    expect(moved.statusCode).toBe(200);
  }

  // A decision raised for Ada, still a private draft.
  const decision = await asAlpha("POST", `/projects/${projectId}/client-decisions`, {
    payload: {
      stakeholderId: stakeholderA,
      type: "FINISH_SELECTION",
      title: "Choose a kitchen finish",
      description: "Standard or upgraded stone.",
      costImpact: 250000,
      scheduleImpactDays: 3,
    },
  });
  expect(decision.statusCode).toBe(201);
  decisionShared = decision.json().decision.id;
  expect(decision.json().decision.status).toBe("DRAFT");
  expect(decision.json().decision.visibility).toBe("INTERNAL");
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("transaction document acknowledgement", () => {
  it("shows the client their shared row with its stage, and hides the internal one", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const documents = response.json().transactionDocuments as { id: string; group: string }[];
    const ids = documents.map((item) => item.id);
    expect(ids).toContain(sharedDoc);
    expect(ids).not.toContain(internalDoc);

    const shared = documents.find((item) => item.id === sharedDoc);
    expect(shared?.group).toBe("AGREEMENT");
  });

  it("records the client's acknowledgement of an approved row", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/transaction-documents/${sharedDoc}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(200);

    const document = response.json().transactionDocument;
    expect(document.acknowledgedAt).not.toBeNull();
    expect(document.acknowledgedByUserId).toBe(clientA.userId);
  });

  it("refuses a second acknowledgement", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/transaction-documents/${sharedDoc}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another client's row behind not-found", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/transaction-documents/${sharedDoc}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("never acknowledges an internal row through the portal", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/transaction-documents/${internalDoc}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("denies a role without transaction_document:read", async () => {
    const response = await asMember("GET", "/transaction-documents");
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("hides another tenant's transaction document", async () => {
    const response = await call("GET", `/transaction-documents/${sharedDoc}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client decisions", () => {
  it("keeps a private draft out of the client's portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = (response.json().decisions as { id: string }[]).map((item) => item.id);
    expect(ids).not.toContain(decisionShared);
  });

  it("refuses an acknowledgement before the decision is answered", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionShared}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("publishes the decision so it awaits the client's response", async () => {
    const response = await asAlpha("POST", `/client-decisions/${decisionShared}/publish`, {
      payload: { visibility: "CLIENT" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().decision.status).toBe("AWAITING_RESPONSE");
    expect(response.json().decision.visibility).toBe("CLIENT");
  });

  it("shows the published decision in the client's portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = (response.json().decisions as { id: string }[]).map((item) => item.id);
    expect(ids).toContain(decisionShared);
  });

  it("refuses an acknowledgement while still awaiting a response", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionShared}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("records the client's answer to the decision", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionShared}/respond`,
      "POST",
      { response: "APPROVED", note: "Go with the upgraded stone." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().decision.status).toBe("APPROVED");
  });

  it("records the client's acknowledgement of the revised cost and schedule", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionShared}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(200);

    const decision = response.json().decision;
    expect(decision.acknowledgedAt).not.toBeNull();
    expect(decision.acknowledgedByUserId).toBe(clientA.userId);
  });

  it("refuses a second acknowledgement of the decision", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionShared}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another client's decision behind not-found", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/decisions/${decisionShared}/acknowledge`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });
});
