import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 5 integration suite: the client-relations records.
 *
 * Proves the promise the portal makes for issues, inspections, handover, and
 * the payment ledger: a client reaches only the rows tied to their own
 * relationship, staff reach them through the owning project, and another
 * tenant's record is indistinguishable from "not found".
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
let issueA: string;
let issueB: string;
let inspectionA: string;
let handoverA: string;
let handoverPending: string;
let milestoneId: string;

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

function asClientA(url: string, method: HTTPMethods = "GET") {
  return call(method, url, { token: clientA.token, organisationId: alpha.organisationId });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphac", `Alpha Client Records ${RUN}`);
  bravo = await registerOrganisation("bravoc", `Bravo Client Records ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Marine Drive", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberc", "MEMBER", "Mia Member");
  clientA = await inviteIntoAlpha("clienta", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientb", "CLIENT", "Ben Client");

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

  stakeholderA = await createStakeholder("Ada Client", "clienta", clientA.userId);
  stakeholderB = await createStakeholder("Ben Client", "clientb", clientB.userId);

  // One issue for each client.
  const issueAResponse = await asAlpha("POST", `/projects/${projectId}/issues`, {
    payload: {
      stakeholderId: stakeholderA,
      title: "Add a second parking bay",
      body: "Please price up a second bay for my unit.",
      category: "REQUEST",
    },
  });
  expect(issueAResponse.statusCode).toBe(201);
  issueA = issueAResponse.json().issue.id;

  const issueBResponse = await asAlpha("POST", `/projects/${projectId}/issues`, {
    payload: {
      stakeholderId: stakeholderB,
      title: "Damp patch on the shared wall",
      category: "DEFECT",
    },
  });
  expect(issueBResponse.statusCode).toBe(201);
  issueB = issueBResponse.json().issue.id;

  // An inspection tied to the first client.
  const inspectionResponse = await asAlpha("POST", `/projects/${projectId}/inspections`, {
    payload: {
      stakeholderId: stakeholderA,
      inspectionType: "STRUCTURAL",
      status: "SCHEDULED",
      scheduledFor: new Date().toISOString(),
      inspectorName: "Emeka Chukwu",
      openSnags: 0,
    },
  });
  expect(inspectionResponse.statusCode).toBe(201);
  inspectionA = inspectionResponse.json().inspection.id;

  // Two handover steps tied to the first client.
  const firstStep = await asAlpha("POST", `/projects/${projectId}/handover`, {
    payload: {
      stakeholderId: stakeholderA,
      label: "Sales agreement executed and stamped",
      owner: "Legal & Compliance",
      status: "COMPLETE",
      sequence: 1,
    },
  });
  expect(firstStep.statusCode).toBe(201);
  handoverA = firstStep.json().item.id;

  const secondStep = await asAlpha("POST", `/projects/${projectId}/handover`, {
    payload: {
      stakeholderId: stakeholderA,
      label: "Keys and O&M manual issued",
      owner: "Client Relations",
      status: "PENDING",
      sequence: 2,
    },
  });
  expect(secondStep.statusCode).toBe(201);
  handoverPending = secondStep.json().item.id;

  // The project's payment plan and a settled deposit for the ledger.
  const milestone = await asAlpha("POST", `/projects/${projectId}/payment-milestones`, {
    payload: { name: "Reservation deposit", amount: 5_000_000 },
  });
  expect(milestone.statusCode).toBe(201);
  milestoneId = milestone.json().paymentMilestone.id;

  const payment = await asAlpha("POST", `/projects/${projectId}/payments`, {
    payload: { paymentMilestoneId: milestoneId, amount: 5_000_000, method: "BANK_TRANSFER" },
  });
  expect(payment.statusCode).toBe(201);
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("client issues (staff)", () => {
  it("lists every live issue on the project", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/issues`);
    expect(response.statusCode).toBe(200);

    const issues = response.json().issues;
    expect(issues).toHaveLength(2);
    expect(issues.map((issue: { id: string }) => issue.id).sort()).toEqual([issueA, issueB].sort());
  });

  it("rejects an issue naming a stakeholder who is not on the project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/issues`, {
      payload: {
        stakeholderId: "stk_not_real",
        title: "Unknown stakeholder",
        category: "QUESTION",
      },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("records the organisation's answer and the status it leaves", async () => {
    const response = await asAlpha("POST", `/issues/${issueA}/respond`, {
      payload: {
        response: "Priced as a variation and awaiting your approval.",
        status: "IN_PROGRESS",
      },
    });
    expect(response.statusCode).toBe(200);

    const issue = response.json().issue;
    expect(issue.status).toBe("IN_PROGRESS");
    expect(issue.response).toBe("Priced as a variation and awaiting your approval.");
    expect(issue.respondedAt).not.toBeNull();
  });

  it("denies a role without client:read", async () => {
    const response = await call("GET", `/projects/${projectId}/issues`, {
      token: member.token,
      organisationId: alpha.organisationId,
    });
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("hides another tenant's project", async () => {
    const response = await call("GET", `/projects/${projectId}/issues`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });

  it("hides another tenant's issue behind not-found", async () => {
    const response = await call("PATCH", `/issues/${issueA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { title: "Hijacked title" },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client issues (portal)", () => {
  it("shows a client only their own issue, with the answer", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const issues = response.json().issues;
    expect(issues).toHaveLength(1);
    expect(issues[0].id).toBe(issueA);
    expect(issues[0].response).toBe("Priced as a variation and awaiting your approval.");
  });

  it("never shows another client's issue", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = response.json().issues.map((issue: { id: string }) => issue.id);
    expect(ids).not.toContain(issueB);
  });
});

describe("inspections", () => {
  it("refuses a clean completion that still leaves snags open", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/inspections`, {
      payload: {
        inspectionType: "SNAGGING",
        status: "COMPLETED",
        openSnags: 2,
      },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("records the inspection and shows it to its own client only", async () => {
    const staffView = await asAlpha("GET", `/projects/${projectId}/inspections`);
    expect(staffView.statusCode).toBe(200);
    expect(staffView.json().inspections).toHaveLength(1);

    const portal = await asClientA(`/portal/projects/${projectId}`);
    const inspections = portal.json().inspections;
    expect(inspections).toHaveLength(1);
    expect(inspections[0].id).toBe(inspectionA);
    expect(inspections[0].inspectionType).toBe("STRUCTURAL");
  });

  it("hides another tenant's inspection", async () => {
    const response = await call("PATCH", `/inspections/${inspectionA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { status: "COMPLETED" },
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("handover", () => {
  it("rolls the checklist up for staff", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/handover`);
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.items).toHaveLength(2);
    expect(body.summary.total).toBe(2);
    expect(body.summary.complete).toBe(1);
    expect(body.summary.percentComplete).toBe(50);
  });

  it("advances a step and re-rolls the summary", async () => {
    const response = await asAlpha("PATCH", `/handover-items/${handoverPending}`, {
      payload: { status: "COMPLETE" },
    });
    expect(response.statusCode).toBe(200);

    const after = await asAlpha("GET", `/projects/${projectId}/handover`);
    expect(after.json().summary.complete).toBe(2);
    expect(after.json().summary.percentComplete).toBe(100);

    // Return the step so the portal assertions below stay deterministic.
    const reset = await asAlpha("PATCH", `/handover-items/${handoverPending}`, {
      payload: { status: "PENDING" },
    });
    expect(reset.statusCode).toBe(200);
  });

  it("shows the client their own checklist and its roll-up", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const handover = response.json().handover;
    expect(handover.items).toHaveLength(2);
    expect(handover.summary.total).toBe(2);
    expect(handover.summary.percentComplete).toBe(50);
  });

  it("hides another tenant's handover step", async () => {
    const response = await call("DELETE", `/handover-items/${handoverA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("the payment ledger", () => {
  it("shows the client their project's instalments and receipts", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ledger = response.json().ledger;

    expect(ledger.entries).toHaveLength(1);
    expect(ledger.entries[0]).toMatchObject({
      id: milestoneId,
      label: "Reservation deposit",
      amount: 5_000_000,
      paidAmount: 5_000_000,
      outstanding: 0,
      state: "PAID",
    });
    expect(ledger.scheduledTotal).toBe(5_000_000);
    expect(ledger.received).toBe(5_000_000);
    expect(ledger.outstanding).toBe(0);
  });
});
