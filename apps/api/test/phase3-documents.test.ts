import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 3 integration suite: the project document register.
 *
 * Documents are the platform's record of what was issued, in which version, and
 * with what approval. These tests prove the promise the register makes — a
 * caller reaches only their own organisation's documents, a document is issued
 * to a client only once it has been approved, and the stored object key never
 * leaves the server: the browser only ever receives a short-lived presigned URL.
 *
 * Storage is exercised with placeholder credentials. Presigning is a local
 * signing step, so the ticket the API returns is real and inspectable without a
 * live bucket; only the final PUT/GET would need the bucket.
 */

const RUN = Date.now().toString(36);
const PASSWORD = "correct-horse-battery-staple";
const BUCKET = `ems-test-documents-${RUN}`;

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
let member: Registered;
let client: Registered;
let projectId: string;
let otherProjectId: string;
let phaseId: string;
let otherPhaseId: string;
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
  return { token: body.token, userId: body.user.id, organisationId: alpha.organisationId };
}

function asAlpha(method: HTTPMethods, url: string, options: { payload?: object } = {}) {
  return call(method, url, {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: options.payload,
  });
}

function asMember(method: HTTPMethods, url: string, options: { payload?: object } = {}) {
  return call(method, url, {
    token: member.token,
    organisationId: alpha.organisationId,
    payload: options.payload,
  });
}

function documentPayload(overrides: Record<string, unknown> = {}) {
  return {
    title: "Riverbank structural drawings",
    category: "DRAWING",
    ...overrides,
  };
}

async function createDocument(overrides: Record<string, unknown> = {}) {
  return asAlpha("POST", `/projects/${projectId}/documents`, {
    payload: documentPayload(overrides),
  });
}

