import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: task dependencies and deadlines.
 *
 * A dependency is a finish-to-start link between two tasks in the same project.
 * These tests prove the two platform rules still hold — a caller can never
 * reach another tenant's tasks, and a viewer can read but not change — while the
 * graph rules (no self-link, no cross-project link, no cycle, no duplicate) are
 * enforced as domain conflicts rather than request-validation failures. The
 * deadline state is derived on read, so it is asserted from the schedule
 * response rather than stored.
 */

const RUN = Date.now().toString(36);
const PASSWORD = "correct-horse-battery-staple";

const email = (label: string): string => `${label}-${RUN}@ems-test.example`;

/** An ISO `yyyy-mm-dd` date a whole number of days from today. */
const daysFromNow = (days: number): string => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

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

async function createTask(
  owner: Registered,
  project: string,
  payload: Record<string, unknown>,
): Promise<string> {
  const response = await call("POST", `/projects/${project}/tasks`, {
    token: owner.token,
    organisationId: owner.organisationId,
    payload,
  });

  expect(response.statusCode).toBe(201);
  return response.json().task.id;
}

async function addDependency(
  owner: Registered,
  taskId: string,
  dependsOnTaskId: string,
  organisationId = owner.organisationId,
) {
  return call("POST", `/tasks/${taskId}/dependencies`, {
    token: owner.token,
    organisationId,
    payload: { dependsOnTaskId },
  });
}

