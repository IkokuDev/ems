import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 5 integration suite: warranties and after-sales defect cases.
 *
 * Proves the promises this phase makes: a project carries a warranty or
 * defects-period record whose status is derived from its dates rather than
 * stored; a client reports a defect against their own authorised unit and it is
 * recorded as client-raised; the organisation classifies and assigns the case,
 * acknowledges it, responds, and resolves it with evidence; the client either
 * confirms the fix or reopens the case; a case cannot be closed until the client
 * has confirmed it; either side can escalate; and warranty and defects-period
 * status are visible through the portal. Cross-tenant rows, cross-client rows,
 * and unpermitted roles are refused, and sensitive actions are audited.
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
let unitId: string;
let warrantyId: string;
let evidenceDocumentId: string;
let defectLifecycle: string;
let defectReopen: string;
let defectOtherClient: string;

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

  alpha = await registerOrganisation("alphap5", `Alpha Phase Five ${RUN}`);
  bravo = await registerOrganisation("bravop5", `Bravo Phase Five ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverbend Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberp5", "MEMBER", "Mo Member");
  clientA = await inviteIntoAlpha("clientap5", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp5", "CLIENT", "Ben Client");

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

  stakeholderA = await createStakeholder("Ada Client", "clientap5", clientA.userId);
  // Ben is a real client with his own stakeholder record, so the "another
  // client's row is hidden" cases prove scoping rather than absence.
  stakeholderB = await createStakeholder("Ben Client", "clientbp5", clientB.userId);

  const building = await asAlpha("POST", `/projects/${projectId}/buildings`, {
    payload: { name: "Block D", status: "COMPLETED" },
  });
  expect(building.statusCode).toBe(201);

  const unit = await asAlpha("POST", `/projects/${projectId}/units`, {
    payload: { name: "D-01", buildingId: building.json().building.id, currency: "NGN" },
  });
  expect(unit.statusCode).toBe(201);
  unitId = unit.json().unit.id;

  // Link Ada to the unit she owns, so a defect she reports lands on it.
  const linked = await asAlpha("PATCH", `/stakeholders/${stakeholderA}`, {
    payload: { unitId },
  });
  expect(linked.statusCode).toBe(200);

  // A defects-liability period that is running today, against Ada's unit.
  const warranty = await asAlpha("POST", `/projects/${projectId}/warranties`, {
    payload: {
      unitId,
      stakeholderId: stakeholderA,
      label: "12-month defects period",
      kind: "COMPREHENSIVE",
      startDate: "2020-01-01",
      endDate: "2030-01-01",
    },
  });
  expect(warranty.statusCode).toBe(201);
  warrantyId = warranty.json().warranty.id;

  // A document the organisation can attach as resolution evidence.
  const document = await asAlpha("POST", `/projects/${projectId}/documents`, {
    payload: { title: "Repair photos", category: "PHOTO" },
  });
  expect(document.statusCode).toBe(201);
  evidenceDocumentId = document.json().document.id;

  const createDefect = async (payload: object) => {
    const response = await asAlpha("POST", `/projects/${projectId}/defects`, { payload });
    expect(response.statusCode).toBe(201);
    expect(response.json().defect.status).toBe("REPORTED");
    return response.json().defect.id as string;
  };

  defectLifecycle = await createDefect({
    unitId,
    stakeholderId: stakeholderA,
    warrantyId,
    title: "Kitchen extractor fan not working",
    description: "The extractor fan trips the circuit whenever it is switched on.",
    location: "Kitchen",
    category: "MEP",
    severity: "HIGH",
  });

  defectReopen = await createDefect({
    unitId,
    stakeholderId: stakeholderA,
    title: "Bedroom window draught",
    location: "Master bedroom",
    category: "DOORS_WINDOWS",
    severity: "MEDIUM",
  });

  defectOtherClient = await createDefect({
    unitId,
    stakeholderId: stakeholderB,
    title: "Bathroom leak",
    location: "Guest bathroom",
    category: "PLUMBING",
    severity: "URGENT",
  });
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("warranty cover", () => {
  it("derives a running status from the recorded dates", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/warranties`);
    expect(response.statusCode).toBe(200);

    const warranty = (response.json().warranties as { id: string; status: string }[]).find(
      (entry) => entry.id === warrantyId,
    );
    expect(warranty).toBeDefined();
    expect(warranty?.status).toBe("ACTIVE");
  });

  it("refuses a period that ends before it starts", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/warranties`, {
      payload: {
        unitId,
        label: "Incoherent period",
        kind: "STRUCTURAL",
        startDate: "2030-01-01",
        endDate: "2020-01-01",
      },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("shows the client their warranty cover through the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const warranties = response.json().warranties as { id: string; status: string }[];
    const warranty = warranties.find((entry) => entry.id === warrantyId);
    expect(warranty).toBeDefined();
    expect(warranty?.status).toBe("ACTIVE");
  });

  it("hides another tenant's warranty register", async () => {
    const response = await call("GET", `/projects/${projectId}/warranties`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client defect reporting", () => {
  it("lets a client report a defect against their own authorised unit", async () => {
    const response = await asClientA(`/portal/projects/${projectId}/defects`, "POST", {
      title: "Cracked kitchen tile",
      description: "The tile beside the sink is cracked and lifting.",
      location: "Kitchen",
    });
    expect(response.statusCode).toBe(201);

    const defect = response.json().defect;
    expect(defect.raisedByClient).toBe(true);
    expect(defect.stakeholderId).toBe(stakeholderA);
    expect(defect.unitId).toBe(unitId);
    expect(defect.status).toBe("REPORTED");
  });

  it("hides another client's case behind not-found", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/defects/${defectOtherClient}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("shows each client only their own cases through the portal", async () => {
    const response = await asClientB(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (response.json().defects.items as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(defectOtherClient);
    expect(ids).not.toContain(defectLifecycle);
  });

  it("hides another tenant's defect register", async () => {
    const response = await call("GET", `/projects/${projectId}/defects`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("staff triage", () => {
  it("classifies a reported defect", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/classify`, {
      payload: { category: "PLUMBING", severity: "URGENT" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.category).toBe("PLUMBING");
    expect(response.json().defect.severity).toBe("URGENT");
  });

  it("assigns a defect to a member of the organisation", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/assign`, {
      payload: { assignedToUserId: member.userId },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.assignedToUserId).toBe(member.userId);
  });

  it("refuses to assign a defect to someone outside the organisation", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/assign`, {
      payload: { assignedToUserId: bravo.userId },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("not_a_member");
  });

  it("acknowledges a reported defect", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/acknowledge`);
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("ACKNOWLEDGED");
    expect(response.json().defect.acknowledgedAt).not.toBeNull();
  });

  it("refuses a second acknowledgement", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/acknowledge`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("responds to a case the organisation is working", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/respond`, {
      payload: { responseNote: "An electrician will attend on Monday." },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.responseNote).toBe("An electrician will attend on Monday.");
    expect(response.json().defect.respondedAt).not.toBeNull();
  });

  it("refuses to resolve a case that is not in progress", async () => {
    const response = await asAlpha("POST", `/defects/${defectOtherClient}/resolve`, {
      payload: { resolutionNote: "Nothing to do." },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });
});

describe("resolution and evidence", () => {
  it("refuses evidence that does not belong to the organisation", async () => {
    await asAlpha("POST", `/defects/${defectReopen}/acknowledge`);
    await asAlpha("POST", `/defects/${defectReopen}/respond`, {
      payload: { responseNote: "We will re-seal the frame." },
    });

    const response = await asAlpha("POST", `/defects/${defectReopen}/resolve`, {
      payload: { resolutionNote: "Sealed.", evidenceDocumentId: "doc-not-ours" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("resolves with a resolution note and evidence", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/resolve`, {
      payload: {
        resolutionNote: "Replaced the extractor unit and re-tested the circuit.",
        evidenceDocumentId,
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("RESOLVED");
    expect(response.json().defect.evidenceDocumentId).toBe(evidenceDocumentId);
    expect(response.json().defect.resolvedAt).not.toBeNull();

    const sealed = await asAlpha("POST", `/defects/${defectReopen}/resolve`, {
      payload: {
        resolutionNote: "Re-sealed the bedroom window frame.",
        evidenceDocumentId,
      },
    });
    expect(sealed.statusCode).toBe(200);
    expect(sealed.json().defect.status).toBe("RESOLVED");
  });
});

