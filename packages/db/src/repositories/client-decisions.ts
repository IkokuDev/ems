import type {
  ClientDecisionStatus,
  ClientDecisionType,
  ClientVisibility,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Client decision repository: a choice the client is asked to make.
 *
 * A decision carries `organisationId` directly, so staff reads are scoped in one
 * query. It is drafted and reviewed internally, then made available; the portal
 * reads only the caller's own decisions that are marked CLIENT and have been
 * made available. A client variation links to the existing `Variation`, so an
 * approved variation keeps using the established variation rules.
 */

const clientDecisionSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  lifecycleId: true,
  variationId: true,
  title: true,
  description: true,
  type: true,
  status: true,
  visibility: true,
  costImpact: true,
  scheduleImpactDays: true,
  expiresAt: true,
  respondedAt: true,
  respondedByUserId: true,
  decisionNote: true,
  acknowledgedAt: true,
  acknowledgedByUserId: true,
  approvedByUserId: true,
  approvedAt: true,
  sharedAt: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  variation: { select: { id: true, title: true, status: true } },
} satisfies Prisma.ClientDecisionSelect;

export type ClientDecisionRecord = Prisma.ClientDecisionGetPayload<{
  select: typeof clientDecisionSelect;
}>;

export interface ClientDecisionListFilter {
  stakeholderId?: string;
  status?: ClientDecisionStatus;
}

export function listClientDecisionsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ClientDecisionListFilter = {},
) {
  return db.clientDecision.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: clientDecisionSelect,
  });
}

export function listClientDecisionsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.clientDecision.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: clientDecisionSelect,
  });
}

/** Portal view: a client's own decisions that have been made available. */
export function listClientDecisionsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.clientDecision.findMany({
    where: {
      stakeholderId,
      projectId,
      deletedAt: null,
      visibility: "CLIENT",
      status: { notIn: ["DRAFT", "WITHDRAWN"] },
    },
    orderBy: [{ createdAt: "desc" }],
    select: clientDecisionSelect,
  });
}

export function findOwnedClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
) {
  return db.clientDecision.findFirst({
    where: { id: decisionId, organisationId, deletedAt: null },
    select: clientDecisionSelect,
  });
}

/** Portal view: a single of the client's own available decisions, or `null`. */
export function findPortalClientDecision(
  db: PrismaClient,
  stakeholderId: string,
  decisionId: string,
) {
  return db.clientDecision.findFirst({
    where: {
      id: decisionId,
      stakeholderId,
      deletedAt: null,
      visibility: "CLIENT",
      status: { notIn: ["DRAFT", "WITHDRAWN"] },
    },
    select: clientDecisionSelect,
  });
}

export interface ClientDecisionCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId?: string | null;
  variationId?: string | null;
  title: string;
  description?: string | null;
  type?: ClientDecisionType;
  status?: ClientDecisionStatus;
  visibility?: ClientVisibility;
  costImpact?: Prisma.Decimal | number | string | null;
  scheduleImpactDays?: number | null;
  expiresAt?: Date | null;
  createdByUserId?: string | null;
}

export function createClientDecision(db: PrismaClient, input: ClientDecisionCreateInput) {
  return db.clientDecision.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      variationId: input.variationId ?? null,
      title: input.title,
      description: input.description ?? null,
      ...(input.type ? { type: input.type } : {}),
      ...(input.status ? { status: input.status } : {}),
      ...(input.visibility ? { visibility: input.visibility } : {}),
      costImpact: input.costImpact ?? null,
      scheduleImpactDays: input.scheduleImpactDays ?? null,
      expiresAt: input.expiresAt ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: clientDecisionSelect,
  });
}

export interface ClientDecisionUpdateInput {
  title?: string;
  description?: string | null;
  type?: ClientDecisionType;
  variationId?: string | null;
  costImpact?: Prisma.Decimal | number | string | null;
  scheduleImpactDays?: number | null;
  expiresAt?: Date | null;
}

export async function updateClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
  data: ClientDecisionUpdateInput,
) {
  const owned = await findOwnedClientDecision(db, organisationId, decisionId);
  if (!owned) {
    return null;
  }

  return db.clientDecision.update({
    where: { id: decisionId },
    data,
    select: clientDecisionSelect,
  });
}

/** Make a draft decision available to the client. */
export function publishClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
  input: { at: Date; visibility?: ClientVisibility },
) {
  return setClientDecisionStatus(db, organisationId, decisionId, {
    status: "AWAITING_RESPONSE",
    visibility: input.visibility ?? "CLIENT",
    sharedAt: input.at,
  });
}

export function withdrawClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
) {
  return setClientDecisionStatus(db, organisationId, decisionId, { status: "WITHDRAWN" });
}

/** Record the client's answer to a decision they were asked to make. */
export function respondToClientDecision(
  db: PrismaClient,
  stakeholderId: string,
  decisionId: string,
  input: {
    status: Extract<ClientDecisionStatus, "APPROVED" | "REJECTED">;
    note?: string | null;
    byUserId: string;
    at: Date;
  },
) {
  return setPortalClientDecisionStatus(db, stakeholderId, decisionId, {
    status: input.status,
    decisionNote: input.note ?? null,
    respondedByUserId: input.byUserId,
    respondedAt: input.at,
  });
}

/** Record the client's acknowledgement of the revised cost and schedule. */
export function acknowledgeClientDecision(
  db: PrismaClient,
  stakeholderId: string,
  decisionId: string,
  input: { byUserId: string; at: Date },
) {
  return setPortalClientDecisionStatus(db, stakeholderId, decisionId, {
    acknowledgedByUserId: input.byUserId,
    acknowledgedAt: input.at,
  });
}

/** Record the organisation's own decision, e.g. to approve a client variation. */
export function approveClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
  input: { byUserId: string; at: Date },
) {
  return setClientDecisionStatus(db, organisationId, decisionId, {
    status: "APPROVED",
    approvedByUserId: input.byUserId,
    approvedAt: input.at,
  });
}

async function setClientDecisionStatus(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
  data: Prisma.ClientDecisionUncheckedUpdateInput,
) {
  const owned = await findOwnedClientDecision(db, organisationId, decisionId);
  if (!owned) {
    return null;
  }

  return db.clientDecision.update({
    where: { id: decisionId },
    data,
    select: clientDecisionSelect,
  });
}

async function setPortalClientDecisionStatus(
  db: PrismaClient,
  stakeholderId: string,
  decisionId: string,
  data: Prisma.ClientDecisionUncheckedUpdateInput,
) {
  const owned = await findPortalClientDecision(db, stakeholderId, decisionId);
  if (!owned) {
    return null;
  }

  return db.clientDecision.update({
    where: { id: decisionId },
    data,
    select: clientDecisionSelect,
  });
}

export async function softDeleteClientDecision(
  db: PrismaClient,
  organisationId: string,
  decisionId: string,
  at: Date,
) {
  const owned = await findOwnedClientDecision(db, organisationId, decisionId);
  if (!owned) {
    return null;
  }

  return db.clientDecision.update({
    where: { id: decisionId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
