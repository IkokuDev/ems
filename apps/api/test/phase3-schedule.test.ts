import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: the delivery schedule.
 *
 * Milestones and tasks hang off a project, which carries the organisation. These
 * tests prove the schedule obeys the same two rules as the rest of the platform —
 * a caller can never reach another tenant's records, and a reference can never
 * point across projects — while the milestone weighting, task progress, and task
 * dates are enforced as domain rules (422) rather than request-validation
 * failures (400).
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
let phaseId: string;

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

async function createPhase(owner: Registered, project: string, name: string): Promise<string> {
  const response = await call("POST", `/projects/${project}/phases`, {
    token: owner.token,
    organisationId: owner.organisationId,
    payload: { name },
  });

  expect(response.statusCode).toBe(201);
  return response.json().phase.id;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alpha4", `Alpha Schedule ${RUN}`);
  bravo = await registerOrganisation("bravo4", `Bravo Schedule ${RUN}`);

  projectId = await createProject(alpha, "Riverbend Estate");
  otherProjectId = await createProject(alpha, "Other Site");
  phaseId = await createPhase(alpha, projectId, "Phase 1");

  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email("viewer4"), role: "VIEWER" },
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

describe("milestones", () => {
  it("creates, lists, updates, and removes a milestone", async () => {
    const created = await call("POST", `/projects/${projectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Block A tops out",
        status: "IN_PROGRESS",
        plannedDate: "2026-06-30",
        weightPercent: 20,
        sequence: 1,
        projectPhaseId: phaseId,
      },
    });
    expect(created.statusCode).toBe(201);
    const milestoneId = created.json().milestone.id;
    expect(created.json().milestone.status).toBe("IN_PROGRESS");
    expect(created.json().milestone.phase.id).toBe(phaseId);

    const schedule = await call("GET", `/projects/${projectId}/schedule`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(schedule.statusCode).toBe(200);
    expect(schedule.json().counts.milestones).toBe(1);
    expect(schedule.json().schedule.milestones[0].id).toBe(milestoneId);

    const updated = await call("PATCH", `/milestones/${milestoneId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { status: "COMPLETE", actualDate: "2026-07-15" },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().milestone.status).toBe("COMPLETE");

    const removed = await call("DELETE", `/milestones/${milestoneId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const after = await call("GET", `/projects/${projectId}/schedule`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(after.json().counts.milestones).toBe(0);
  });

  it("refuses a milestone that points at another project's phase", async () => {
    const foreignPhase = await createPhase(alpha, otherProjectId, "Foreign phase");

    const response = await call("POST", `/projects/${projectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Mismatched milestone", projectPhaseId: foreignPhase },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses a milestone weight outside zero to one hundred", async () => {
    const response = await call("POST", `/projects/${projectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Overweight milestone", weightPercent: 150 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });
});

describe("tasks", () => {
  let milestoneId: string;
  let taskId: string;

  beforeAll(async () => {
    const milestone = await call("POST", `/projects/${projectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Phase 1 complete", projectPhaseId: phaseId },
    });
    expect(milestone.statusCode).toBe(201);
    milestoneId = milestone.json().milestone.id;
  });

  it("creates, lists, updates, and removes a task", async () => {
    const created = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Install roof trusses",
        status: "IN_PROGRESS",
        priority: "HIGH",
        progressPercent: 40,
        plannedStart: "2026-04-01",
        plannedEnd: "2026-06-30",
        projectPhaseId: phaseId,
        milestoneId,
      },
    });
    expect(created.statusCode).toBe(201);
    taskId = created.json().task.id;
    expect(created.json().task.milestone.id).toBe(milestoneId);
    expect(created.json().task.phase.id).toBe(phaseId);

    const schedule = await call("GET", `/projects/${projectId}/schedule`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(schedule.json().counts.tasks).toBe(1);

    const updated = await call("PATCH", `/tasks/${taskId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { status: "DONE", progressPercent: 100 },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().task.progressPercent).toBe(100);

    const removed = await call("DELETE", `/tasks/${taskId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const after = await call("GET", `/projects/${projectId}/schedule`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(after.json().counts.tasks).toBe(0);
  });

  it("refuses a task that points at another project's milestone", async () => {
    const foreignMilestone = await call("POST", `/projects/${otherProjectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Foreign milestone" },
    });
    expect(foreignMilestone.statusCode).toBe(201);

    const response = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Mismatched task", milestoneId: foreignMilestone.json().milestone.id },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses an assignee who is not a member of the organisation", async () => {
    const response = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Outsourced task", assigneeUserId: bravo.userId },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("not_a_member");
  });

  it("accepts an assignee who is a member of the organisation", async () => {
    const response = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Assigned task", assigneeUserId: viewer.userId },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().task.assignee.id).toBe(viewer.userId);
  });

  it("refuses task progress outside zero to one hundred", async () => {
    const response = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Over-progressed task", progressPercent: 120 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a task whose planned end is before its planned start", async () => {
    const response = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Backwards task",
        plannedStart: "2026-06-01",
        plannedEnd: "2026-01-01",
      },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("keeps an unchanged task field when a patch omits it", async () => {
    const created = await call("POST", `/projects/${projectId}/tasks`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: {
        name: "Priced task",
        priority: "CRITICAL",
        plannedStart: "2026-04-01",
        plannedEnd: "2026-06-30",
      },
    });
    expect(created.statusCode).toBe(201);

    const response = await call("PATCH", `/tasks/${created.json().task.id}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { status: "BLOCKED" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().task.status).toBe("BLOCKED");
    expect(response.json().task.priority).toBe("CRITICAL");
    expect(response.json().task.plannedEnd).not.toBeNull();
  });
});

describe("tenant isolation and permission", () => {
  it("does not expose one organisation's schedule to another", async () => {
    const response = await call("GET", `/projects/${projectId}/schedule`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("will not let another organisation change a milestone it does not own", async () => {
    const created = await call("POST", `/projects/${projectId}/milestones`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
      payload: { name: "Owned milestone" },
    });
    expect(created.statusCode).toBe(201);

    const response = await call("PATCH", `/milestones/${created.json().milestone.id}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hijacked" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("lets a viewer read the schedule but not change it", async () => {
    const read = await call("GET", `/projects/${projectId}/schedule`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(200);

    const write = await call("POST", `/projects/${projectId}/milestones`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: { name: "Viewer milestone" },
    });
    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });
});
