import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 6 integration suite: the estate-operations foundation.
 *
 * Proves the promises this phase makes. A shared estate asset is told apart
 * from a private unit by having no `unitId`, and the portal shows only the
 * shared register. A service request targets a private unit or a shared asset
 * — never both, never neither — and moves through acknowledged, resolved, and
 * closed, with a cancellation escape hatch while it is still open. A notice is
 * drafted and published, and only a published notice reaches residents. A
 * service-charge statement is a placeholder read model: drafted, issued, paid,
 * or voided, and never computed. A management transfer cannot complete while a
 * checklist step is outstanding or without an effective date, and a completed
 * transfer is retained so the responsibility history survives. Cross-tenant
 * rows, cross-client rows, and unpermitted roles are refused, and sensitive
 * actions are audited.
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
let projectTwoId: string;
let unitId: string;
let unitTwoId: string;
let stakeholderA: string;
let sharedAssetId: string;
let privateAssetId: string;
let requestSharedId: string;
let requestUnitId: string;
let announcementPublishedId: string;
let chargeIssuedId: string;
let transferId: string;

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

  alpha = await registerOrganisation("alphap6", `Alpha Phase Six ${RUN}`);
  bravo = await registerOrganisation("bravop6", `Bravo Phase Six ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverbend Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  // A second project in the same tenant, so a target from "another project"
  // can be proved to be refused rather than simply missing.
  const projectTwo = await asAlpha("POST", "/projects", {
    payload: { name: "Meadow Park", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(projectTwo.statusCode).toBe(201);
  projectTwoId = projectTwo.json().project.id;

  const building = await asAlpha("POST", `/projects/${projectId}/buildings`, {
    payload: { name: "Block A", status: "COMPLETED" },
  });
  expect(building.statusCode).toBe(201);

  const unit = await asAlpha("POST", `/projects/${projectId}/units`, {
    payload: { name: "A-01", buildingId: building.json().building.id, currency: "NGN" },
  });
  expect(unit.statusCode).toBe(201);
  unitId = unit.json().unit.id;

  const buildingTwo = await asAlpha("POST", `/projects/${projectTwoId}/buildings`, {
    payload: { name: "Block M", status: "COMPLETED" },
  });
  expect(buildingTwo.statusCode).toBe(201);

  const unitTwo = await asAlpha("POST", `/projects/${projectTwoId}/units`, {
    payload: { name: "M-01", buildingId: buildingTwo.json().building.id, currency: "NGN" },
  });
  expect(unitTwo.statusCode).toBe(201);
  unitTwoId = unitTwo.json().unit.id;

  member = await inviteIntoAlpha("memberp6", "MEMBER", "Mo Member");
  clientA = await inviteIntoAlpha("clientap6", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp6", "CLIENT", "Ben Client");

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

  stakeholderA = await createStakeholder("Ada Client", "clientap6", clientA.userId);
  // Ben gets his own stakeholder and portal access so the cross-client checks
  // have a second client identity to compare against.
  await createStakeholder("Ben Client", "clientbp6", clientB.userId);

  // Ada owns a unit, so a request she raises without naming an asset lands on it.
  const linked = await asAlpha("PATCH", `/stakeholders/${stakeholderA}`, { payload: { unitId } });
  expect(linked.statusCode).toBe(200);

  // A shared asset: holds no unit, because it belongs to everyone.
  const shared = await asAlpha("POST", `/projects/${projectId}/estate-assets`, {
    payload: { name: "Estate inner road", category: "ROAD", status: "ACTIVE", location: "Phase 1" },
  });
  expect(shared.statusCode).toBe(201);
  sharedAssetId = shared.json().estateAsset.id;

  // A private asset inside one household: it carries a unit, so it is not shared.
  const privateAsset = await asAlpha("POST", `/projects/${projectId}/estate-assets`, {
    payload: { name: "A-01 garden wall", category: "OTHER", unitId },
  });
  expect(privateAsset.statusCode).toBe(201);
  privateAssetId = privateAsset.json().estateAsset.id;

  const requestShared = await asAlpha("POST", `/projects/${projectId}/service-requests`, {
    payload: {
      estateAssetId: sharedAssetId,
      title: "Pothole on the inner road",
      category: "COMMON_AREA_REPAIR",
      priority: "HIGH",
    },
  });
  expect(requestShared.statusCode).toBe(201);
  requestSharedId = requestShared.json().serviceRequest.id;

  const requestUnit = await asAlpha("POST", `/projects/${projectId}/service-requests`, {
    payload: { unitId, title: "Front door lock stiff", category: "OTHER", priority: "LOW" },
  });
  expect(requestUnit.statusCode).toBe(201);
  requestUnitId = requestUnit.json().serviceRequest.id;

  const announcement = await asAlpha("POST", `/projects/${projectId}/estate-announcements`, {
    payload: {
      title: "Water maintenance on Saturday",
      body: "The estate borehole will be serviced on Saturday between 08:00 and 12:00.",
      category: "MAINTENANCE",
    },
  });
  expect(announcement.statusCode).toBe(201);
  const published = await asAlpha(
    "POST",
    `/estate-announcements/${announcement.json().estateAnnouncement.id}/publish`,
  );
  expect(published.statusCode).toBe(200);
  announcementPublishedId = published.json().estateAnnouncement.id;

  const charge = await asAlpha("POST", `/projects/${projectId}/service-charges`, {
    payload: {
      stakeholderId: stakeholderA,
      unitId,
      periodLabel: "2026 Q1",
      amount: 12000,
      currency: "NGN",
      dueDate: "2026-03-31",
    },
  });
  expect(charge.statusCode).toBe(201);
  chargeIssuedId = charge.json().serviceCharge.id;
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("shared estate assets", () => {
  it("records a shared asset that belongs to no unit", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/estate-assets`);
    expect(response.statusCode).toBe(200);

    const asset = (response.json().estateAssets as { id: string; unitId: string | null }[]).find(
      (entry) => entry.id === sharedAssetId,
    );
    expect(asset).toBeDefined();
    expect(asset?.unitId).toBeNull();
  });

  it("tells a private asset apart from a shared one", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/estate-assets`);
    const assets = response.json().estateAssets as { id: string; unitId: string | null }[];

    const shared = assets.find((entry) => entry.id === sharedAssetId);
    const ownHolding = assets.find((entry) => entry.id === privateAssetId);

    expect(shared?.unitId).toBeNull();
    expect(ownHolding?.unitId).toBe(unitId);
  });

  it("refuses an asset pointing at a unit on another project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/estate-assets`, {
      payload: { name: "Misfiled asset", unitId: unitTwoId },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses an asset pointing at a unit that does not exist", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/estate-assets`, {
      payload: { name: "Ghost asset", unitId: "unit-not-ours" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("hides another tenant's asset register", async () => {
    const response = await call("GET", `/projects/${projectId}/estate-assets`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });

  it("shows the client only the shared assets through the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (response.json().estateAssets as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(sharedAssetId);
    expect(ids).not.toContain(privateAssetId);
  });
});

describe("service requests", () => {
  it("raises a request against a shared asset", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/service-requests`);
    expect(response.statusCode).toBe(200);

    const request = (
      response.json().serviceRequests as {
        id: string;
        unitId: string | null;
        estateAssetId: string | null;
        status: string;
      }[]
    ).find((entry) => entry.id === requestSharedId);

    expect(request?.unitId).toBeNull();
    expect(request?.estateAssetId).toBe(sharedAssetId);
    expect(request?.status).toBe("SUBMITTED");
  });

  it("refuses a request that targets both a unit and a shared asset", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/service-requests`, {
      payload: { unitId, estateAssetId: sharedAssetId, title: "Two targets" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a request that targets nothing", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/service-requests`, {
      payload: { title: "No target at all" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a target that is not on this project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/service-requests`, {
      payload: { unitId: unitTwoId, title: "Wrong project" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("summarises the project's requests", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/service-requests`);
    const summary = response.json().summary as { total: number; outstanding: number };

    expect(summary.total).toBeGreaterThanOrEqual(2);
    expect(summary.outstanding).toBeGreaterThanOrEqual(2);
  });

  it("assigns a request to a member of the organisation", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/assign`, {
      payload: { assignedToUserId: member.userId },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.assignedToUserId).toBe(member.userId);
  });

  it("refuses to assign a request to someone outside the organisation", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/assign`, {
      payload: { assignedToUserId: bravo.userId },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("not_a_member");
  });

  it("acknowledges a submitted request", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/acknowledge`);
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.status).toBe("ACKNOWLEDGED");
    expect(response.json().serviceRequest.acknowledgedAt).not.toBeNull();
  });

  it("refuses a second acknowledgement", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/acknowledge`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to resolve a request that is still only submitted", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestUnitId}/resolve`, {
      payload: { resolutionNote: "Nothing to do yet." },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("resolves an acknowledged request with a note", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/resolve`, {
      payload: { resolutionNote: "The pothole was filled and the surface re-laid." },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.status).toBe("RESOLVED");
    expect(response.json().serviceRequest.resolvedAt).not.toBeNull();
  });

  it("refuses to close a request that is not resolved", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestUnitId}/close`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("closes a resolved request", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/close`);
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.status).toBe("CLOSED");
    expect(response.json().serviceRequest.closedAt).not.toBeNull();
  });

  it("cancels an open request", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestUnitId}/cancel`, {
      payload: { cancellationReason: "Resolved directly with the resident." },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.status).toBe("CANCELLED");
  });

  it("refuses to cancel a settled request", async () => {
    const response = await asAlpha("POST", `/service-requests/${requestSharedId}/cancel`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("hides another tenant's request register", async () => {
    const response = await call("GET", `/projects/${projectId}/service-requests`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("client service requests", () => {
  let portalRequestId: string;

  it("lets a client raise a request against a shared asset of their project", async () => {
    const response = await asClientA(`/portal/projects/${projectId}/service-requests`, "POST", {
      title: "Streetlight outside block A is out",
      description: "It has been dark for a week.",
      category: "ELECTRICAL",
      priority: "MEDIUM",
      estateAssetId: sharedAssetId,
    });
    expect(response.statusCode).toBe(201);

    const request = response.json().serviceRequest;
    portalRequestId = request.id;
    expect(request.stakeholderId).toBe(stakeholderA);
    expect(request.unitId).toBeNull();
    expect(request.estateAssetId).toBe(sharedAssetId);
    expect(request.status).toBe("SUBMITTED");
  });

  it("lets a client raise a request against their own unit by default", async () => {
    const response = await asClientA(`/portal/projects/${projectId}/service-requests`, "POST", {
      title: "Kitchen tap dripping",
      category: "PLUMBING",
      priority: "LOW",
    });
    expect(response.statusCode).toBe(201);
    expect(response.json().serviceRequest.unitId).toBe(unitId);
  });

  it("shows the client their own requests through the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (
      response.json().serviceRequests.items as { id: string; stakeholderId: string | null }[]
    ).map((entry) => entry.id);
    expect(ids).toContain(portalRequestId);
  });

  it("hides one client's requests from another", async () => {
    const response = await asClientB(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (response.json().serviceRequests.items as { id: string }[]).map(
      (entry) => entry.id,
    );
    expect(ids).not.toContain(portalRequestId);
  });

  it("refuses a client cancelling another client's request", async () => {
    const response = await asClientB(
      `/portal/projects/${projectId}/service-requests/${portalRequestId}/cancel`,
      "POST",
    );
    expect(response.statusCode).toBe(404);
  });

  it("lets a client cancel their own outstanding request", async () => {
    const response = await asClientA(
      `/portal/projects/${projectId}/service-requests/${portalRequestId}/cancel`,
      "POST",
      { cancellationReason: "The light was repaired by a neighbour." },
    );
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceRequest.status).toBe("CANCELLED");
  });
});

describe("estate announcements", () => {
  it("refuses to publish an already-published notice", async () => {
    const response = await asAlpha(
      "POST",
      `/estate-announcements/${announcementPublishedId}/publish`,
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to archive a draft notice", async () => {
    const draft = await asAlpha("POST", `/projects/${projectId}/estate-announcements`, {
      payload: { title: "Draft only", body: "Not ready to send." },
    });
    expect(draft.statusCode).toBe(201);

    const response = await asAlpha(
      "POST",
      `/estate-announcements/${draft.json().estateAnnouncement.id}/archive`,
    );
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("archives a published notice", async () => {
    const created = await asAlpha("POST", `/projects/${projectId}/estate-announcements`, {
      payload: { title: "Old notice", body: "This will be archived.", category: "EVENT" },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().estateAnnouncement.id;

    await asAlpha("POST", `/estate-announcements/${id}/publish`);
    const response = await asAlpha("POST", `/estate-announcements/${id}/archive`);
    expect(response.statusCode).toBe(200);
    expect(response.json().estateAnnouncement.status).toBe("ARCHIVED");
    expect(response.json().estateAnnouncement.archivedAt).not.toBeNull();
  });

  it("shows only published notices through the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const notices = response.json().estateAnnouncements as { id: string; status: string }[];
    expect(notices.map((entry) => entry.id)).toContain(announcementPublishedId);
    expect(notices.every((entry) => entry.status === "PUBLISHED")).toBe(true);
  });

  it("hides another tenant's announcement register", async () => {
    const response = await call("GET", `/projects/${projectId}/estate-announcements`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("service charges", () => {
  it("issues a drafted statement", async () => {
    const response = await asAlpha("POST", `/service-charges/${chargeIssuedId}/issue`);
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceCharge.status).toBe("ISSUED");
    expect(response.json().serviceCharge.issuedAt).not.toBeNull();
  });

  it("refuses a negative amount", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/service-charges`, {
      payload: { stakeholderId: stakeholderA, periodLabel: "Bad period", amount: -5 },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses a statement for a stakeholder who is not on this project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/service-charges`, {
      payload: { stakeholderId: "sh-not-ours", periodLabel: "2026 Q2" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("refuses to issue a statement that is not a draft", async () => {
    const response = await asAlpha("POST", `/service-charges/${chargeIssuedId}/issue`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("shows the client their own issued statement through the portal", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (response.json().serviceCharges.items as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(chargeIssuedId);
  });

  it("hides one client's statements from another", async () => {
    const response = await asClientB(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = (response.json().serviceCharges.items as { id: string }[]).map((entry) => entry.id);
    expect(ids).not.toContain(chargeIssuedId);
  });

  it("refuses to pay a statement that is not issued", async () => {
    const draft = await asAlpha("POST", `/projects/${projectId}/service-charges`, {
      payload: { stakeholderId: stakeholderA, periodLabel: "2026 Q2", amount: 9000 },
    });
    expect(draft.statusCode).toBe(201);

    const response = await asAlpha("POST", `/service-charges/${draft.json().serviceCharge.id}/pay`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("marks an issued statement paid", async () => {
    const response = await asAlpha("POST", `/service-charges/${chargeIssuedId}/pay`);
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceCharge.status).toBe("PAID");
    expect(response.json().serviceCharge.paidAt).not.toBeNull();
  });

  it("refuses to void a paid statement", async () => {
    const response = await asAlpha("POST", `/service-charges/${chargeIssuedId}/void`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("voids an issued statement", async () => {
    const created = await asAlpha("POST", `/projects/${projectId}/service-charges`, {
      payload: { stakeholderId: stakeholderA, periodLabel: "2026 Q3", amount: 11000 },
    });
    const id = created.json().serviceCharge.id;

    await asAlpha("POST", `/service-charges/${id}/issue`);
    const response = await asAlpha("POST", `/service-charges/${id}/void`);
    expect(response.statusCode).toBe(200);
    expect(response.json().serviceCharge.status).toBe("VOID");
  });

  it("summarises the project's statements", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/service-charges`);
    expect(response.statusCode).toBe(200);

    const summary = response.json().summary as { total: number; paid: number; voided: number };
    expect(summary.total).toBeGreaterThanOrEqual(3);
    expect(summary.paid).toBeGreaterThanOrEqual(1);
    expect(summary.voided).toBeGreaterThanOrEqual(1);
  });

  it("hides another tenant's statement register", async () => {
    const response = await call("GET", `/projects/${projectId}/service-charges`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("management transfers", () => {
  let itemOneId: string;
  let itemTwoId: string;

  it("records a transfer with a checklist", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/management-transfers`, {
      payload: {
        fromPartyName: "Riverbend Developers Ltd",
        toPartyName: "Riverbend Residents Association",
        items: ["Handover pack delivered", "Asset register signed over"],
      },
    });
    expect(response.statusCode).toBe(201);

    const transfer = response.json().managementTransfer;
    transferId = transfer.id;
    expect(transfer.status).toBe("DRAFT");
    expect(transfer.items).toHaveLength(2);
    itemOneId = transfer.items[0].id;
    itemTwoId = transfer.items[1].id;
  });

  it("starts the transfer", async () => {
    const response = await asAlpha("POST", `/management-transfers/${transferId}/start`);
    expect(response.statusCode).toBe(200);
    expect(response.json().managementTransfer.status).toBe("IN_PROGRESS");
  });

  it("refuses to complete while a checklist step is outstanding", async () => {
    const response = await asAlpha("POST", `/management-transfers/${transferId}/complete`, {
      payload: { effectiveDate: "2026-06-30" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("settles the checklist steps", async () => {
    const first = await asAlpha("PATCH", `/management-transfers/${transferId}/items/${itemOneId}`, {
      payload: { status: "COMPLETE" },
    });
    expect(first.statusCode).toBe(200);
    expect(first.json().item.status).toBe("COMPLETE");

    const second = await asAlpha(
      "PATCH",
      `/management-transfers/${transferId}/items/${itemTwoId}`,
      { payload: { status: "NOT_APPLICABLE" } },
    );
    expect(second.statusCode).toBe(200);
    expect(second.json().item.status).toBe("NOT_APPLICABLE");
  });

  it("refuses to complete without an effective date", async () => {
    const response = await asAlpha("POST", `/management-transfers/${transferId}/complete`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("completes the transfer and retains the responsibility history", async () => {
    const response = await asAlpha("POST", `/management-transfers/${transferId}/complete`, {
      payload: { effectiveDate: "2026-06-30" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().managementTransfer.status).toBe("COMPLETED");
    expect(response.json().managementTransfer.completedAt).not.toBeNull();

    // A completed transfer is retained rather than removed.
    const list = await asAlpha("GET", `/projects/${projectId}/management-transfers`);
    const ids = (list.json().managementTransfers as { id: string }[]).map((entry) => entry.id);
    expect(ids).toContain(transferId);
  });

  it("refuses to start a completed transfer", async () => {
    const response = await asAlpha("POST", `/management-transfers/${transferId}/start`);
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("adds a checklist step and cancels a draft transfer", async () => {
    const created = await asAlpha("POST", `/projects/${projectId}/management-transfers`, {
      payload: {
        fromPartyName: "Riverbend Developers Ltd",
        toPartyName: "A management company",
      },
    });
    expect(created.statusCode).toBe(201);
    const id = created.json().managementTransfer.id;

    const added = await asAlpha("POST", `/management-transfers/${id}/items`, {
      payload: { label: "Draft transfer agreement" },
    });
    expect(added.statusCode).toBe(201);

    const cancelled = await asAlpha("POST", `/management-transfers/${id}/cancel`, {
      payload: { cancellationReason: "Negotiation paused." },
    });
    expect(cancelled.statusCode).toBe(200);
    expect(cancelled.json().managementTransfer.status).toBe("CANCELLED");
  });

  it("hides another tenant's transfer register", async () => {
    const response = await call("GET", `/projects/${projectId}/management-transfers`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("permissions and audit", () => {
  it("denies a role without estate:read", async () => {
    const response = await asMember("GET", `/projects/${projectId}/estate-assets`);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("denies a role without estate:manage", async () => {
    const response = await asMember("POST", `/projects/${projectId}/estate-assets`);
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("audits the estate-asset register", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "estate_asset", entityId: sharedAssetId },
      select: { action: true },
    });
    expect(events.map((event) => event.action)).toContain("estate_asset.created");
  });

  it("audits the service-request lifecycle", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "service_request", entityId: requestSharedId },
      select: { action: true },
    });
    const actions = events.map((event) => event.action);

    expect(actions).toContain("service_request.created");
    expect(actions).toContain("service_request.acknowledged");
    expect(actions).toContain("service_request.resolved");
    expect(actions).toContain("service_request.closed");
  });

  it("audits the estate-announcement lifecycle", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "estate_announcement", entityId: announcementPublishedId },
      select: { action: true },
    });
    expect(events.map((event) => event.action)).toContain("estate_announcement.published");
  });

  it("audits the management-transfer lifecycle", async () => {
    const events = await prisma.auditEvent.findMany({
      where: { entityType: "management_transfer", entityId: transferId },
      select: { action: true },
    });
    const actions = events.map((event) => event.action);

    expect(actions).toContain("management_transfer.created");
    expect(actions).toContain("management_transfer.item_updated");
    expect(actions).toContain("management_transfer.completed");
  });
});