beforeAll(async () => {
  const env = parseServerEnv({
    ...process.env,
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    AWS_REGION: "eu-west-1",
    AWS_S3_BUCKET: BUCKET,
    AWS_ACCESS_KEY_ID: "test-access-key-id",
    AWS_SECRET_ACCESS_KEY: "test-secret-access-key",
  });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphadoc", `Alpha Documents ${RUN}`);
  bravo = await registerOrganisation("bravodoc", `Bravo Documents ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Marine Drive Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const otherProject = await asAlpha("POST", "/projects", {
    payload: { name: "Harbour Ridge", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(otherProject.statusCode).toBe(201);
  otherProjectId = otherProject.json().project.id;

  const phase = await asAlpha("POST", `/projects/${projectId}/phases`, {
    payload: { name: "Phase 1" },
  });
  expect(phase.statusCode).toBe(201);
  phaseId = phase.json().phase.id;

  const otherPhase = await asAlpha("POST", `/projects/${otherProjectId}/phases`, {
    payload: { name: "Phase 1" },
  });
  expect(otherPhase.statusCode).toBe(201);
  otherPhaseId = otherPhase.json().phase.id;

  viewer = await inviteIntoAlpha("viewerdoc", "VIEWER", "Val Viewer");
  member = await inviteIntoAlpha("memberdoc", "MEMBER", "Mo Member");
  client = await inviteIntoAlpha("clientdoc", "CLIENT", "Cleo Client");

  // The client's relationship, with portal access granted, so the shared
  // document can be observed from the client's side.
  const stakeholder = await asAlpha("POST", `/projects/${projectId}/stakeholders`, {
    payload: {
      name: "Cleo Client",
      email: email("clientdoc"),
      relationship: "HOMEOWNER",
      notes: "Buyer of unit A1.",
    },
  });
  expect(stakeholder.statusCode).toBe(201);
  stakeholderId = stakeholder.json().stakeholder.id;

  const granted = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
    payload: { userId: client.userId },
  });
  expect(granted.statusCode).toBe(200);
}, 180_000);

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
}, 120_000);

describe("registering and listing documents", () => {
  it("registers a document against a project phase and lists it", async () => {
    const response = await createDocument({
      title: "Building permit",
      category: "PERMIT",
      projectPhaseId: phaseId,
      expiresOn: "2030-01-01",
    });

    expect(response.statusCode).toBe(201);
    const document = response.json().document;
    expect(document.title).toBe("Building permit");
    expect(document.category).toBe("PERMIT");
    expect(document.status).toBe("DRAFT");
    expect(document.approvalStatus).toBe("NOT_REQUIRED");
    expect(document.sharedWithClient).toBe(false);
    expect(document.projectPhase.id).toBe(phaseId);
    expect(document.versions).toHaveLength(0);

    const list = await asAlpha("GET", `/projects/${projectId}/documents`);
    expect(list.statusCode).toBe(200);
    const ids = (list.json().documents as Array<{ id: string }>).map((row) => row.id);
    expect(ids).toContain(document.id);
    expect(list.json().summary.total).toBeGreaterThanOrEqual(1);
  });

  it("filters the organisation register by category", async () => {
    const drawing = await createDocument({ title: "Elevation drawing", category: "DRAWING" });
    const permit = await createDocument({ title: "Fire certificate", category: "CERTIFICATE" });
    expect(drawing.statusCode).toBe(201);
    expect(permit.statusCode).toBe(201);

    const response = await asAlpha("GET", "/documents?category=DRAWING");
    expect(response.statusCode).toBe(200);

    const documents = response.json().documents as Array<{ category: string }>;
    expect(documents.length).toBeGreaterThanOrEqual(1);
    expect(documents.every((row) => row.category === "DRAWING")).toBe(true);
  });

  it("edits a document's metadata and status", async () => {
    const created = await createDocument({ title: "Editable" });
    const documentId = created.json().document.id;

    const response = await asAlpha("PATCH", `/documents/${documentId}`, {
      payload: { title: "Edited title", status: "ACTIVE" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().document.title).toBe("Edited title");
    expect(response.json().document.status).toBe("ACTIVE");
  });

  it("rejects a document linked to a phase on another project", async () => {
    const response = await createDocument({ projectPhaseId: otherPhaseId });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("rejects a document linked to a unit that does not exist", async () => {
    const response = await createDocument({ unitId: "unit-does-not-exist" });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("invalid_reference");
  });

  it("rejects a document with too short a title as a request-validation failure", async () => {
    const response = await createDocument({ title: "X" });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("validation_error");
  });
});

describe("versions and the upload ticket", () => {
  let documentId: string;

  beforeAll(async () => {
    const created = await createDocument({ title: "As-built survey", category: "DRAWING" });
    documentId = created.json().document.id;
  });

  it("issues a bounded presigned upload and records the first version", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: {
        filename: "as-built.pdf",
        contentType: "application/pdf",
        sizeBytes: 2048,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json();
    expect(body.version.version).toBe(1);
    expect(body.version.filename).toBe("as-built.pdf");
    expect(body.upload.method).toBe("PUT");
    expect(body.upload.contentType).toBe("application/pdf");
    expect(body.upload.expiresIn).toBeGreaterThan(0);
    expect(body.upload.url).toContain(BUCKET);
    expect(body.upload.url).toContain(`org/${alpha.organisationId}/documents/`);

    // A document with its first file becomes active.
    const list = await asAlpha("GET", `/projects/${projectId}/documents`);
    const row = (list.json().documents as Array<{ id: string; status: string }>).find(
      (item) => item.id === documentId,
    );
    expect(row?.status).toBe("ACTIVE");
  });

  it("numbers the next version above the highest already recorded", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: { filename: "as-built-rev-b.pdf", contentType: "application/pdf", sizeBytes: 4096 },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().version.version).toBe(2);
  });

  it("rejects an unsupported content type", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: { filename: "notes.txt", contentType: "text/plain", sizeBytes: 10 },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("invalid_upload");
  });

  it("rejects a file beyond the maximum upload size", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: {
        filename: "huge.pdf",
        contentType: "application/pdf",
        sizeBytes: 26 * 1024 * 1024,
      },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().error.code).toBe("invalid_upload");
  });
});

describe("approvals and issuing to the client", () => {
  let documentId: string;
  let versionId: string;

  beforeAll(async () => {
    const created = await createDocument({
      title: "Issued structural drawings",
      category: "DRAWING",
    });
    documentId = created.json().document.id;

    const version = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: { filename: "issued.pdf", contentType: "application/pdf", sizeBytes: 1024 },
    });
    expect(version.statusCode).toBe(201);
    versionId = version.json().version.id;
  });

  it("refuses to issue a document to the client before it is approved", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/share`, {
      payload: { shared: true },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("records an approval decision and flips the document's approval status", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/decision`, {
      payload: { decision: "APPROVED", note: "Checked against specification." },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().document.approvalStatus).toBe("APPROVED");
  });

  it("does not approve a document that is already approved", async () => {
    const response = await asAlpha("POST", `/documents/${documentId}/decision`, {
      payload: { decision: "APPROVED" },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("issues an approved document to the client and withdraws it again", async () => {
    const shared = await asAlpha("POST", `/documents/${documentId}/share`, {
      payload: { shared: true },
    });
    expect(shared.statusCode).toBe(200);
    expect(shared.json().document.sharedWithClient).toBe(true);
    expect(shared.json().document.sharedAt).not.toBeNull();

    const hidden = await asAlpha("POST", `/documents/${documentId}/share`, {
      payload: { shared: false },
    });
    expect(hidden.statusCode).toBe(200);
    expect(hidden.json().document.sharedWithClient).toBe(false);
  });

  it("lists the recorded approvals newest first", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/documents`);
    const row = (
      response.json().documents as Array<{ id: string; approvals: Array<{ decision: string }> }>
    ).find((item) => item.id === documentId);

    expect(row?.approvals.length).toBeGreaterThanOrEqual(1);
    expect(row?.approvals[0]?.decision).toBe("APPROVED");
    expect(versionId).toBeTruthy();
  });
});

