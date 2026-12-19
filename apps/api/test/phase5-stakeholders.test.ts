import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 5 integration suite: stakeholder relationships and the grant of portal
 * access.
 *
 * Proves the client-register rules the platform promises: a stakeholder is a
 * first-class relationship owned by the organisation and scoped through a
 * project; the register is readable across the organisation and per project;
 * creating, editing, removing, and granting or revoking portal access all need
 * the manage permission; access is a separate, explicit grant linking a user
 * account; and no relationship can be reached from another organisation.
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

interface Stakeholder {
  id: string;
  organisationId: string;
  projectId: string;
  unitId: string | null;
  userId: string | null;
  name: string;
  email: string;
  phone: string | null;
  relationship: string;
  notes: string | null;
  accessGrantedAt: string | null;
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let client: Registered;
let projectId: string;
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

/** Invite someone into alpha and accept on their behalf, returning their session. */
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

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphac", `Alpha Clients ${RUN}`);
  bravo = await registerOrganisation("bravoc", `Bravo Clients ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Marine Drive", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  viewer = await inviteIntoAlpha("viewerc", "VIEWER", "Val Viewer");
  client = await inviteIntoAlpha("clientc", "CLIENT", "Cleo Client");
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("the client register", () => {
  it("starts empty for a fresh organisation", async () => {
    const response = await asAlpha("GET", "/stakeholders");
    expect(response.statusCode).toBe(200);
    expect(response.json().stakeholders).toHaveLength(0);
  });

  it("records a stakeholder against a project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: {
        name: "  Ada   Lovelace ",
        email: "Ada.Lovelace@Example.com",
        phone: "+234 800 000 0000",
        relationship: "HOMEOWNER",
        notes: "Bought unit A1.",
      },
    });

    expect(response.statusCode).toBe(201);
    const stakeholder = response.json().stakeholder as Stakeholder;
    stakeholderId = stakeholder.id;

    expect(stakeholder.organisationId).toBe(alpha.organisationId);
    expect(stakeholder.projectId).toBe(projectId);
    expect(stakeholder.name).toBe("Ada Lovelace");
    expect(stakeholder.email).toBe("ada.lovelace@example.com");
    expect(stakeholder.relationship).toBe("HOMEOWNER");
    expect(stakeholder.userId).toBeNull();
    expect(stakeholder.accessGrantedAt).toBeNull();
  });

  it("rejects an unknown relationship", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: { name: "Bad Actor", email: email("bada"), relationship: "TENANT" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("validation_error");
  });

  it("rejects a unit that does not belong to the project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: {
        name: "Ghost Owner",
        email: email("ghosta"),
        relationship: "INVESTOR",
        unitId: "unit_does_not_exist",
      },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("lists the stakeholder across the organisation and by project", async () => {
    const orgWide = await asAlpha("GET", "/stakeholders");
    expect(orgWide.statusCode).toBe(200);
    expect(orgWide.json().stakeholders.some((s: Stakeholder) => s.id === stakeholderId)).toBe(true);

    const scoped = await asAlpha("GET", `/stakeholders?projectId=${projectId}`);
    expect(scoped.statusCode).toBe(200);
    expect(scoped.json().stakeholders).toHaveLength(1);

    const byProject = await asAlpha("GET", `/projects/${projectId}/stakeholders`);
    expect(byProject.statusCode).toBe(200);
    expect(byProject.json().stakeholders[0].id).toBe(stakeholderId);
  });

  it("edits the relationship", async () => {
    const response = await asAlpha("PATCH", `/stakeholders/${stakeholderId}`, {
      payload: { relationship: "OFF_PLAN_BUYER", phone: null },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().stakeholder.relationship).toBe("OFF_PLAN_BUYER");
    expect(response.json().stakeholder.phone).toBeNull();
  });
});

describe("portal access is an explicit grant", () => {
  it("refuses to grant access to someone who is not a member", async () => {
    const response = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
      payload: { userId: "user_does_not_exist" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("links the client's account and stamps the grant", async () => {
    const response = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
      payload: { userId: client.userId },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().stakeholder.userId).toBe(client.userId);
    expect(response.json().stakeholder.accessGrantedAt).not.toBeNull();
  });

  it("withdraws access while keeping the relationship", async () => {
    const response = await asAlpha("DELETE", `/stakeholders/${stakeholderId}/access`);
    expect(response.statusCode).toBe(200);
    expect(response.json().stakeholder.userId).toBeNull();
    expect(response.json().stakeholder.accessGrantedAt).toBeNull();

    const stillListed = await asAlpha("GET", "/stakeholders");
    expect(stillListed.json().stakeholders.some((s: Stakeholder) => s.id === stakeholderId)).toBe(
      true,
    );
  });
});

describe("audit trail", () => {
  it("records the register changes", async () => {
    const response = await asAlpha("GET", "/audit?entityType=stakeholder");
    expect(response.statusCode).toBe(200);

    const actions = response.json().events.map((event: { action: string }) => event.action);
    expect(actions).toContain("stakeholder.created");
    expect(actions).toContain("stakeholder.updated");
    expect(actions).toContain("stakeholder.access_granted");
    expect(actions).toContain("stakeholder.access_revoked");
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's register to another", async () => {
    const response = await call("GET", "/stakeholders", {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().stakeholders).toHaveLength(0);
  });

  it("returns 404 when another organisation reads the project's register", async () => {
    const response = await call("GET", `/projects/${projectId}/stakeholders`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation edits a stakeholder by id", async () => {
    const response = await call("PATCH", `/stakeholders/${stakeholderId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hostile Rename" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer the register entirely", async () => {
    const read = await call("GET", "/stakeholders", {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(403);
    expect(read.json().error.code).toBe("permission_denied");

    const write = await call("POST", `/projects/${projectId}/stakeholders`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: { name: "Viewer Client", email: email("viewerclient"), relationship: "OTHER" },
    });
    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", `/projects/${projectId}/stakeholders`, {
      organisationId: alpha.organisationId,
      payload: { name: "Anonymous", email: email("anonc"), relationship: "OTHER" },
    });

    expect(response.statusCode).toBe(401);
  });

  it("removes a stakeholder", async () => {
    const removed = await asAlpha("DELETE", `/stakeholders/${stakeholderId}`);
    expect(removed.statusCode).toBe(204);

    const gone = await asAlpha("GET", "/stakeholders");
    expect(gone.json().stakeholders.some((s: Stakeholder) => s.id === stakeholderId)).toBe(false);
  });
});