async function readSchedule(owner: Registered, organisationId = owner.organisationId) {
  const response = await call("GET", `/projects/${projectId}/schedule`, {
    token: owner.token,
    organisationId,
  });

  expect(response.statusCode).toBe(200);
  return response.json().schedule.tasks as Array<{
    id: string;
    name: string;
    dependencies: Array<{ dependsOnTaskId: string; dependsOnTask: { status: string } }>;
    _count: { dependents: number };
    deadline: { state: string; daysUntilDue: number | null };
  }>;
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alpha5", `Alpha Dependencies ${RUN}`);
  bravo = await registerOrganisation("bravo5", `Bravo Dependencies ${RUN}`);

  projectId = await createProject(alpha, "Riverbend Estate");
  otherProjectId = await createProject(alpha, "Other Site");

  const invitation = await call("POST", "/invitations", {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: { email: email("viewer5"), role: "VIEWER" },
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

describe("task dependencies", () => {
  let baseId: string;
  let middleId: string;
  let topId: string;

  beforeAll(async () => {
    baseId = await createTask(alpha, projectId, { name: "Pour foundations" });
    middleId = await createTask(alpha, projectId, { name: "Erect frame" });
    topId = await createTask(alpha, projectId, { name: "Fix roof" });
  });

  it("links a task to its prerequisite and lists the link on the schedule", async () => {
    const response = await addDependency(alpha, middleId, baseId);
    expect(response.statusCode).toBe(201);
    expect(response.json().dependency.taskId).toBe(middleId);
    expect(response.json().dependency.dependsOnTaskId).toBe(baseId);

    const tasks = await readSchedule(alpha);
    const middle = tasks.find((task) => task.id === middleId);
    expect(middle?.dependencies.map((link) => link.dependsOnTaskId)).toEqual([baseId]);
    expect(middle?.dependencies[0]?.dependsOnTask.status).toBe("TODO");

    const base = tasks.find((task) => task.id === baseId);
    expect(base?._count.dependents).toBe(1);
  });

  it("removes a dependency", async () => {
    const created = await addDependency(alpha, topId, middleId);
    expect(created.statusCode).toBe(201);

    const removed = await call("DELETE", `/tasks/${topId}/dependencies/${middleId}`, {
      token: alpha.token,
      organisationId: alpha.organisationId,
    });
    expect(removed.statusCode).toBe(204);

    const tasks = await readSchedule(alpha);
    const top = tasks.find((task) => task.id === topId);
    expect(top?.dependencies).toEqual([]);
  });

  it("refuses a task that depends on itself", async () => {
    const response = await addDependency(alpha, baseId, baseId);

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a prerequisite that belongs to another project", async () => {
    const foreignTaskId = await createTask(alpha, otherProjectId, { name: "Foreign task" });

    const response = await addDependency(alpha, baseId, foreignTaskId);

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses a link that would close a cycle", async () => {
    // base → middle already exists; add middle → top, then top → base closes the loop.
    const forward = await addDependency(alpha, topId, middleId);
    expect(forward.statusCode).toBe(201);

    const response = await addDependency(alpha, baseId, topId);

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a duplicate link", async () => {
    const response = await addDependency(alpha, middleId, baseId);

    expect(response.statusCode).toBe(409);
    expect(response.json().error.code).toBe("conflict");
  });

  it("returns not found when the task does not exist", async () => {
    const response = await addDependency(alpha, "missing-task-id", baseId);

    expect(response.statusCode).toBe(404);
  });
});

describe("deadlines", () => {
  it("derives a deadline state for each task from its dates and blockers", async () => {
    const overdueId = await createTask(alpha, projectId, {
      name: "Overdue task",
      status: "IN_PROGRESS",
      plannedStart: daysFromNow(-10),
      plannedEnd: daysFromNow(-5),
    });
    const dueSoonId = await createTask(alpha, projectId, {
      name: "Due soon task",
      plannedEnd: daysFromNow(3),
    });
    const onTrackId = await createTask(alpha, projectId, {
      name: "On track task",
      plannedEnd: daysFromNow(30),
    });
    const unscheduledId = await createTask(alpha, projectId, { name: "Unscheduled task" });
    const doneId = await createTask(alpha, projectId, {
      name: "Finished task",
      status: "DONE",
      plannedEnd: daysFromNow(-2),
    });

    // A future, undated-by-status task that waits on unfinished work is blocked.
    const blockerId = await createTask(alpha, projectId, { name: "Unfinished work" });
    const waitingId = await createTask(alpha, projectId, {
      name: "Waiting task",
      plannedEnd: daysFromNow(30),
    });
    const linked = await addDependency(alpha, waitingId, blockerId);
    expect(linked.statusCode).toBe(201);

    const tasks = await readSchedule(alpha);
    const stateOf = (id: string) => tasks.find((task) => task.id === id)?.deadline.state;

    expect(stateOf(overdueId)).toBe("OVERDUE");
    expect(stateOf(dueSoonId)).toBe("DUE_SOON");
    expect(stateOf(onTrackId)).toBe("ON_TRACK");
    expect(stateOf(unscheduledId)).toBe("UNSCHEDULED");
    expect(stateOf(doneId)).toBe("DONE");
    expect(stateOf(waitingId)).toBe("BLOCKED");
  });
});

describe("tenant isolation and permission", () => {
  let ownedTaskId: string;
  let prerequisiteId: string;

  beforeAll(async () => {
    ownedTaskId = await createTask(alpha, projectId, { name: "Owned task" });
    prerequisiteId = await createTask(alpha, projectId, { name: "Owned prerequisite" });
  });

  it("does not let another organisation link a task it does not own", async () => {
    const response = await addDependency(bravo, ownedTaskId, prerequisiteId, bravo.organisationId);

    expect(response.statusCode).toBe(404);
  });

  it("does not let another organisation remove a link it does not own", async () => {
    const created = await addDependency(alpha, ownedTaskId, prerequisiteId);
    expect(created.statusCode).toBe(201);

    const response = await call("DELETE", `/tasks/${ownedTaskId}/dependencies/${prerequisiteId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("lets a viewer read the schedule but not change a dependency", async () => {
    const read = await call("GET", `/projects/${projectId}/schedule`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(200);

    const write = await addDependency(viewer, ownedTaskId, prerequisiteId, alpha.organisationId);

    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });
});