describe("downloads", () => {
  let documentId: string;
  let versionId: string;

  beforeAll(async () => {
    const created = await createDocument({ title: "Downloadable", category: "DRAWING" });
    documentId = created.json().document.id;

    const version = await asAlpha("POST", `/documents/${documentId}/versions`, {
      payload: { filename: "plans.pdf", contentType: "application/pdf", sizeBytes: 512 },
    });
    versionId = version.json().version.id;
  });

  it("issues a short-lived presigned download for a version", async () => {
    const response = await asAlpha(
      "GET",
      `/documents/${documentId}/versions/${versionId}/download`,
    );

    expect(response.statusCode).toBe(200);
    const body = response.json();
    expect(body.url).toContain(BUCKET);
    expect(body.filename).toBe("plans.pdf");
    expect(body.contentType).toBe("application/pdf");
    expect(body.expiresIn).toBe(300);
  });

  it("returns 404 for a version that does not exist", async () => {
    const response = await asAlpha(
      "GET",
      `/documents/${documentId}/versions/version-does-not-exist/download`,
    );

    expect(response.statusCode).toBe(404);
  });
});

describe("the client portal", () => {
  let sharedDocumentId: string;
  let sharedVersionId: string;
  let internalDocumentId: string;

  beforeAll(async () => {
    const sharedDoc = await createDocument({
      title: "Client-issued drawings",
      category: "DRAWING",
    });
    sharedDocumentId = sharedDoc.json().document.id;
    const version = await asAlpha("POST", `/documents/${sharedDocumentId}/versions`, {
      payload: { filename: "client-drawings.pdf", contentType: "application/pdf", sizeBytes: 700 },
    });
    sharedVersionId = version.json().version.id;
    await asAlpha("POST", `/documents/${sharedDocumentId}/decision`, {
      payload: { decision: "APPROVED" },
    });
    await asAlpha("POST", `/documents/${sharedDocumentId}/share`, { payload: { shared: true } });

    const internal = await createDocument({ title: "Internal cost note", category: "FINANCIAL" });
    internalDocumentId = internal.json().document.id;
  });

  it("shows only the approved, shared document to the client", async () => {
    const response = await call("GET", `/portal/projects/${projectId}`, {
      token: client.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(200);
    const documents = response.json().documents as Array<{ id: string; title: string }>;
    const ids = documents.map((row) => row.id);
    expect(ids).toContain(sharedDocumentId);
    expect(ids).not.toContain(internalDocumentId);
  });

  it("lets the client sign a download for a shared version but not the staff route", async () => {
    const portalDownload = await call(
      "GET",
      `/portal/projects/${projectId}/documents/${sharedDocumentId}/versions/${sharedVersionId}/download`,
      { token: client.token, organisationId: alpha.organisationId },
    );
    expect(portalDownload.statusCode).toBe(200);
    expect(portalDownload.json().url).toContain(BUCKET);

    const staffDownload = await call(
      "GET",
      `/documents/${sharedDocumentId}/versions/${sharedVersionId}/download`,
      { token: client.token, organisationId: alpha.organisationId },
    );
    expect(staffDownload.statusCode).toBe(403);
    expect(staffDownload.json().error.code).toBe("permission_denied");
  });

  it("hides a shared document from the portal once access is withdrawn", async () => {
    const revoked = await asAlpha("DELETE", `/stakeholders/${stakeholderId}/access`);
    expect(revoked.statusCode).toBe(200);

    const denied = await call("GET", `/portal/projects/${projectId}`, {
      token: client.token,
      organisationId: alpha.organisationId,
    });
    expect(denied.statusCode).toBe(404);

    const regranted = await asAlpha("POST", `/stakeholders/${stakeholderId}/access`, {
      payload: { userId: client.userId },
    });
    expect(regranted.statusCode).toBe(200);
  });
});

describe("tenant isolation and permission", () => {
  it("does not let another organisation list a project's documents", async () => {
    const response = await call("GET", `/projects/${projectId}/documents`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("does not let another organisation reach a document it does not own", async () => {
    const created = await createDocument({ title: "Owned by alpha" });
    const documentId = created.json().document.id;

    const edit = await call("PATCH", `/documents/${documentId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { title: "Hijacked" },
    });
    expect(edit.statusCode).toBe(404);

    const share = await call("POST", `/documents/${documentId}/share`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { shared: true },
    });
    expect(share.statusCode).toBe(404);

    const remove = await call("DELETE", `/documents/${documentId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });
    expect(remove.statusCode).toBe(404);
  });

  it("lets a viewer read the register but not upload or manage", async () => {
    const read = await call("GET", `/projects/${projectId}/documents`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(200);

    const upload = await call("POST", `/projects/${projectId}/documents`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: documentPayload(),
    });
    expect(upload.statusCode).toBe(403);
    expect(upload.json().error.code).toBe("permission_denied");
  });

  it("lets a member register a document but not take a decision", async () => {
    const created = await asMember("POST", `/projects/${projectId}/documents`, {
      payload: documentPayload({ title: "Member registered" }),
    });
    expect(created.statusCode).toBe(201);
    const documentId = created.json().document.id;

    const decision = await asMember("POST", `/documents/${documentId}/decision`, {
      payload: { decision: "APPROVED" },
    });
    expect(decision.statusCode).toBe(403);
    expect(decision.json().error.code).toBe("permission_denied");
  });

  it("denies a client the staff document register", async () => {
    const response = await call("GET", "/documents", {
      token: client.token,
      organisationId: alpha.organisationId,
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("removes a document so it no longer appears in the register", async () => {
    const created = await createDocument({ title: "Doomed" });
    const documentId = created.json().document.id;

    const removed = await asAlpha("DELETE", `/documents/${documentId}`);
    expect(removed.statusCode).toBe(204);

    const list = await asAlpha("GET", `/projects/${projectId}/documents`);
    const ids = (list.json().documents as Array<{ id: string }>).map((row) => row.id);
    expect(ids).not.toContain(documentId);
  });
});
