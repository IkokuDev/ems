import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: construction participation, inspections, snags,
 * and handover.
 *
 * Proves the promises this phase makes: a client sees the milestone updates the
 * organisation published, each labelled with whether its committed date has
 * slipped and with the original date preserved; a client confirms an inspection
 * appointment once and only once, and asks for a reinspection once an
 * inspection has settled; a client raises a snag of their own, and confirms or
 * reopens the organisation's fix, while staff resolve and assign it; the
 * handover cannot be shown as complete while a required checklist step is open;
 * and a client accepts the handover — or records an exception — once it has
 * actually happened. Cross-tenant rows and unpermitted roles are refused.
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
let unitId: string;
let delayedMilestone: string;
let internalMilestone: string;
let scheduledInspection: string;
let completedInspection: string;
let openSnag: string;
let resolvedSnag: string;
let handoverItem: string;
let appointment: string;
let accessDevice: string;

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

  alpha = await registerOrganisation("alphap4", `Alpha Phase Four ${RUN}`);
  bravo = await registerOrganisation("bravop4", `Bravo Phase Four ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Hillside Gardens", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberp4", "MEMBER", "Mo Member");
  clientA = await inviteIntoAlpha("clientap4", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp4", "CLIENT", "Ben Client");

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

  stakeholderA = await createStakeholder("Ada Client", "clientap4", clientA.userId);
  // Ben is a real client with his own stakeholder record, so the "another
  // client's row is hidden" cases prove scoping rather than absence.
  await createStakeholder("Ben Client", "clientbp4", clientB.userId);

  // A unit for the client to be handed over.
  const building = await asAlpha("POST", `/projects/${projectId}/buildings`, {
    payload: { name: "Block C", status: "UNDER_CONSTRUCTION" },
  });
  expect(building.statusCode).toBe(201);

  const unit = await asAlpha("POST", `/projects/${projectId}/units`, {
    payload: { name: "C-01", buildingId: building.json().building.id, currency: "NGN" },
  });
  expect(unit.statusCode).toBe(201);
  unitId = unit.json().unit.id;

  // A milestone whose committed date has slipped, published to the client, and
  // one kept internal.
  const delayed = await asAlpha("POST", `/projects/${projectId}/milestones`, {
    payload: {
      name: "Roof level reached",
      status: "DELAYED",
      originalPlannedDate: "2026-06-01",
      plannedDate: "2026-06-15",
      clientVisible: true,
    },
  });
  expect(delayed.statusCode).toBe(201);
  delayedMilestone = delayed.json().milestone.id;
  expect(delayed.json().milestone.originalPlannedDate).not.toBeNull();

  const internal = await asAlpha("POST", `/projects/${projectId}/milestones`, {
    payload: {
      name: "Internal cost review",
      status: "IN_PROGRESS",
      plannedDate: "2026-05-01",
      clientVisible: false,
    },
  });
  expect(internal.statusCode).toBe(201);
  internalMilestone = internal.json().milestone.id;

  // An inspection still ahead of the client, and one already settled.
  const scheduled = await asAlpha("POST", `/projects/${projectId}/inspections`, {
    payload: {
      unitId,
      stakeholderId: stakeholderA,
      inspectionType: "PRE_HANDOVER",
      status: "SCHEDULED",
      scheduledFor: "2026-07-10",
      inspectorName: "Chiamaka Eze",
    },
  });
  expect(scheduled.statusCode).toBe(201);
  scheduledInspection = scheduled.json().inspection.id;

  const completed = await asAlpha("POST", `/projects/${projectId}/inspections`, {
    payload: {
      unitId,
      stakeholderId: stakeholderA,
      inspectionType: "SNAGGING",
      status: "COMPLETED_WITH_SNAGS",
      completedAt: "2026-06-20T10:00:00.000Z",
      inspectorName: "Chiamaka Eze",
      openSnags: 3,
    },
  });
  expect(completed.statusCode).toBe(201);
  completedInspection = completed.json().inspection.id;

  // A snag awaiting resolution, and one the organisation has resolved.
  const open = await asAlpha("POST", `/projects/${projectId}/snags`, {
    payload: {
      unitId,
      stakeholderId: stakeholderA,
      inspectionId: completedInspection,
      title: "Bedroom door handle loose",
      status: "OPEN",
    },
  });
  expect(open.statusCode).toBe(201);
  openSnag = open.json().snag.id;
  expect(open.json().snag.status).toBe("OPEN");

  const resolved = await asAlpha("POST", `/projects/${projectId}/snags`, {
    payload: {
      unitId,
      stakeholderId: stakeholderA,
      inspectionId: completedInspection,
      title: "Living room tile lippage",
      status: "OPEN",
    },
  });
  expect(resolved.statusCode).toBe(201);
  resolvedSnag = resolved.json().snag.id;

  // A handover step that is still open, so completion is gated.
  const item = await asAlpha("POST", `/projects/${projectId}/handover`, {
    payload: {
      stakeholderId: stakeholderA,
      label: "Balance payment received",
      status: "IN_PROGRESS",
      sequence: 1,
    },
  });
  expect(item.statusCode).toBe(201);
  handoverItem = item.json().item.id;

  const booked = await asAlpha("POST", `/projects/${projectId}/handover-appointments`, {
    payload: {
      stakeholderId: stakeholderA,
      unitId,
      scheduledFor: "2026-08-01",
      location: "Block C sales office",
    },
  });
  expect(booked.statusCode).toBe(201);
  appointment = booked.json().appointment.id;
  expect(booked.json().appointment.status).toBe("SCHEDULED");

  const device = await asAlpha("POST", `/projects/${projectId}/access-devices`, {
    payload: { unitId, stakeholderId: stakeholderA, label: "Front door key", kind: "KEY" },
  });
  expect(device.statusCode).toBe(201);
  accessDevice = device.json().accessDevice.id;
  expect(device.json().accessDevice.issuedAt).toBeNull();
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("client-visible milestones and delay", () => {
  it("shows the published milestone with its preserved original and revised dates", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const milestones = response.json().milestones as {
      id: string;
      delay: { delayed: boolean; originalDate: string | null; revisedDate: string | null };
    }[];

    const milestone = milestones.find((entry) => entry.id === delayedMilestone);
    expect(milestone).toBeDefined();
    expect(milestone?.delay.delayed).toBe(true);
    expect(milestone?.delay.originalDate).toBe("2026-06-01");
    expect(milestone?.delay.revisedDate).toBe("2026-06-15");
  });

  it("hides a milestone the organisation kept internal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = (response.json().milestones as { id: string }[]).map((entry) => entry.id);
    expect(ids).not.toContain(internalMilestone);
  });

  it("preserves the original date when the commitment is revised again", async () => {
    const revised = await asAlpha("PATCH", `/milestones/${delayedMilestone}`, {
      payload: { plannedDate: "2026-07-01" },
    });
    expect(revised.statusCode).toBe(200);
    // The date first promised is kept, never overwritten by the new one.
    expect(revised.json().milestone.originalPlannedDate).toContain("2026-06-01");

    const response = await asClientA(`/portal/projects/${projectId}`);
    const milestone = (
      response.json().milestones as {
        id: string;
        delay: { delayed: boolean; daysSlipped: number };
      }[]
    ).find((entry) => entry.id === delayedMilestone);
    expect(milestone?.delay.delayed).toBe(true);
    expect(milestone?.delay.daysSlipped).toBe(30);
  });
});

describe("inspection confirmation and reinspection", () => {
  it("lets the client confirm an inspection that is still ahead of them", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/inspections/${scheduledInspection}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().inspection.clientConfirmedAt).not.toBeNull();
    expect(response.json().inspection.clientConfirmedByUserId).toBe(clientA.userId);
  });

  it("refuses a second confirmation", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/inspections/${scheduledInspection}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a confirmation of an inspection that has already settled", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/inspections/${completedInspection}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("lets the client request a reinspection once the inspection has settled", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/inspections/${completedInspection}/request-reinspection`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().inspection.clientRequestedReinspectionAt).not.toBeNull();
  });

  it("hides another client's inspection behind not-found", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/inspections/${completedInspection}/request-reinspection`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });
});

describe("snags", () => {
  it("assigns a snag to a member of the organisation", async () => {
    const response = await asAlpha("POST", `/snags/${openSnag}/assign`, {
      payload: { assignedToUserId: member.userId },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().snag.assignedToUserId).toBe(member.userId);
  });

  it("resolves an open snag with a note", async () => {
    const response = await asAlpha("POST", `/snags/${resolvedSnag}/resolve`, {
      payload: { resolutionNote: "Both tiles lifted and re-laid." },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().snag.status).toBe("RESOLVED");
    expect(response.json().snag.resolvedAt).not.toBeNull();
  });

  it("refuses to resolve a snag that is already resolved", async () => {
    const response = await asAlpha("POST", `/snags/${resolvedSnag}/resolve`, {
      payload: { resolutionNote: "Again." },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("lets the client confirm the resolution", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/snags/${resolvedSnag}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().snag.status).toBe("CONFIRMED");
    expect(response.json().snag.confirmedAt).not.toBeNull();
  });

  it("lets the client reopen a confirmed snag whose fix was not good enough", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/snags/${resolvedSnag}/reopen`,
      "POST",
      { reopenNote: "The fault has returned." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().snag.status).toBe("REOPENED");
    expect(response.json().snag.reopenedAt).not.toBeNull();
  });

  it("refuses to confirm a snag that is not resolved", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/snags/${openSnag}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("lets a client raise a snag of their own, marked client-raised", async () => {
    const response = await asClientA(`/portal/projects/${projectId}/snags`, "POST", {
      title: "Cracked kitchen tile",
      description: "The tile beside the sink is cracked.",
      location: "Kitchen",
    });
    expect(response.statusCode).toBe(201);

    const snag = response.json().snag;
    expect(snag.raisedByClient).toBe(true);
    expect(snag.stakeholderId).toBe(stakeholderA);
    expect(snag.status).toBe("OPEN");
  });

  it("hides another client's snag behind not-found", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/snags/${resolvedSnag}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("hides another tenant's snag", async () => {
    const response = await call("GET", `/snags/${openSnag}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    // There is no single-snag read route; the project listing is the scoped
    // read, so prove the other tenant cannot reach this project's list.
    expect(response.statusCode).toBe(404);

    const list = await call("GET", `/projects/${projectId}/snags`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(list.statusCode).toBe(404);
  });

  it("denies a role without client:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/snags`);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });
});

