import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 2 integration suite: enquiry, site visit, reservation, and allocation.
 *
 * Proves the promises this phase makes: a prospect is captured with a next
 * action and walked along the enquiry graph to a conversion; a physical and a
 * virtual site visit are recorded, scheduled, and completed, and a virtual one
 * is refused without a link; a unit can be reserved, and a second active hold on
 * the same unit is refused unless an authorised override is recorded; an
 * allocation is kept visibly distinct from a reservation; a transaction
 * checklist moves through its statuses; and every staff route refuses a role
 * without the capability and hides another tenant's row behind "not found". The
 * client's portal shows only their own visible, activated commercial records.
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
let stakeholderB: string;
let unitOne: string;
let unitTwo: string;
let enquiryA: string;
let visitPhysicalA: string;
let visitVirtualA: string;
let reservationA1: string;
let reservationB1: string;
let reservationAHidden: string;
let allocationA: string;
let allocationB: string;
let allocationDraft: string;
let transactionDocA: string;
let transactionDocInternal: string;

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
  return call(method, url, {
    token: clientA.token,
    organisationId: alpha.organisationId,
    payload,
  });
}

function asClientB(url: string, method: HTTPMethods = "GET", payload?: object) {
  return call(method, url, {
    token: clientB.token,
    organisationId: alpha.organisationId,
    payload,
  });
}