describe("client confirmation, reopening and closure", () => {
  it("lets the client confirm a resolved fix", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/defects/${defectLifecycle}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("CONFIRMED");
    expect(response.json().defect.confirmedByUserId).toBe(clientA.userId);
    expect(response.json().defect.confirmedAt).not.toBeNull();
  });

  it("refuses to confirm a case that has not been resolved", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/defects/${defectOtherClient}/confirm`,
      "POST",
    );
    // The case belongs to another client, so it is hidden before the guard runs.
    expect(response.statusCode).toBe(404);

    const own = await asClientA(`/portal/projects/${projectId}/defects`, "POST", {
      title: "Hallway light flickering",
      location: "Hallway",
    });
    expect(own.statusCode).toBe(201);

    const refused = await asClientA(
      `/portal/projects/${projectId}/defects/${own.json().defect.id}/confirm`,
      "POST",
    );
    expect(refused.statusCode).toBe(422);
    expect(refused.json().error.code).toBe("domain_rule_violation");
  });

  it("lets the client reopen a confirmed case whose fix was not good enough", async () => {
    const confirmed = await asClientA(
      `/portal/projects/${projectId}/defects/${defectReopen}/confirm`,
      "POST",
    );
    expect(confirmed.statusCode).toBe(200);
    expect(confirmed.json().defect.status).toBe("CONFIRMED");

    const response = await asClientA(
      `/portal/projects/${projectId}/defects/${defectReopen}/reopen`,
      "POST",
      { reopenNote: "The draught has returned with the cold weather." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("REOPENED");
    expect(response.json().defect.reopenedAt).not.toBeNull();
  });

  it("refuses to close a case the client has not confirmed", async () => {
    const response = await asAlpha("POST", `/defects/${defectOtherClient}/close`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("closes a confirmed case", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/close`);
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("CLOSED");
    expect(response.json().defect.closedAt).not.toBeNull();
  });
});

