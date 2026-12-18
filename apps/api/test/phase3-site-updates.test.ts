import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: site updates.
 *
 * A site update is a progress note filed against a project. These tests prove
 * the platform rules still hold — a caller can never reach another tenant's
 * notes, and a viewer cannot file one — while the note's own rules (progress is
 * a share of the project, the workforce is a headcount, a location is
 * all-or-nothing) are enforced as domain conflicts and not request-validation
 * failures. Sharing with the client is a distinct action with its own audit
 * trail, so it is exercised through its own endpoint.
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

async function createProject(owner: Registered, name: string): Promise<string> {
  const response = await call("POST", "/projects", {
    token: owner.token,
    organisationId: owner.organisationId,
    payload: { name, type: "RESIDENTIAL", status: "ACTIVE" },
  });

  expect(response.statusCode).toBe(201);
  return response.json().project.id;
}

function updatePayload(overrides: Record<string, unknown> = {}) {
  return {
    updateDate: "2026-01-12",
    title: "Block A slab poured",
    summary: "The second-floor slab was poured and is curing.",
    weather: "CLEAR",
    workforceOnSite: 24,
    progressPercent: 45,
    ...overrides,
  };
}

async function fileSiteUpdate(
  owner: Registered,
  project: string,
  payload: Record<string, unknown>,
) {
  return call("POST", `/projects/${project}/site-updates`, {
    token: owner.token,
    organisationId: owner.organisationId,
    payload,
  });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alpha6", `Alpha Site Updates ${RUN}`);
  bravo = await registerOrganisation("bravo6", `Bravo Site Updates ${RUN}`);

  projectId = await createProject(alpha, "Riverside Estate");

  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email("viewer6"), role: "VIEWER" },
  });
  expect(invitation.statusCode).toBe(201);

  const accepted = await call("POST", "/invitations/accept", {
    payload: { token: invitation.json().acceptToken, name: "Val Viewer", password: PASSWORD },
  });
  expect(accepted.statusCode).toBe(200);

  const acceptedBody = accepted.json();
  viewer = {
    token: acceptedBody.token,
    userId: acceptedBody.user.id,
    organisationId: alpha.organisationId,
  };
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("filing and listing site updates", () => {
  it("files a note, records the author, and lists it against the project", async () => {
    const response = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ sharedWithClient: true }),
    );

    expect(response.statusCode).toBe(201);
    const created = response.json().siteUpdate;
    expect(created.title).toBe("Block A slab poured");
    expect(created.weather).toBe("CLEAR");
    expect(created.workforceOnSite).toBe(24);
    expect(created.progressPercent).toBe(45);
    expect(created.sharedWithClient).toBe(true);
    expect(created.author.id).toBe(alpha.userId);

    const list = await call("GET", `/projects/${projectId}/site-updates`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(list.statusCode).toBe(200);
    expect(list.json().counts.siteUpdates).toBe(1);
    expect(list.json().siteUpdates[0].id).toBe(created.id);
  });

  it("lists the newest note first", async () => {
    const older = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ updateDate: "2025-12-01", title: "Older note" }),
    );
    const newer = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ updateDate: "2026-02-01", title: "Newer note" }),
    );
    expect(older.statusCode).toBe(201);
    expect(newer.statusCode).toBe(201);

    const list = await call("GET", `/projects/${projectId}/site-updates`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });

    const titles = (list.json().siteUpdates as Array<{ title: string }>).map((row) => row.title);
    expect(titles.indexOf("Newer note")).toBeLessThan(titles.indexOf("Older note"));
  });

  it("edits a note in place", async () => {
    const created = await fileSiteUpdate(alpha, projectId, updatePayload({ title: "Editable" }));
    const siteUpdateId = created.json().siteUpdate.id;

    const response = await call("PATCH", `/site-updates/${siteUpdateId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { title: "Edited title", progressPercent: 80 },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().siteUpdate.title).toBe("Edited title");
    expect(response.json().siteUpdate.progressPercent).toBe(80);
  });

  it("shares a note with the client and then hides it again", async () => {
    const created = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ title: "Shareable", sharedWithClient: false }),
    );
    const siteUpdateId = created.json().siteUpdate.id;

    const shared = await call("POST", `/site-updates/${siteUpdateId}/share`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { shared: true },
    });
    expect(shared.statusCode).toBe(200);
    expect(shared.json().siteUpdate.sharedWithClient).toBe(true);

    const hidden = await call("POST", `/site-updates/${siteUpdateId}/share`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { shared: false },
    });
    expect(hidden.statusCode).toBe(200);
    expect(hidden.json().siteUpdate.sharedWithClient).toBe(false);
  });

  it("removes a note so it no longer appears in the list", async () => {
    const created = await fileSiteUpdate(alpha, projectId, updatePayload({ title: "Doomed" }));
    const siteUpdateId = created.json().siteUpdate.id;

    const removed = await call("DELETE", `/site-updates/${siteUpdateId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const after = await call("GET", `/projects/${projectId}/site-updates`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    const ids = (after.json().siteUpdates as Array<{ id: string }>).map((row) => row.id);
    expect(ids).not.toContain(siteUpdateId);
  });
});

describe("note rules", () => {
  it("rejects a note with no title as a request-validation failure", async () => {
    const response = await fileSiteUpdate(alpha, projectId, updatePayload({ title: undefined }));

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("validation_error");
  });

  it("rejects a progress figure outside 0–100 as a domain conflict", async () => {
    const response = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ progressPercent: 150 }),
    );

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("rejects a negative workforce as a domain conflict", async () => {
    const response = await fileSiteUpdate(alpha, projectId, updatePayload({ workforceOnSite: -3 }));

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("rejects a location with only a latitude", async () => {
    const response = await fileSiteUpdate(alpha, projectId, updatePayload({ latitude: 6.5 }));

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("accepts a location with both coordinates", async () => {
    const response = await fileSiteUpdate(
      alpha,
      projectId,
      updatePayload({ title: "Pinned", latitude: 6.4281, longitude: 3.4219 }),
    );

    expect(response.statusCode).toBe(201);
    expect(Number(response.json().siteUpdate.latitude)).toBeCloseTo(6.4281, 4);
    expect(Number(response.json().siteUpdate.longitude)).toBeCloseTo(3.4219, 4);
  });
});

describe("tenant isolation and permission", () => {
  it("does not let another organisation list a project's notes", async () => {
    const response = await call("GET", `/projects/${projectId}/site-updates`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("does not let another organisation edit or remove a note it does not own", async () => {
    const created = await fileSiteUpdate(alpha, projectId, updatePayload({ title: "Owned note" }));
    const siteUpdateId = created.json().siteUpdate.id;

    const edit = await call("PATCH", `/site-updates/${siteUpdateId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { title: "Hijacked" },
    });
    expect(edit.statusCode).toBe(404);

    const remove = await call("DELETE", `/site-updates/${siteUpdateId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(remove.statusCode).toBe(404);
  });

  it("denies a viewer both reading and filing notes", async () => {
    const read = await call("GET", `/projects/${projectId}/site-updates`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(403);
    expect(read.json().error.code).toBe("permission_denied");

    const write = await fileSiteUpdate(viewer, projectId, updatePayload({ title: "Not allowed" }));
    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });
});
