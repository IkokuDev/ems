import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: the delivery structure.
 *
 * Phases, buildings, units, and assets hang off a project, which carries the
 * organisation. These tests prove that the structure obeys the same two rules
 * as everything else — a caller can never reach another tenant's records, and
 * a reference can never point across projects — while the project permission
 * governs the whole tree.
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
let otherProjectId: string;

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

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alpha3", `Alpha Structure ${RUN}`);
  bravo = await registerOrganisation("bravo3", `Bravo Structure ${RUN}`);

  projectId = await createProject(alpha, "Harbour View Estate");
  otherProjectId = await createProject(alpha, "Second Site");

  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email("viewer3"), role: "VIEWER" },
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

describe("project phases", () => {
  it("creates, lists, updates, and removes a phase", async () => {
    const created = await call("POST", `/projects/${projectId}/phases`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Enabling works",
        code: "P0",
        sequence: 1,
        status: "COMPLETED",
        startDate: "2026-01-01",
        targetCompletionDate: "2026-03-31",
        actualCompletionDate: "2026-04-10",
      },
    });
    expect(created.statusCode).toBe(201);
    const phaseId = created.json().phase.id;
    expect(created.json().phase.status).toBe("COMPLETED");

    const structure = await call("GET", `/projects/${projectId}/structure`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(structure.statusCode).toBe(200);
    expect(structure.json().counts.phases).toBe(1);
    expect(structure.json().structure.phases[0].id).toBe(phaseId);

    const updated = await call("PATCH", `/phases/${phaseId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { status: "IN_PROGRESS", sequence: 2 },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().phase.status).toBe("IN_PROGRESS");

    const removed = await call("DELETE", `/phases/${phaseId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const after = await call("GET", `/projects/${projectId}/structure`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(after.json().counts.phases).toBe(0);
  });

  it("rejects a schedule that finishes before it starts", async () => {
    const response = await call("POST", `/projects/${projectId}/phases`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Backwards phase",
        startDate: "2026-06-01",
        targetCompletionDate: "2026-01-01",
      },
    });

    expect(response.statusCode).toBe(422);
  });
});

describe("buildings, units, and assets", () => {
  let phaseId: string;
  let buildingId: string;
  let unitId: string;

  it("builds a phase, a building, a unit, and an asset", async () => {
    const phase = await call("POST", `/projects/${projectId}/phases`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Phase 1", code: "P1", sequence: 1, status: "IN_PROGRESS" },
    });
    expect(phase.statusCode).toBe(201);
    phaseId = phase.json().phase.id;

    const building = await call("POST", `/projects/${projectId}/buildings`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Block A",
        code: "A",
        floors: 4,
        status: "UNDER_CONSTRUCTION",
        projectPhaseId: phaseId,
      },
    });
    expect(building.statusCode).toBe(201);
    buildingId = building.json().building.id;
    expect(building.json().building.phase.id).toBe(phaseId);

    const unit = await call("POST", `/projects/${projectId}/units`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        buildingId,
        name: "A-01",
        unitType: "APARTMENT",
        status: "AVAILABLE",
        bedrooms: 3,
        bathrooms: 3,
        floorArea: 165.5,
        priceAmount: 145_000_000,
      },
    });
    expect(unit.statusCode).toBe(201);
    unitId = unit.json().unit.id;
    // The organisation's currency is applied when the caller omits one.
    expect(unit.json().unit.currency).toBe("NGN");

    const asset = await call("POST", `/projects/${projectId}/assets`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Passenger lift",
        category: "MECHANICAL",
        status: "INSTALLED",
        quantity: 2,
        valueAmount: 72_000_000,
        buildingId,
        unitId,
      },
    });
    expect(asset.statusCode).toBe(201);
    expect(asset.json().asset.unit.id).toBe(unitId);

    const structure = await call("GET", `/projects/${projectId}/structure`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(structure.json().counts).toEqual({ phases: 1, buildings: 1, units: 1, assets: 1 });
  });

  it("refuses a building that points at another project's phase", async () => {
    const foreignPhase = await call("POST", `/projects/${otherProjectId}/phases`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Other phase" },
    });
    expect(foreignPhase.statusCode).toBe(201);

    const response = await call("POST", `/projects/${projectId}/buildings`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Mismatched", projectPhaseId: foreignPhase.json().phase.id },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses a unit that points at another project's building", async () => {
    const foreignBuilding = await call("POST", `/projects/${otherProjectId}/buildings`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Foreign block" },
    });
    expect(foreignBuilding.statusCode).toBe(201);

    const response = await call("POST", `/projects/${projectId}/units`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { buildingId: foreignBuilding.json().building.id, name: "X-01" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses a unit with an impossible floor area", async () => {
    const response = await call("PATCH", `/units/${unitId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { floorArea: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses an asset whose quantity is below one", async () => {
    const response = await call("POST", `/projects/${projectId}/assets`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Impossible asset", quantity: 0 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("keeps an unchanged unit field when a patch omits it", async () => {
    const response = await call("PATCH", `/units/${unitId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { status: "RESERVED" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().unit.status).toBe("RESERVED");
    expect(Number(response.json().unit.priceAmount)).toBe(145_000_000);
  });

  it("soft-deletes a building and hides it from the structure", async () => {
    const removed = await call("DELETE", `/buildings/${buildingId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const structure = await call("GET", `/projects/${projectId}/structure`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(structure.json().counts.buildings).toBe(0);
    // The building's units are scoped through the building, so they disappear too.
    expect(structure.json().counts.units).toBe(0);
  });
});

describe("tenant isolation and permission", () => {
  it("does not expose one organisation's structure to another", async () => {
    const response = await call("GET", `/projects/${projectId}/structure`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("will not let another organisation change a phase it does not own", async () => {
    const created = await call("POST", `/projects/${projectId}/phases`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Owned phase" },
    });
    expect(created.statusCode).toBe(201);

    const response = await call("PATCH", `/phases/${created.json().phase.id}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hijacked" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("lets a viewer read the structure but not change it", async () => {
    const read = await call("GET", `/projects/${projectId}/structure`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(200);

    const write = await call("POST", `/projects/${projectId}/phases`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: { name: "Viewer phase" },
    });
    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });
});
