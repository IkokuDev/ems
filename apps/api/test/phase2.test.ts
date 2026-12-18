import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 2 integration suite.
 *
 * These tests run against a real database and exercise the API the way the web
 * application does. Beyond the happy path they assert the two rules that
 * matter most: a caller can never reach another organisation's data, and the
 * permissions in `@ems/domain` are enforced by the server, not merely hidden in
 * the UI.
 */

const RUN = Date.now().toString(36);
const PASSWORD = "correct-horse-battery-staple";

const email = (label: string): string => `${label}-${RUN}@ems-test.example`;

interface Registered {
  token: string;
  userId: string;
  organisationId: string;
  organisationSlug: string;
}

interface CallOptions {
  token?: string;
  organisationId?: string;
  payload?: object;
}

let app: FastifyInstance;
let orgAlpha: Registered;
let orgBravo: Registered;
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
    organisationSlug: body.organisations[0].slug,
  };
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  orgAlpha = await registerOrganisation("alpha", `Alpha Estates ${RUN}`);
  orgBravo = await registerOrganisation("bravo", `Bravo Developments ${RUN}`);

  const project = await call("POST", "/projects", {
    token: orgAlpha.token,
    organisationId: orgAlpha.organisationId,
    payload: {
      name: "Marine Drive Estate",
      type: "RESIDENTIAL",
      status: "ACTIVE",
      health: "ON_TRACK",
      city: "Lagos",
      region: "Lagos State",
      country: "Nigeria",
      latitude: 6.45,
      longitude: 3.39,
      budgetAmount: 150_000_000,
      startDate: "2026-01-15",
    },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const invitation = await call("POST", "/invitations", {
    token: orgAlpha.token,
    organisationId: orgAlpha.organisationId,
    payload: { email: email("viewer"), role: "VIEWER" },
  });
  expect(invitation.statusCode).toBe(201);

  const accepted = await call("POST", "/invitations/accept", {
    payload: {
      token: invitation.json().acceptToken,
      name: "Vera Viewer",
      password: PASSWORD,
    },
  });
  expect(accepted.statusCode).toBe(200);

  const acceptedBody = accepted.json();
  viewer = {
    token: acceptedBody.token,
    userId: acceptedBody.user.id,
    organisationId: orgAlpha.organisationId,
    organisationSlug: orgAlpha.organisationSlug,
  };
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("authentication", () => {
  it("describes the caller and their organisations", async () => {
    const response = await call("GET", "/auth/me", { token: orgAlpha.token });
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.user.email).toBe(email("alpha"));
    expect(body.organisations).toHaveLength(1);
    expect(body.organisations[0].role).toBe("OWNER");
    expect(body.organisations[0].permissions).toContain("organisation:update");
  });

  it("rejects an unauthenticated request", async () => {
    const response = await call("GET", "/projects", { organisationId: orgAlpha.organisationId });
    expect(response.statusCode).toBe(401);
    expect(response.json().error.code).toBe("unauthenticated");
  });

  it("signs in with the right password and refuses the wrong one", async () => {
    const wrong = await call("POST", "/auth/login", {
      payload: { email: email("alpha"), password: "not-the-password" },
    });
    expect(wrong.statusCode).toBe(401);

    const right = await call("POST", "/auth/login", {
      payload: { email: email("alpha"), password: PASSWORD },
    });
    expect(right.statusCode).toBe(200);
    expect(right.json().token.length).toBeGreaterThan(0);
  });

  it("will not register the same email twice", async () => {
    const response = await call("POST", "/auth/register", {
      payload: {
        name: "Duplicate",
        email: email("alpha"),
        password: PASSWORD,
        organisationName: `Duplicate ${RUN}`,
      },
    });

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("email_in_use");
  });

  it("gives a new member access through an invitation", async () => {
    const response = await call("GET", "/auth/me", { token: viewer.token });
    expect(response.statusCode).toBe(200);

    const body = response.json();
    expect(body.organisations[0].organisationId).toBe(orgAlpha.organisationId);
    expect(body.organisations[0].role).toBe("VIEWER");
  });
});

describe("tenant isolation", () => {
  it("refuses a request for an organisation the caller does not belong to", async () => {
    const response = await call("GET", "/projects", {
      token: orgAlpha.token,
      organisationId: orgBravo.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("tenant_isolation");
  });

  it("does not leak another organisation's project through its id", async () => {
    const response = await call("GET", `/projects/${projectId}`, {
      token: orgBravo.token,
      organisationId: orgBravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("scopes the portfolio listing to the caller's organisation", async () => {
    const response = await call("GET", "/projects", {
      token: orgBravo.token,
      organisationId: orgBravo.organisationId,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().projects).toHaveLength(0);
  });

  it("will not put another organisation's user on a project team", async () => {
    const response = await call("POST", `/projects/${projectId}/team`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { userId: orgBravo.userId, projectRole: "CONSULTANT" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("not_a_member");
  });
});

describe("authorisation", () => {
  it("denies actions the viewer's role does not permit", async () => {
    const create = await call("POST", "/projects", {
      token: viewer.token,
      organisationId: orgAlpha.organisationId,
      payload: { name: "Forbidden Project" },
    });
    expect(create.statusCode).toBe(403);
    expect(create.json().error.code).toBe("permission_denied");

    const invite = await call("POST", "/invitations", {
      token: viewer.token,
      organisationId: orgAlpha.organisationId,
      payload: { email: email("nobody"), role: "MEMBER" },
    });
    expect(invite.statusCode).toBe(403);
  });

  it("lets a viewer read projects", async () => {
    const response = await call("GET", `/projects/${projectId}`, {
      token: viewer.token,
      organisationId: orgAlpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().project.name).toBe("Marine Drive Estate");
  });

  it("keeps at least one owner in the organisation", async () => {
    const members = await call("GET", "/members", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });

    const owner = members
      .json()
      .members.find((member: { role: string }) => member.role === "OWNER");

    const response = await call("PATCH", `/members/${owner.id}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { role: "ADMIN" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });
});

describe("project rules", () => {
  it("rejects a location with only one coordinate", async () => {
    const response = await call("POST", "/projects", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { name: "Half A Point", latitude: 6.5 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toContain("latitude");
  });

  it("rejects a completion date before the start date", async () => {
    const response = await call("POST", "/projects", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: {
        name: "Backwards Build",
        startDate: "2026-06-01",
        targetCompletionDate: "2026-01-01",
      },
    });

    expect(response.statusCode).toBe(422);
  });

  it("updates a project's location", async () => {
    const response = await call("PATCH", `/projects/${projectId}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: {
        addressLine: "12 Marine Drive",
        city: "Lagos",
        latitude: 6.4281,
        longitude: 3.4219,
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().project.addressLine).toBe("12 Marine Drive");
  });

  it("refuses to clear one coordinate while the other remains", async () => {
    // The project already carries both coordinates, so clearing a single one
    // must be refused rather than silently persisted.
    const response = await call("PATCH", `/projects/${projectId}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { longitude: null },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.message).toContain("latitude");
  });

  it("frees an archived project's slug for reuse without duplicating it", async () => {
    const created = await call("POST", "/projects", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { name: "Temporary Works" },
    });
    expect(created.statusCode).toBe(201);
    const temporaryId = created.json().project.id;
    expect(created.json().project.slug).toBe("temporary-works");

    const archived = await call("DELETE", `/projects/${temporaryId}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    expect(archived.statusCode).toBe(204);

    const archivedLookup = await call("GET", `/projects/${temporaryId}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    expect(archivedLookup.statusCode).toBe(404);

    const recreated = await call("POST", "/projects", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { name: "Temporary Works" },
    });
    expect(recreated.statusCode).toBe(201);
    expect(recreated.json().project.slug).toBe("temporary-works");

    const listing = await call("GET", "/projects", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    const matching = listing
      .json()
      .projects.filter((project: { name: string }) => project.name === "Temporary Works");
    expect(matching).toHaveLength(1);
  });
});

describe("project teams", () => {
  it("assigns, lists, and removes a team member", async () => {
    const assigned = await call("POST", `/projects/${projectId}/team`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { userId: viewer.userId, projectRole: "SITE_SUPERVISOR", isPrimary: true },
    });
    expect(assigned.statusCode).toBe(201);
    const membershipId = assigned.json().member.id;

    const team = await call("GET", `/projects/${projectId}/team`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    expect(team.statusCode).toBe(200);
    expect(team.json().members.map((member: { id: string }) => member.id)).toContain(membershipId);

    const removed = await call("DELETE", `/projects/${projectId}/team/${membershipId}`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const afterRemoval = await call("GET", `/projects/${projectId}/team`, {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });
    expect(afterRemoval.json().members).toHaveLength(0);
  });
});

describe("staff directory and invitations", () => {
  it("lists members and their roles", async () => {
    const response = await call("GET", "/members", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    const roles = response.json().members.map((member: { role: string }) => member.role);
    expect(roles).toContain("OWNER");
    expect(roles).toContain("VIEWER");
    expect(response.json().assignableRoles).toContain("MANAGER");
  });

  it("never exposes an invitation token hash", async () => {
    const response = await call("GET", "/invitations", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    for (const invitation of response.json().invitations) {
      expect(invitation.tokenHash).toBeUndefined();
      expect(typeof invitation.acceptToken).toBe("undefined");
    }
  });

  it("blocks a second invitation for the same address", async () => {
    const first = await call("POST", "/invitations", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { email: email("pending"), role: "MEMBER" },
    });
    expect(first.statusCode).toBe(201);

    const second = await call("POST", "/invitations", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { email: email("pending"), role: "MEMBER" },
    });
    expect(second.statusCode).toBe(409);
    expect(second.json().error.code).toBe("invitation_pending");
  });

  it("refuses to invite an owner", async () => {
    const response = await call("POST", "/invitations", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: { email: email("wouldbeowner"), role: "OWNER" },
    });

    expect(response.statusCode).toBe(422);
  });
});

describe("organisation settings", () => {
  it("updates the organisation profile", async () => {
    const response = await call("PATCH", "/organisations/current", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
      payload: {
        description: "Residential developer in Lagos.",
        city: "Lagos",
        country: "Nigeria",
      },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().organisation.city).toBe("Lagos");
  });

  it("reports organisation counts", async () => {
    const response = await call("GET", "/organisations/current", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.counts.members).toBeGreaterThanOrEqual(2);
    expect(body.counts.owners).toBe(1);
    expect(body.viewerRole).toBe("OWNER");
  });
});

describe("portfolio dashboard", () => {
  it("summarises projects, budget, and risk", async () => {
    const response = await call("GET", "/portfolio/summary", {
      token: orgAlpha.token,
      organisationId: orgAlpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    const body = response.json();

    expect(body.summary.totalProjects).toBeGreaterThanOrEqual(1);
    expect(body.summary.openProjects).toBeGreaterThanOrEqual(1);
    expect(body.summary.totalBudget).toBeGreaterThanOrEqual(150_000_000);
    expect(body.summary.currency).toBe("NGN");
    expect(body.summary.byStatus.PLANNING + body.summary.byStatus.ACTIVE).toBeGreaterThanOrEqual(1);
    expect(body.memberCount).toBeGreaterThanOrEqual(2);
  });
});
