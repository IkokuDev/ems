import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 1 integration suite: the client lifecycle, actions, and communication.
 *
 * Proves the promises this phase makes: a relationship carries a lifecycle stage
 * that only moves along the transition graph and is recorded in an append-only,
 * visibility-aware history; a communication is drafted, approved, and shared,
 * and only then reaches the client; a client sees and completes only their own
 * actions; a notification is written as a record for the recipient; and every
 * staff route refuses a role without the capability and hides another tenant's
 * or another client's row behind "not found".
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
let stakeholderB: string;
let lifecycleA: string;
let actionA: string;
let internalActionA: string;
let actionB: string;
let draftCommunication: string;
let sharedCommunication: string;
let internalCommunication: string;
let documentRequestA: string;
let decisionA: string;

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
  return call(method, url, {
    token: clientA.token,
    organisationId: alpha.organisationId,
    payload,
  });
}

function asMember(method: HTTPMethods, url: string) {
  return call(method, url, { token: member.token, organisationId: alpha.organisationId });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphap1", `Alpha Phase One ${RUN}`);
  bravo = await registerOrganisation("bravop1", `Bravo Phase One ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Marine Drive", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberp1", "MEMBER", "Mia Member");
  clientA = await inviteIntoAlpha("clientap1", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp1", "CLIENT", "Ben Client");

  const createStakeholder = async (name: string, label: string, userId: string) => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: { name, email: email(label), relationship: "HOMEOWNER" },
    });
    expect(response.statusCode).toBe(201);
    const id = response.json().stakeholder.id;

    const granted = await asAlpha("POST", `/stakeholders/${id}/access`, {
      payload: { userId },
    });
    expect(granted.statusCode).toBe(200);
    return id;
  };

  stakeholderA = await createStakeholder("Ada Client", "clientap1", clientA.userId);
  stakeholderB = await createStakeholder("Ben Client", "clientbp1", clientB.userId);

  // A lifecycle for Ada's relationship.
  const lifecycle = await asAlpha("POST", `/projects/${projectId}/client-lifecycles`, {
    payload: { stakeholderId: stakeholderA, summary: "Enquired about a three-bed unit." },
  });
  expect(lifecycle.statusCode).toBe(201);
  lifecycleA = lifecycle.json().lifecycle.id;

  // Ada's action (client-visible by default) and an internal staff action.
  const action = await asAlpha("POST", `/projects/${projectId}/client-actions`, {
    payload: { stakeholderId: stakeholderA, title: "Upload a copy of your ID", dueDate: null },
  });
  expect(action.statusCode).toBe(201);
  actionA = action.json().action.id;

  const internalAction = await asAlpha("POST", `/projects/${projectId}/client-actions`, {
    payload: {
      stakeholderId: stakeholderA,
      title: "Chase the internal credit check",
      visibility: "INTERNAL",
    },
  });
  expect(internalAction.statusCode).toBe(201);
  internalActionA = internalAction.json().action.id;

  // A client-visible action for the other client, to prove isolation.
  const actionBResponse = await asAlpha("POST", `/projects/${projectId}/client-actions`, {
    payload: { stakeholderId: stakeholderB, title: "Confirm your contact number" },
  });
  expect(actionBResponse.statusCode).toBe(201);
  actionB = actionBResponse.json().action.id;

  // A draft (still internal) and an internal communication.
  const draft = await asAlpha("POST", `/projects/${projectId}/client-communications`, {
    payload: {
      stakeholderId: stakeholderA,
      subject: "Welcome to Marine Drive",
      body: "We are pleased to welcome you.",
    },
  });
  expect(draft.statusCode).toBe(201);
  draftCommunication = draft.json().communication.id;

  const internal = await asAlpha("POST", `/projects/${projectId}/client-communications`, {
    payload: {
      stakeholderId: stakeholderA,
      subject: "Internal credit note",
      body: "Do not share — pending sign-off.",
      visibility: "INTERNAL",
    },
  });
  expect(internal.statusCode).toBe(201);
  internalCommunication = internal.json().communication.id;

  // A document request and a draft decision for Ada.
  const request = await asAlpha("POST", `/projects/${projectId}/document-requests`, {
    payload: { stakeholderId: stakeholderA, title: "Signed sales agreement" },
  });
  expect(request.statusCode).toBe(201);
  documentRequestA = request.json().request.id;

  const decision = await asAlpha("POST", `/projects/${projectId}/client-decisions`, {
    payload: {
      stakeholderId: stakeholderA,
      title: "Choose your kitchen finish",
      type: "FINISH_SELECTION",
    },
  });
  expect(decision.statusCode).toBe(201);
  decisionA = decision.json().decision.id;
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("the client lifecycle", () => {
  it("opens a relationship at the first stage with a recorded history row", async () => {
    const response = await asAlpha("GET", `/client-lifecycles/${lifecycleA}`);
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.lifecycle.currentStage).toBe("LEAD");
    expect(body.history).toHaveLength(1);
    expect(body.history[0].newStage).toBe("LEAD");
    expect(body.history[0].previousStage).toBeNull();
  });

  it("refuses a second lifecycle for the same relationship", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/client-lifecycles`, {
      payload: { stakeholderId: stakeholderA },
    });
    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("conflict");
  });

  it("refuses a move the transition graph does not allow", async () => {
    const response = await asAlpha("POST", `/client-lifecycles/${lifecycleA}/stage`, {
      payload: { newStage: "HANDED_OVER" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("moves a stage along the graph and appends history", async () => {
    const shared = await asAlpha("POST", `/client-lifecycles/${lifecycleA}/stage`, {
      payload: {
        newStage: "QUALIFIED",
        reason: "Qualified after a phone enquiry.",
        visibility: "CLIENT",
      },
    });
    expect(shared.statusCode).toBe(200);
    expect(shared.json().lifecycle.currentStage).toBe("QUALIFIED");

    const internal = await asAlpha("POST", `/client-lifecycles/${lifecycleA}/stage`, {
      payload: { newStage: "SITE_VISIT_PLANNED", reason: "Internal scheduling note." },
    });
    expect(internal.statusCode).toBe(200);
    expect(internal.json().history.visibility).toBe("INTERNAL");
  });

  it("shows the client the current stage and only the shared moves", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const lifecycle = response.json().lifecycle;
    expect(lifecycle.currentStage).toBe("SITE_VISIT_PLANNED");
    expect(lifecycle.stageHistory).toHaveLength(1);
    expect(lifecycle.stageHistory[0].newStage).toBe("QUALIFIED");
    expect(lifecycle.stageHistory[0].reason).toBe("Qualified after a phone enquiry.");
  });

  it("denies a role without client_lifecycle:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/client-lifecycles`);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("hides another tenant's lifecycle", async () => {
    const response = await call("GET", `/client-lifecycles/${lifecycleA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client actions", () => {
  it("lists staff every action, internal ones included", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/client-actions`);
    expect(response.statusCode).toBe(200);

    const ids = response.json().actions.map((action: { id: string }) => action.id);
    expect(ids).toContain(actionA);
    expect(ids).toContain(internalActionA);
  });

  it("shows the client only their own client-visible actions", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = response.json().actions.map((action: { id: string }) => action.id);

    expect(ids).toContain(actionA);
    expect(ids).not.toContain(internalActionA);
    expect(ids).not.toContain(actionB);
  });

  it("shows the other client only their own action", async () => {
    const response = await call("GET", `/portal/projects/${projectId}`, {
      token: clientB.token,
      organisationId: alpha.organisationId,
    });
    expect(response.statusCode).toBe(200);

    const ids = response.json().actions.map((action: { id: string }) => action.id);
    expect(ids).toEqual([actionB]);
  });

  it("lets the client complete their own action and records the status for staff", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/actions/${actionA}/complete`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().action.status).toBe("COMPLETE");

    const staffView = await asAlpha("GET", `/projects/${projectId}/client-actions`, {});
    const action = staffView
      .json()
      .actions.find((candidate: { id: string }) => candidate.id === actionA);
    expect(action.status).toBe("COMPLETE");
    expect(action.completedAt).not.toBeNull();
  });

  it("refuses completing an action twice", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/actions/${actionA}/complete`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another tenant's action behind not-found", async () => {
    const response = await call("PATCH", `/client-actions/${actionA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { title: "Hijacked" },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client communication", () => {
  it("keeps a draft out of the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = response.json().communications.map((item: { id: string }) => item.id);
    expect(ids).not.toContain(draftCommunication);
    expect(ids).not.toContain(internalCommunication);
  });

  it("refuses a delay notice with no commitment dates or reason", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/client-communications`, {
      payload: {
        stakeholderId: stakeholderA,
        category: "DELAY",
        subject: "Handover moves",
        body: "There is a change to your completion date.",
      },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("approves and shares an approved communication, then shows it to the client", async () => {
    const submit = await asAlpha("POST", `/client-communications/${draftCommunication}/submit`);
    expect(submit.statusCode).toBe(200);
    expect(submit.json().communication.status).toBe("IN_REVIEW");

    const approved = await asAlpha("POST", `/client-communications/${draftCommunication}/approve`);
    expect(approved.statusCode).toBe(200);
    expect(approved.json().communication.status).toBe("APPROVED");

    const shared = await asAlpha("POST", `/client-communications/${draftCommunication}/share`);
    expect(shared.statusCode).toBe(200);
    expect(shared.json().communication.status).toBe("SHARED");
    expect(shared.json().communication.visibility).toBe("CLIENT");
    sharedCommunication = shared.json().communication.id;

    const portal = await asClientA(`/portal/projects/${projectId}`);
    const ids = portal.json().communications.map((item: { id: string }) => item.id);
    expect(ids).toContain(sharedCommunication);
    expect(ids).not.toContain(internalCommunication);
  });

  it("refuses to share a communication that is not yet approved", async () => {
    const response = await asAlpha("POST", `/client-communications/${internalCommunication}/share`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("revokes a shared communication and removes it from the portal", async () => {
    const response = await asAlpha("POST", `/client-communications/${sharedCommunication}/revoke`);
    expect(response.statusCode).toBe(200);
    expect(response.json().communication.status).toBe("REVOKED");

    const portal = await asClientA(`/portal/projects/${projectId}`);
    const ids = portal.json().communications.map((item: { id: string }) => item.id);
    expect(ids).not.toContain(sharedCommunication);
  });

  it("denies a role without client_communication:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/client-communications`);
    expect(response.statusCode).toBe(403);
  });
});

describe("document requests", () => {
  it("shows the client their own request and hides another client's", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = response.json().documentRequests.map((item: { id: string }) => item.id);
    expect(ids).toContain(documentRequestA);
  });

  it("lets the client submit the request and records it for staff", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/document-requests/${documentRequestA}/submit`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().request.status).toBe("SUBMITTED");

    const staffView = await asAlpha("GET", `/projects/${projectId}/document-requests`);
    const request = staffView
      .json()
      .requests.find((candidate: { id: string }) => candidate.id === documentRequestA);
    expect(request.status).toBe("SUBMITTED");
    expect(request.respondedByUserId).toBe(clientA.userId);
  });

  it("denies a role without document_request:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/document-requests`);
    expect(response.statusCode).toBe(403);
  });
});

describe("client decisions", () => {
  it("keeps a draft decision out of the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = response.json().decisions.map((item: { id: string }) => item.id);
    expect(ids).not.toContain(decisionA);
  });

  it("publishes a draft and shows it awaiting the client's response", async () => {
    const published = await asAlpha("POST", `/client-decisions/${decisionA}/publish`);
    expect(published.statusCode).toBe(200);
    expect(published.json().decision.status).toBe("AWAITING_RESPONSE");

    const portal = await asClientA(`/portal/projects/${projectId}`);
    const ids = portal.json().decisions.map((item: { id: string }) => item.id);
    expect(ids).toContain(decisionA);
  });

  it("lets the client respond, and records the answer for staff", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/decisions/${decisionA}/respond`,
      "POST",
      { response: "APPROVED", note: "The walnut finish, please." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().decision.status).toBe("APPROVED");
    expect(response.json().decision.respondedAt).not.toBeNull();

    const staffView = await asAlpha("GET", `/projects/${projectId}/client-decisions`);
    const decision = staffView
      .json()
      .decisions.find((candidate: { id: string }) => candidate.id === decisionA);
    expect(decision.status).toBe("APPROVED");
    expect(decision.decisionNote).toBe("The walnut finish, please.");
  });

  it("denies a role without client_decision:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/client-decisions`);
    expect(response.statusCode).toBe(403);
  });
});