describe("handover appointments", () => {
  it("shows the client their scheduled appointment", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = (response.json().handoverAppointments as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(appointment);
  });

  it("refuses to complete an appointment the client has not confirmed", async () => {
    const response = await asAlpha("POST", `/handover-appointments/${appointment}/complete`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("lets the client confirm the appointment", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/handover-appointments/${appointment}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().appointment.status).toBe("CONFIRMED");
    expect(response.json().appointment.confirmedAt).not.toBeNull();
  });

  it("refuses to complete the handover while a required step is still open", async () => {
    const response = await asAlpha("POST", `/handover-appointments/${appointment}/complete`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("completes the handover once every applicable step is done", async () => {
    const closed = await asAlpha("PATCH", `/handover-items/${handoverItem}`, {
      payload: { status: "COMPLETE", completedAt: "2026-07-25" },
    });
    expect(closed.statusCode).toBe(200);

    const response = await asAlpha("POST", `/handover-appointments/${appointment}/complete`);
    expect(response.statusCode).toBe(200);
    expect(response.json().appointment.status).toBe("COMPLETED");
  });

  it("lets the client accept the handover", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/handover-appointments/${appointment}/accept`,
      "POST",
      { exceptionNote: "One spark socket cover to be fitted." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().appointment.acceptedAt).not.toBeNull();
    expect(response.json().appointment.acceptedByUserId).toBe(clientA.userId);
    expect(response.json().appointment.exceptionNote).toBe("One spark socket cover to be fitted.");
  });

  it("refuses a second acceptance", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/handover-appointments/${appointment}/accept`,
      "POST",
      {},
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to cancel a completed appointment", async () => {
    const response = await asAlpha("POST", `/handover-appointments/${appointment}/cancel`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another client's appointment behind not-found", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/handover-appointments/${appointment}/confirm`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });
});

describe("access devices", () => {
  it("issues a device once", async () => {
    const response = await asAlpha("POST", `/access-devices/${accessDevice}/issue`);
    expect(response.statusCode).toBe(200);
    expect(response.json().accessDevice.issuedAt).not.toBeNull();
  });

  it("refuses to issue a device that is already issued", async () => {
    const response = await asAlpha("POST", `/access-devices/${accessDevice}/issue`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("returns a device that was issued", async () => {
    const response = await asAlpha("POST", `/access-devices/${accessDevice}/return`);
    expect(response.statusCode).toBe(200);
    expect(response.json().accessDevice.returnedAt).not.toBeNull();
  });

  it("refuses to return a device that has already been returned", async () => {
    const response = await asAlpha("POST", `/access-devices/${accessDevice}/return`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("shows the client the device on their unit", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const ids = (response.json().accessDevices as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(accessDevice);
  });

  it("hides another tenant's devices", async () => {
    const response = await call("GET", `/projects/${projectId}/access-devices`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});