function asMember(method: HTTPMethods, url: string) {
  return call(method, url, { token: member.token, organisationId: alpha.organisationId });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphap2", `Alpha Phase Two ${RUN}`);
  bravo = await registerOrganisation("bravop2", `Bravo Phase Two ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Palm Grove Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  member = await inviteIntoAlpha("memberp2", "MEMBER", "Mia Member");
  clientA = await inviteIntoAlpha("clientap2", "CLIENT", "Ada Client");
  clientB = await inviteIntoAlpha("clientbp2", "CLIENT", "Ben Client");

  const createStakeholder = async (name: string, label: string, userId: string) => {
    const response = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
      payload: { name, email: email(label), relationship: "HOMEOWNER" },
    });
    expect(response.statusCode).toBe(201);
    const id = response.json().stakeholder.id;

    const granted = await asAlpha("POST", `/stakeholders/${id}/access`, {
      payload: { userId },
    });
    expect(granted.statusCode).toBe(200);
    return id;
  };

  stakeholderA = await createStakeholder("Ada Client", "clientap2", clientA.userId);
  stakeholderB = await createStakeholder("Ben Client", "clientbp2", clientB.userId);

  // A building with two units to reserve and allocate.
  const building = await asAlpha("POST", `/projects/${projectId}/buildings`, {
    payload: { name: "Block A" },
  });
  expect(building.statusCode).toBe(201);
  const buildingId = building.json().building.id;

  const createUnit = async (name: string) => {
    const response = await asAlpha("POST", `/projects/${projectId}/units`, {
      payload: { buildingId, name, unitType: "APARTMENT", status: "AVAILABLE" },
    });
    expect(response.statusCode).toBe(201);
    return response.json().unit.id;
  };

  unitOne = await createUnit("A1");
  unitTwo = await createUnit("A2");

  // A prospect with a next action.
  const enquiry = await asAlpha("POST", "/client-enquiries", {
    payload: {
      projectId,
      contactName: "Ada Client",
      source: "WEBSITE",
      profile: "DIASPORA",
      nextAction: "Send the price list and book a viewing",
    },
  });
  expect(enquiry.statusCode).toBe(201);
  enquiryA = enquiry.json().enquiry.id;

  // A physical visit and a virtual visit, both still requested.
  const physical = await asAlpha("POST", `/projects/${projectId}/site-visits`, {
    payload: { enquiryId: enquiryA, type: "PHYSICAL", requestedDate: "2026-12-22" },
  });
  expect(physical.statusCode).toBe(201);
  visitPhysicalA = physical.json().siteVisit.id;

  const virtual = await asAlpha("POST", `/projects/${projectId}/site-visits`, {
    payload: {
      enquiryId: enquiryA,
      type: "VIRTUAL",
      meetingLink: "https://meet.example.com/ada-tour",
    },
  });
  expect(virtual.statusCode).toBe(201);
  visitVirtualA = virtual.json().siteVisit.id;

  // A draft reservation of unit one for Ada, and a competing hold for Ben.
  const reservation = await asAlpha("POST", `/projects/${projectId}/reservations`, {
    payload: { stakeholderId: stakeholderA, unitId: unitOne, clientVisible: true },
  });
  expect(reservation.statusCode).toBe(201);
  reservationA1 = reservation.json().reservation.id;

  const competing = await asAlpha("POST", `/projects/${projectId}/reservations`, {
    payload: { stakeholderId: stakeholderB, unitId: unitOne },
  });
  expect(competing.statusCode).toBe(201);
  reservationB1 = competing.json().reservation.id;

  // A reservation Ada made but that is kept internal, to prove visibility.
  const hidden = await asAlpha("POST", `/projects/${projectId}/reservations`, {
    payload: { stakeholderId: stakeholderA, unitId: unitTwo, clientVisible: false },
  });
  expect(hidden.statusCode).toBe(201);
  reservationAHidden = hidden.json().reservation.id;

  // An allocation that follows Ada's reservation, and a direct one for Ben.
  const allocation = await asAlpha("POST", `/projects/${projectId}/allocations`, {
    payload: {
      stakeholderId: stakeholderA,
      unitId: unitOne,
      reservationId: reservationA1,
      clientVisible: true,
    },
  });
  expect(allocation.statusCode).toBe(201);
  allocationA = allocation.json().allocation.id;

  const direct = await asAlpha("POST", `/projects/${projectId}/allocations`, {
    payload: { stakeholderId: stakeholderB, unitId: unitTwo, clientVisible: true },
  });
  expect(direct.statusCode).toBe(201);
  allocationB = direct.json().allocation.id;

  // A client-visible checklist item and an internal one on the same sale.
  const doc = await asAlpha("POST", `/projects/${projectId}/transaction-documents`, {
    payload: {
      stakeholderId: stakeholderA,
      reservationId: reservationA1,
      type: "SALE_AGREEMENT",
      title: "Sale agreement",
      clientVisible: true,
    },
  });
  expect(doc.statusCode).toBe(201);
  transactionDocA = doc.json().transactionDocument.id;

  const internal = await asAlpha("POST", `/projects/${projectId}/transaction-documents`, {
    payload: {
      stakeholderId: stakeholderA,
      type: "IDENTITY",
      title: "Internal KYC file",
      clientVisible: false,
    },
  });
  expect(internal.statusCode).toBe(201);
  transactionDocInternal = internal.json().transactionDocument.id;
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("client enquiries", () => {
  it("records a prospect with a next action, at the first stage", async () => {
    const response = await asAlpha("GET", `/client-enquiries/${enquiryA}`);
    expect(response.statusCode).toBe(200);

    const enquiry = response.json().enquiry;
    expect(enquiry.status).toBe("NEW");
    expect(enquiry.contactName).toBe("Ada Client");
    expect(enquiry.source).toBe("WEBSITE");
    expect(enquiry.profile).toBe("DIASPORA");
    expect(enquiry.nextAction).toBe("Send the price list and book a viewing");
  });

  it("rejects a malformed enquiry with a validation error before any domain rule", async () => {
    const response = await asAlpha("POST", "/client-enquiries", {
      payload: { contactName: "" },
    });
    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("validation_error");
  });

  it("refuses a budget range whose top is below its bottom", async () => {
    const response = await asAlpha("POST", "/client-enquiries", {
      payload: {
        contactName: "Reversed Range",
        budgetMinAmount: 5_000_000,
        budgetMaxAmount: 4_000_000,
      },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("refuses to convert a fresh lead straight into a relationship", async () => {
    const response = await asAlpha("POST", `/client-enquiries/${enquiryA}/status`, {
      payload: { status: "CONVERTED", stakeholderId: stakeholderA },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("qualifies the lead and records the next action", async () => {
    const updated = await asAlpha("PATCH", `/client-enquiries/${enquiryA}`, {
      payload: { nextAction: "Book a site visit", followUpOwnerUserId: alpha.userId },
    });
    expect(updated.statusCode).toBe(200);
    expect(updated.json().enquiry.nextAction).toBe("Book a site visit");

    const qualifying = await asAlpha("POST", `/client-enquiries/${enquiryA}/status`, {
      payload: { status: "QUALIFYING" },
    });
    expect(qualifying.statusCode).toBe(200);
    expect(qualifying.json().enquiry.status).toBe("QUALIFYING");

    const qualified = await asAlpha("POST", `/client-enquiries/${enquiryA}/status`, {
      payload: { status: "QUALIFIED" },
    });
    expect(qualified.statusCode).toBe(200);
    expect(qualified.json().enquiry.status).toBe("QUALIFIED");
  });

  it("converts a qualified enquiry and links the client relationship", async () => {
    const response = await asAlpha("POST", `/client-enquiries/${enquiryA}/status`, {
      payload: { status: "CONVERTED", stakeholderId: stakeholderA },
    });
    expect(response.statusCode).toBe(200);

    const enquiry = response.json().enquiry;
    expect(enquiry.status).toBe("CONVERTED");
    expect(enquiry.stakeholderId).toBe(stakeholderA);
  });

  it("denies a role without enquiry:read", async () => {
    const response = await asMember("GET", "/client-enquiries");
    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("hides another tenant's enquiry behind not-found", async () => {
    const response = await call("GET", `/client-enquiries/${enquiryA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("site visits", () => {
  it("records a physical visit against the enquiry", async () => {
    const response = await asAlpha("GET", `/site-visits/${visitPhysicalA}`);
    expect(response.statusCode).toBe(200);

    const visit = response.json().siteVisit;
    expect(visit.type).toBe("PHYSICAL");
    expect(visit.status).toBe("REQUESTED");
    expect(visit.enquiryId).toBe(enquiryA);
  });

  it("schedules and then completes a physical visit", async () => {
    const scheduled = await asAlpha("POST", `/site-visits/${visitPhysicalA}/status`, {
      payload: { status: "SCHEDULED", confirmedDate: "2026-12-23" },
    });
    expect(scheduled.statusCode).toBe(200);
    expect(scheduled.json().siteVisit.status).toBe("SCHEDULED");

    const completed = await asAlpha("POST", `/site-visits/${visitPhysicalA}/status`, {
      payload: { status: "COMPLETED", outcome: "Client liked the layout." },
    });
    expect(completed.statusCode).toBe(200);
    expect(completed.json().siteVisit.status).toBe("COMPLETED");
  });

  it("refuses a virtual visit with no meeting link", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/site-visits`, {
      payload: { type: "VIRTUAL" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("schedules and completes a diaspora virtual visit", async () => {
    const scheduled = await asAlpha("POST", `/site-visits/${visitVirtualA}/status`, {
      payload: { status: "SCHEDULED" },
    });
    expect(scheduled.statusCode).toBe(200);
    expect(scheduled.json().siteVisit.status).toBe("SCHEDULED");

    const completed = await asAlpha("POST", `/site-visits/${visitVirtualA}/status`, {
      payload: { status: "COMPLETED", clientQuestions: "Is the road tarred?" },
    });
    expect(completed.statusCode).toBe(200);
    expect(completed.json().siteVisit.status).toBe("COMPLETED");
  });

  it("refuses to complete a visit that was never scheduled", async () => {
    const created = await asAlpha("POST", `/projects/${projectId}/site-visits`, {
      payload: { type: "PHYSICAL" },
    });
    expect(created.statusCode).toBe(201);

    const response = await asAlpha("POST", `/site-visits/${created.json().siteVisit.id}/status`, {
      payload: { status: "COMPLETED" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("denies a role without site_visit:read", async () => {
    const response = await asMember("GET", "/site-visits");
    expect(response.statusCode).toBe(403);
  });

  it("hides another tenant's site visit", async () => {
    const response = await call("GET", `/site-visits/${visitPhysicalA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("reservations", () => {
  it("activates a reservation and holds the unit", async () => {
    const response = await asAlpha("POST", `/reservations/${reservationA1}/status`, {
      payload: { status: "ACTIVE" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reservation.status).toBe("ACTIVE");
    expect(response.json().reservation.unitId).toBe(unitOne);
  });

  it("refuses a second active reservation on the same unit", async () => {
    const response = await asAlpha("POST", `/reservations/${reservationB1}/status`, {
      payload: { status: "ACTIVE" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("allows the clash only with an authorised override and records who authorised it", async () => {
    const response = await asAlpha("POST", `/reservations/${reservationB1}/status`, {
      payload: {
        status: "ACTIVE",
        override: true,
        overrideNote: "Approved by the sales director.",
      },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reservation.status).toBe("ACTIVE");

    const stored = await asAlpha("GET", `/reservations/${reservationB1}`);
    expect(stored.json().reservation.overrideByUserId).toBe(alpha.userId);
    expect(stored.json().reservation.overrideNote).toBe("Approved by the sales director.");
  });

  it("cancels a reservation with a reason and a refund trail", async () => {
    const response = await asAlpha("POST", `/reservations/${reservationB1}/status`, {
      payload: {
        status: "CANCELLED",
        cancellationReason: "Client withdrew.",
        refundStatus: "REFUNDED",
      },
    });
    expect(response.statusCode).toBe(200);

    const reservation = response.json().reservation;
    expect(reservation.status).toBe("CANCELLED");
    expect(reservation.cancellationReason).toBe("Client withdrew.");
    expect(reservation.refundStatus).toBe("REFUNDED");
  });

  it("activates a reservation on a free unit that is kept out of the portal", async () => {
    const response = await asAlpha("POST", `/reservations/${reservationAHidden}/status`, {
      payload: { status: "ACTIVE" },
    });
    expect(response.statusCode).toBe(200);
    expect(response.json().reservation.status).toBe("ACTIVE");
    expect(response.json().reservation.clientVisible).toBe(false);
  });

  it("denies a role without reservation:read", async () => {
    const response = await asMember("GET", "/reservations");
    expect(response.statusCode).toBe(403);
  });

  it("hides another tenant's reservation", async () => {
    const response = await call("GET", `/reservations/${reservationA1}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("allocations", () => {
  it("issues and accepts an allocation that followed a reservation", async () => {
    const created = await asAlpha("GET", `/allocations/${allocationA}`);
    expect(created.statusCode).toBe(200);
    expect(created.json().allocation.reservationId).toBe(reservationA1);

    const issued = await asAlpha("POST", `/allocations/${allocationA}/status`, {
      payload: { status: "ISSUED" },
    });
    expect(issued.statusCode).toBe(200);
    expect(issued.json().allocation.status).toBe("ISSUED");

    const accepted = await asAlpha("POST", `/allocations/${allocationA}/status`, {
      payload: { status: "ACCEPTED" },
    });
    expect(accepted.statusCode).toBe(200);
    expect(accepted.json().allocation.status).toBe("ACCEPTED");
  });

  it("keeps a direct allocation distinguishable from a reservation-backed one", async () => {
    const direct = await asAlpha("GET", `/allocations/${allocationB}`);
    expect(direct.statusCode).toBe(200);
    expect(direct.json().allocation.reservationId).toBeNull();

    const issued = await asAlpha("POST", `/allocations/${allocationB}/status`, {
      payload: { status: "ISSUED" },
    });
    expect(issued.statusCode).toBe(200);
  });

  it("refuses to accept an allocation that was never issued", async () => {
    const draft = await asAlpha("POST", `/projects/${projectId}/allocations`, {
      payload: { stakeholderId: stakeholderA, unitId: unitOne, clientVisible: true },
    });
    expect(draft.statusCode).toBe(201);
    allocationDraft = draft.json().allocation.id;

    const response = await asAlpha("POST", `/allocations/${allocationDraft}/status`, {
      payload: { status: "ACCEPTED" },
    });
    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("denies a role without allocation:read", async () => {
    const response = await asMember("GET", "/allocations");
    expect(response.statusCode).toBe(403);
  });

  it("hides another tenant's allocation", async () => {
    const response = await call("GET", `/allocations/${allocationA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("transaction documents", () => {
  it("moves a checklist item through review to approval", async () => {
    const created = await asAlpha("GET", `/transaction-documents/${transactionDocA}`);
    expect(created.statusCode).toBe(200);
    expect(created.json().transactionDocument.status).toBe("OUTSTANDING");

    for (const status of ["REQUESTED", "RECEIVED", "APPROVED"]) {
      const response = await asAlpha("POST", `/transaction-documents/${transactionDocA}/status`, {
        payload: { status },
      });
      expect(response.statusCode).toBe(200);
      expect(response.json().transactionDocument.status).toBe(status);
    }
  });

  it("denies a role without transaction_document:read", async () => {
    const response = await asMember("GET", "/transaction-documents");
    expect(response.statusCode).toBe(403);
  });

  it("hides another tenant's transaction document", async () => {
    const response = await call("GET", `/transaction-documents/${transactionDocA}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(response.statusCode).toBe(404);
  });
});

describe("the client's commercial view", () => {
  it("shows the client their visible reservation but hides internal and draft ones", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = response.json().reservations.map((item: { id: string }) => item.id);
    expect(ids).toContain(reservationA1);
    // Kept internal by the organisation, so never surfaced to the client.
    expect(ids).not.toContain(reservationAHidden);
    // Another client's hold never appears here either.
    expect(ids).not.toContain(reservationB1);
  });

  it("shows the client an accepted allocation and hides a draft one", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const allocations = response.json().allocations as { id: string; status: string }[];

    const ids = allocations.map((item) => item.id);
    expect(ids).toContain(allocationA);
    expect(ids).not.toContain(allocationDraft);
    const accepted = allocations.find((item) => item.id === allocationA);
    expect(accepted?.status).toBe("ACCEPTED");
  });

  it("shows the client their checklist and hides the internal row", async () => {
    const response = await asClientA(`/portal/projects/${projectId}`);
    const body = response.json();

    const ids = body.transactionDocuments.map((item: { id: string }) => item.id);
    expect(ids).toContain(transactionDocA);
    expect(ids).not.toContain(transactionDocInternal);

    expect(body.transactionChecklist.total).toBe(1);
    expect(body.transactionChecklist.approved).toBe(1);
    expect(body.transactionChecklist.outstanding).toBe(0);
  });

  it("shows the other client only their own allocation", async () => {
    const response = await asClientB(`/portal/projects/${projectId}`);
    expect(response.statusCode).toBe(200);

    const ids = response.json().allocations.map((item: { id: string }) => item.id);
    expect(ids).toContain(allocationB);
    expect(ids).not.toContain(allocationA);
  });
});
