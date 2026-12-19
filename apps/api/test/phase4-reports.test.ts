import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FastifyInstance, HTTPMethods } from "fastify";
import { prisma } from "@ems/db";
import { parseServerEnv } from "@ems/config";
import { buildApp } from "../src/app";

/**
 * Phase 4 integration suite: report templates and generated reports.
 *
 * Proves the reporting rules the platform promises: a template is a reusable
 * shape owned by the organisation; a report is generated against a project and
 * moves from draft, to approved, to shared; its content is frozen once approved;
 * a client only ever sees a report that has been approved and shared; and
 * neither record can be reached from another organisation.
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

interface ReportTemplate {
  id: string;
  organisationId: string;
  name: string;
  kind: string;
  description: string | null;
  sections: string[];
  isActive: boolean;
  createdByUserId: string | null;
}

interface Report {
  id: string;
  projectId: string;
  templateId: string | null;
  title: string;
  kind: string;
  periodLabel: string;
  status: string;
  summary: string;
  highlights: string[];
  progressPercent: number | null;
  approvedByUserId: string | null;
  approvedAt: string | null;
  sharedWithClient: boolean;
  sharedAt: string | null;
}

let app: FastifyInstance;
let alpha: Registered;
let bravo: Registered;
let viewer: Registered;
let projectId: string;
let templateId: string;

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

function asAlpha(method: HTTPMethods, url: string, options: { payload?: object } = {}) {
  return call(method, url, {
    token: alpha.token,
    organisationId: alpha.organisationId,
    payload: options.payload,
  });
}

beforeAll(async () => {
  const env = parseServerEnv({ ...process.env, NODE_ENV: "test", LOG_LEVEL: "silent" });
  app = await buildApp({ env });

  alpha = await registerOrganisation("alphar", `Alpha Reports ${RUN}`);
  bravo = await registerOrganisation("bravor", `Bravo Reports ${RUN}`);

  const project = await asAlpha("POST", "/projects", {
    payload: { name: "Riverside Estate", type: "RESIDENTIAL", status: "ACTIVE" },
  });
  expect(project.statusCode).toBe(201);
  projectId = project.json().project.id;

  const invitation = await asAlpha("POST", "/invitations", {
    payload: { email: email("viewerr"), role: "VIEWER" },
  });
  expect(invitation.statusCode).toBe(201);

  const accepted = await call("POST", "/invitations/accept", {
    payload: { token: invitation.json().acceptToken, name: "Val Viewer", password: PASSWORD },
  });
  expect(accepted.statusCode).toBe(200);

  const body = accepted.json();
  viewer = {
    token: body.token,
    userId: body.user.id,
    organisationId: alpha.organisationId,
  };
});

afterAll(async () => {
  await prisma.organisation.deleteMany({ where: { slug: { contains: RUN } } });
  await prisma.user.deleteMany({ where: { email: { contains: RUN } } });
  await app.close();
  await prisma.$disconnect();
});

describe("report templates", () => {
  it("lists none for a fresh organisation", async () => {
    const response = await asAlpha("GET", "/report-templates");
    expect(response.statusCode).toBe(200);
    expect(response.json().reportTemplates).toHaveLength(0);
  });

  it("creates a reusable template owned by the organisation", async () => {
    const response = await asAlpha("POST", "/report-templates", {
      payload: {
        name: "Weekly site report",
        kind: "WEEKLY",
        description: "The standard weekly shape.",
        sections: ["Progress", "  ", "Risks", "Next week"],
      },
    });

    expect(response.statusCode).toBe(201);
    const template = response.json().reportTemplate as ReportTemplate;
    templateId = template.id;

    expect(template.organisationId).toBe(alpha.organisationId);
    expect(template.sections).toEqual(["Progress", "Risks", "Next week"]);
    expect(template.isActive).toBe(true);
    expect(template.createdByUserId).toBe(alpha.userId);
  });

  it("rejects a template with no usable sections", async () => {
    const response = await asAlpha("POST", "/report-templates", {
      payload: { name: "Empty shape", kind: "WEEKLY", sections: [" ", ""] },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("edits a template", async () => {
    const response = await asAlpha("PATCH", `/report-templates/${templateId}`, {
      payload: { name: "Weekly progress report", isActive: false },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().reportTemplate.name).toBe("Weekly progress report");
    expect(response.json().reportTemplate.isActive).toBe(false);
  });

  it("never exposes one organisation's templates to another", async () => {
    const response = await call("GET", "/report-templates", {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().reportTemplates).toHaveLength(0);
  });

  it("returns 404 when another organisation edits a template by id", async () => {
    const response = await call("PATCH", `/report-templates/${templateId}`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: { name: "Hostile rename" },
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer who may read but not generate", async () => {
    const read = await call("GET", "/report-templates", {
      token: viewer.token,
      organisationId: alpha.organisationId,
    });
    expect(read.statusCode).toBe(200);

    const write = await call("POST", "/report-templates", {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: { name: "Viewer template", kind: "WEEKLY", sections: ["Intro"] },
    });
    expect(write.statusCode).toBe(403);
    expect(write.json().error.code).toBe("permission_denied");
  });
});

describe("generating a report", () => {
  let report: Report;

  it("produces a draft snapshot for the project", async () => {
    const response = await asAlpha("POST", `/projects/${projectId}/reports`, {
      payload: {
        templateId,
        title: "Week 12 progress",
        kind: "WEEKLY",
        periodLabel: "Week 12",
        summary: "Block A has been roofed and the site was busy all week.",
        highlights: ["Roofing complete on Block A", "  ", "Piling started on Block B"],
        progressPercent: 42,
      },
    });

    expect(response.statusCode).toBe(201);
    report = response.json().report as Report;

    expect(report.status).toBe("DRAFT");
    expect(report.templateId).toBe(templateId);
    expect(report.highlights).toEqual(["Roofing complete on Block A", "Piling started on Block B"]);
    expect(report.sharedWithClient).toBe(false);
    expect(report.approvedAt).toBeNull();
  });

  it("edits a draft report", async () => {
    const response = await asAlpha("PATCH", `/reports/${report.id}`, {
      payload: { progressPercent: 45, summary: "Revised summary." },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().report.progressPercent).toBe(45);
    expect(response.json().report.summary).toBe("Revised summary.");
  });

  it("cannot share a report that has not been approved", async () => {
    const response = await asAlpha("POST", `/reports/${report.id}/share`, {
      payload: { shared: true },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("approves a draft and records the decision", async () => {
    const response = await asAlpha("POST", `/reports/${report.id}/approve`);
    expect(response.statusCode).toBe(200);
    expect(response.json().report.status).toBe("APPROVED");
    expect(response.json().report.approvedByUserId).toBe(alpha.userId);
    expect(response.json().report.approvedAt).not.toBeNull();
  });

  it("freezes the content once approved", async () => {
    const response = await asAlpha("PATCH", `/reports/${report.id}`, {
      payload: { summary: "Quietly rewritten after sign-off." },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json().error.code).toBe("domain_rule_violation");
  });

  it("shares an approved report with the client", async () => {
    const response = await asAlpha("POST", `/reports/${report.id}/share`, {
      payload: { shared: true },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().report.sharedWithClient).toBe(true);
    expect(response.json().report.status).toBe("SHARED");
    expect(response.json().report.sharedAt).not.toBeNull();
  });

  it("records the decision in the audit trail", async () => {
    const response = await asAlpha("GET", "/audit?entityType=report");
    expect(response.statusCode).toBe(200);

    const { events } = response.json();
    expect(events.some((event: { action: string }) => event.action === "report.approved")).toBe(
      true,
    );
    expect(events.some((event: { action: string }) => event.action === "report.shared")).toBe(true);
  });

  it("lists the report against its project", async () => {
    const response = await asAlpha("GET", `/projects/${projectId}/reports`);
    expect(response.statusCode).toBe(200);

    const { reports } = response.json();
    expect(reports.some((item: Report) => item.id === report.id)).toBe(true);
  });

  it("removes only a draft report", async () => {
    const draft = await asAlpha("POST", `/projects/${projectId}/reports`, {
      payload: {
        title: "Abandoned draft",
        kind: "WEEKLY",
        periodLabel: "Week 13",
        summary: "To be removed.",
        highlights: [],
      },
    });
    expect(draft.statusCode).toBe(201);
    const draftId = draft.json().report.id as string;

    const removed = await asAlpha("DELETE", `/reports/${draftId}`);
    expect(removed.statusCode).toBe(204);

    const frozen = await asAlpha("DELETE", `/reports/${report.id}`);
    expect(frozen.statusCode).toBe(422);
    expect(frozen.json().error.code).toBe("domain_rule_violation");
  });
});

describe("tenant isolation and permission", () => {
  it("never exposes one organisation's reports to another", async () => {
    const response = await call("GET", `/projects/${projectId}/reports`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
    });

    expect(response.statusCode).toBe(404);
  });

  it("returns 404 when another organisation generates a report on the project", async () => {
    const response = await call("POST", `/projects/${projectId}/reports`, {
      token: bravo.token,
      organisationId: bravo.organisationId,
      payload: {
        title: "Hostile report",
        kind: "WEEKLY",
        periodLabel: "Week 1",
        summary: "Not yours.",
        highlights: [],
      },
    });

    expect(response.statusCode).toBe(404);
  });

  it("denies a viewer the generate surface", async () => {
    const response = await call("POST", `/projects/${projectId}/reports`, {
      token: viewer.token,
      organisationId: alpha.organisationId,
      payload: {
        title: "Viewer report",
        kind: "WEEKLY",
        periodLabel: "Week 1",
        summary: "Should be refused.",
        highlights: [],
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json().error.code).toBe("permission_denied");
  });

  it("refuses an unauthenticated write", async () => {
    const response = await call("POST", "/report-templates", {
      organisationId: alpha.organisationId,
      payload: { name: "Anonymous template", kind: "WEEKLY", sections: ["Intro"] },
    });

    expect(response.statusCode).toBe(401);
  });
});