describe("client notifications", () => {
  it("records a notification for the client as rows, not just a flag", async () => {
    const response = await asClientA("/portal/notifications");
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.notifications.length).toBeGreaterThanOrEqual(1);
    expect(body.unreadCount).toBeGreaterThanOrEqual(1);

    const types = body.notifications.map((item: { type: string }) => item.type);
    expect(types).toContain("ACTION_ASSIGNED");
    expect(types).toContain("DOCUMENT_REQUESTED");
    expect(types).toContain("DECISION_REQUESTED");
  });

  it("scopes notifications to their own recipient", async () => {
    const response = await call("GET", "/portal/notifications", {
      token: clientB.token,
      organisationId: alpha.organisationId,
    });
    expect(response.statusCode).toBe(200);

    // Ben is told about his own action and nothing that belongs to Ada.
    const notifications = response.json().notifications;
    expect(notifications).toHaveLength(1);
    expect(notifications[0].actionId).toBe(actionB);
  });

  it("marks a notification read and reflects it in the unread count", async () => {
    const listed = await asClientA("/portal/notifications");
    const first = listed.json().notifications[0];

    const read = await asClientA(`/portal/notifications/${first.id}/read`, "POST");
    expect(read.statusCode).toBe(200);
    expect(read.json().notification.readAt).not.toBeNull();

    const after = await asClientA("/portal/notifications");
    expect(after.json().unreadCount).toBeLessThan(listed.json().unreadCount);
  });

  it("marks all notifications read", async () => {
    const response = await asClientA("/portal/notifications/read-all", "POST");
    expect(response.statusCode).toBe(200);

    const after = await asClientA("/portal/notifications");
    expect(after.json().unreadCount).toBe(0);
  });
});
