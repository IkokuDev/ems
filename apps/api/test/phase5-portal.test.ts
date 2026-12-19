import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 5 integration suite: the client portal projection.
 *
 * Proves the promise the portal makes: a client reaches only the projects they
 * hold a granted, active relationship with, and within a project only the site
 * updates and reports the organisation explicitly shared. A relationship that
 * is not granted, a project the client is not linked to, and another tenant's
 * project are all indistinguishable from "not found".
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
let viewer: Registered;
let client: Registered;
let otherClient: Registered;
let projectId: string;
let otherProjectId: string;
let stakeholderId: string;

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

function asClient(url: string, token = client.token) {
  return call("GET", url, { token, organisationId: alpha.organisationId });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphap", `Alpha Portal ${RUN}`);
  bravo = await registerOrganisation("bravop", `Bravo Portal ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Marine Drive", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const otherProject = await asAlpha("POST", "/projects", {
    payload: { name: "Harbour Ridge", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(otherProject.statusCode).toBe(201);
  otherProjectId = otherProject.json().project.id;

  viewer = await inviteIntoAlpha("viewerp", "VIEWER", "Val Viewer");
  client = await inviteIntoAlpha("clientp", "CLIENT", "Cleo Client");
  otherClient = await inviteIntoAlpha("otherp", "CLIENT", "Ola Other");

  // One shared and one internal site update on the client's project.
  const sharedUpdate = await asAlpha("POST", `/projects/${projectId}/site-updates`, {
    payload: {
      updateDate: new Date().toISOString(),
      title: "Block A reaches ring beam",
      summary: "Concrete poured and cured on schedule.",
      weather: "CLEAR",
      progressPercent: 42,
      sharedWithClient: true,
    },
  });
  expect(sharedUpdate.statusCode).toBe(201);

  const internalUpdate = await asAlpha("POST", `/projects/${projectId}/site-updates`, {
    payload: {
      updateDate: new Date().toISOString(),
      title: "Internal procurement note",
      summary: "Supplier pricing reviewed — internal only.",
      weather: "CLEAR",
      sharedWithClient: false,
    },
  });
  expect(internalUpdate.statusCode).toBe(201);

  // A report that is approved and issued to the client...
  const report = await asAlpha("POST", `/projects/${projectId}/reports`, {
    payload: {
      title: "Monthly progress — period 1",
      kind: "MONTHLY",
      periodLabel: "March 2026",
      summary: "Structure on programme.",
      highlights: ["Ring beam complete"],
      progressPercent: 42,
    },
  });
  expect(report.statusCode).toBe(201);
  const reportId = report.json().report.id;

  const approved = await asAlpha("POST", `/reports/${reportId}/approve`);
  expect(approved.statusCode).toBe(200);

  const shared = await asAlpha("POST", `/reports/${reportId}/share`, {
    payload: { shared: true },
  });
  expect(shared.statusCode).toBe(200);

  // ...and a report left as an internal draft.
  const draft = await asAlpha("POST", `/projects/${projectId}/reports`, {
    payload: {
      title: "Internal cost commentary",
      kind: "MONTHLY",
      periodLabel: "March 2026",
      summary: "Not for issue.",
      highlights: [],
    },
  });
  expect(draft.statusCode).toBe(201);

  // The client's relationship, with portal access granted.
  const stakeholder = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
    payload: {
      name: "Cleo Client",
      email: email("clientp"),
      relationship: "HOMEOWNER",
      notes: "Buyer of unit A1.",
    },
  });
  expect(stakeholder.statusCode).toBe(201);
  stakeholderId = stakeholder.json().stakeholder.id;

  const granted = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
    payload: { userId: client.userId },
  });
  expect(granted.statusCode).toBe(200);
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("the portal project list", () => {
  it("lists only the projects the client is granted", async () => {
    const response = await asClient("/portal/projects");
    expect(response.statusCode).toBe(200);

    const projects = response.json().projects;
    expect(projects).toHaveLength(1);
    expect(projects[0].projectId).toBe(projectId);
    expect(projects[0].relationship).toBe("HOMEOWNER");
  });

  it("returns an empty list for a client with no relationship", async () => {
    const response = await asClient("/portal/projects", otherClient.token);
    expect(response.statusCode).toBe(200);
    expect(response.json().projects).toHaveLength(0);
  });

  it("denies a role without portal:read", async () => {
    const response = await asClient("/portal/projects", viewer.token);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated request", async () => {
    const response = await call("GET", "/portal/projects", {
      organisationId: alpha.organisationId,
    });
    expect(response.statusCode).toBe(401);
  });
});

describe("the portal project view", () => {
  it("shows only the shared site updates and approved, shared reports", async () => {
    const response = await asClient(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.portal.projectId).toBe(projectId);
    expect(body.portal.project.name).toBe("Marine Drive");

    expect(body.siteUpdates).toHaveLength(1);
    expect(body.siteUpdates[0].title).toBe("Block A reaches ring beam");
    expect(body.siteUpdates[0].sharedWithClient).toBe(true);

    expect(body.reports).toHaveLength(1);
    expect(body.reports[0].title).toBe("Monthly progress — period 1");
    expect(body.reports[0].status).toBe("SHARED");
  });

  it("never leaks an internal site update or a draft report", async () => {
    const response = await asClient(`/portal/projects/${projectId}`);
    const body = response.json();

    const titles = [
      ...body.siteUpdates.map((u: { title: string }) => u.title),
      ...body.reports.map((r: { title: string }) => r.title),
    ];
    expect(titles).not.toContain("Internal procurement note");
    expect(titles).not.toContain("Internal cost commentary");
  });

  it("returns 404 for a project the client is not linked to", async () => {
    const response = await asClient(`/portal/projects/${otherProjectId}`);
    expect(response.statusCode).toBe(404);
    expect(response.json().error.code).toBe("not_found");
  });

  it("returns 404 for another tenant's project", async () => {
    const response = await call("GET", `/portal/projects/${projectId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });

  it("returns 404 once access is withdrawn", async () => {
    const revoked = await asAlpha("DELETE", `/stakeholders/${stakeholderId}/access`);
    expect(revoked.statusCode).toBe(200);

    const denied = await asClient(`/portal/projects/${projectId}`);
    expect(denied.statusCode).toBe(404);

    const empty = await asClient("/portal/projects");
    expect(empty.json().projects).toHaveLength(0);

    // Regrant so later assertions (if any) and cleanup stay coherent.
    const regranted = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
      payload: { userId: client.userId },
    });
    expect(regranted.statusCode).toBe(200);
  });
});