describe("escalation", () => {
  it("lets a client escalate their own case", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/defects/${defectReopen}/escalate`,
      "POST",
      { escalationNote: "This has not been resolved after several visits." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().defect.status).toBe("ESCALATED");
    expect(response.json().defect.escalatedAt).not.toBeNull();
  });

  it("refuses to escalate a closed case", async () => {
    const response = await asAlpha("POST", `/defects/${defectLifecycle}/escalate`, {
      payload: { escalationNote: "Too late." },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another tenant's case from staff actions", async () => {
    const response = await call("POST", `/defects/${defectOtherClient}/acknowledge`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("permissions and audit", () => {
  it("denies a role without defect:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/defects`);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("audits the defect lifecycle", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "defect", entityId: defectLifecycle },
      select: { action: true },
    });
    const actions = events.map((event) => event.action);

    expect(actions).toContain("defect.created");
    expect(actions).toContain("defect.assigned");
    expect(actions).toContain("defect.acknowledged");
    expect(actions).toContain("defect.responded");
    expect(actions).toContain("defect.resolved");
    expect(actions).toContain("defect.confirmed");
    expect(actions).toContain("defect.closed");
  });

  it("audits warranty creation", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "warranty", entityId: warrantyId },
      select: { action: true },
    });
    expect(events.map((event) => event.action)).toContain("warranty.created");
  });
});
