import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: the audit trail.
 *
 * Every write across the platform already records an append-only audit event;
 * this suite proves the read surface that exposes them is correct and safe. A
 * caller sees only their own organisation's history, the trail is filterable and
 * pageable, the actor behind an event is resolved, and the routes that must not
 * touch it — viewers, and anyone unauthenticated — are refused.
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

interface AuditEvent {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; name: string | null; email: string } | null;
}

interface AuditResponse {
  events: AuditEvent[];
  counts: { events: number; total: number };
  page: { limit: number; offset: number };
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

async function readAudit(owner: Registered, query = ""): Promise<AuditResponse> {
  const response = await call("GET", `/audit${query}`, {
    token: owner.token,
    organisationId: owner.organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json() as AuditResponse;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alpha7", `Alpha Activity ${RUN}`);
  bravo = await registerOrganisation("bravo7", `Bravo Activity ${RUN}`);

  const project = await call("POST", "/projects", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email("viewer7"), role: "VIEWER" },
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

describe("reading the activity trail", () => {
  it("returns the organisation's history newest first with the actor resolved", async () => {
    const { events, counts } = await readAudit(alpha);

    expect(counts.total).toBe(events.length);
    expect(counts.total).toBeGreaterThanOrEqual(3);

    const created = events.find(
      (event) => event.action === "project.created" && event.entityId === projectId,
    );
    expect(created).toBeDefined();
    expect(created?.entityType).toBe("project");
    expect(created?.actorUserId).toBe(alpha.userId);
    expect(created?.actor?.id).toBe(alpha.userId);
    expect(created?.actor?.name).toBe("alpha7 Owner");
    expect(created?.metadata?.name).toBe("Riverside Estate");

    const registered = events.find((event) => event.action === "organisation.registered");
    expect(registered?.entityType).toBe("organisation");
    expect(registered?.entityId).toBe(alpha.organisationId);

    const timestamps = events.map((event) => new Date(event.createdAt).getTime());
    const sorted = [...timestamps].sort((a, b) => b - a);
    expect(timestamps).toEqual(sorted);
  });

  it("filters the trail by entity type", async () => {
    const { events, counts } = await readAudit(alpha, "?entityType=project");

    expect(counts.total).toBe(events.length);
    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events.every((event) => event.entityType === "project")).toBe(true);
    expect(events.some((event) => event.entityId === projectId)).toBe(true);
  });

  it("filters the trail by action", async () => {
    const { events, counts } = await readAudit(alpha, "?action=project.created");

    expect(counts.total).toBe(1);
    expect(events).toHaveLength(1);
    expect(events[0]?.entityType).toBe("project");
  });

  it("pages through the trail with a limit and offset", async () => {
    const firstPage = await readAudit(alpha, "?limit=1&offset=0");
    const secondPage = await readAudit(alpha, "?limit=1&offset=1");

    expect(firstPage.events).toHaveLength(1);
    expect(firstPage.counts.events).toBe(1);
    expect(firstPage.counts.total).toBeGreaterThanOrEqual(2);
    expect(firstPage.page).toEqual({ limit: 1, offset: 0 });

    expect(secondPage.events).toHaveLength(1);
    expect(secondPage.events[0]?.id).not.toBe(firstPage.events[0]?.id);
  });

  it("returns an empty page for a filter that matches nothing", async () => {
    const { events, counts } = await readAudit(alpha, "?entityType=nonsense");

    expect(events).toHaveLength(0);
    expect(counts.total).toBe(0);
  });
});

describe("tenant isolation and permission", () => {
  it("never shows another organisation's history", async () => {
    const { events } = await readAudit(bravo);

    expect(events.length).toBeGreaterThanOrEqual(1);
    expect(events.some((event) => event.action === "organisation.registered")).toBe(true);
    expect(events.every((event) => event.entityId !== projectId)).toBe(true);
  });

  it("denies a viewer the activity log", async () => {
    const response = await call("GET", "/audit", {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated request", async () => {
    const response = await call("GET", "/audit", { organisationId: alpha.organisationId });

    expect(response.statusCode).toBe(401);
  });
});
