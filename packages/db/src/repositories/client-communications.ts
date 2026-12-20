import type {
  ClientCommunicationCategory,
  ClientCommunicationChannel,
  ClientCommunicationStatus,
  ClientVisibility,
  DelayReasonCategory,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Client communication repository: the messages an organisation sends a client.
 *
 * A communication carries `organisationId` directly, so staff reads are scoped
 * in one query. The portal reads the same rows through the caller's own
 * stakeholder relationship, and only those that are both shared and marked
 * CLIENT — a draft or an internal note never reaches a client. A delay notice
 * keeps the original date beside the revised one, and links to the notice it
 * supersedes, so a committed date is never silently overwritten.
 */

const clientCommunicationSelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  lifecycleId: true,
  category: true,
  channel: true,
  subject: true,
  body: true,
  status: true,
  visibility: true,
  requiresAcknowledgement: true,
  acknowledgedAt: true,
  acknowledgedByUserId: true,
  supersedesCommunicationId: true,
  originalCommitmentDate: true,
  revisedCommitmentDate: true,
  delayReason: true,
  approvedByUserId: true,
  approvedAt: true,
  sharedByUserId: true,
  sharedAt: true,
  revokedByUserId: true,
  revokedAt: true,
  externalRef: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  approvedBy: { select: { id: true, name: true, email: true } },
  sharedBy: { select: { id: true, name: true, email: true } },
  acknowledgedBy: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientCommunicationSelect;

export type ClientCommunicationRecord = Prisma.ClientCommunicationGetPayload<{
  select: typeof clientCommunicationSelect;
}>;

export interface ClientCommunicationListFilter {
  stakeholderId?: string;
  status?: ClientCommunicationStatus;
  category?: ClientCommunicationCategory;
}

/** Staff view: every live communication on one project, internal ones included. */
export function listClientCommunicationsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ClientCommunicationListFilter = {},
) {
  return db.clientCommunication.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.stakeholderId ? { stakeholderId: filter.stakeholderId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.category ? { category: filter.category } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: clientCommunicationSelect,
  });
}

export function listClientCommunicationsForStakeholder(
  db: PrismaClient,
  organisationId: string,
  stakeholderId: string,
) {
  return db.clientCommunication.findMany({
    where: { organisationId, stakeholderId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: clientCommunicationSelect,
  });
}

/** Portal view: a client's own shared, client-marked communications. */
export function listClientCommunicationsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.clientCommunication.findMany({
    where: {
      stakeholderId,
      projectId,
      deletedAt: null,
      status: "SHARED",
      visibility: "CLIENT",
    },
    orderBy: [{ sharedAt: "desc" }, { createdAt: "desc" }],
    select: clientCommunicationSelect,
  });
}

export function findOwnedClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
) {
  return db.clientCommunication.findFirst({
    where: { id: communicationId, organisationId, deletedAt: null },
    select: clientCommunicationSelect,
  });
}

/** Portal view: a single of the client's own shared communications, or `null`. */
export function findPortalClientCommunication(
  db: PrismaClient,
  stakeholderId: string,
  communicationId: string,
) {
  return db.clientCommunication.findFirst({
    where: {
      id: communicationId,
      stakeholderId,
      deletedAt: null,
      status: "SHARED",
      visibility: "CLIENT",
    },
    select: clientCommunicationSelect,
  });
}

export interface ClientCommunicationCreateInput {
  organisationId: string;
  projectId: string;
  stakeholderId: string;
  lifecycleId?: string | null;
  category?: ClientCommunicationCategory;
  channel?: ClientCommunicationChannel;
  subject: string;
  body: string;
  status?: ClientCommunicationStatus;
  visibility?: ClientVisibility;
  requiresAcknowledgement?: boolean;
  supersedesCommunicationId?: string | null;
  originalCommitmentDate?: Date | null;
  revisedCommitmentDate?: Date | null;
  delayReason?: DelayReasonCategory | null;
  externalRef?: string | null;
  createdByUserId?: string | null;
}

export function createClientCommunication(db: PrismaClient, input: ClientCommunicationCreateInput) {
  return db.clientCommunication.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId,
      stakeholderId: input.stakeholderId,
      lifecycleId: input.lifecycleId ?? null,
      ...(input.category ? { category: input.category } : {}),
      ...(input.channel ? { channel: input.channel } : {}),
      subject: input.subject,
      body: input.body,
      ...(input.status ? { status: input.status } : {}),
      ...(input.visibility ? { visibility: input.visibility } : {}),
      requiresAcknowledgement: input.requiresAcknowledgement ?? false,
      supersedesCommunicationId: input.supersedesCommunicationId ?? null,
      originalCommitmentDate: input.originalCommitmentDate ?? null,
      revisedCommitmentDate: input.revisedCommitmentDate ?? null,
      delayReason: input.delayReason ?? null,
      externalRef: input.externalRef ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: clientCommunicationSelect,
  });
}

export interface ClientCommunicationUpdateInput {
  category?: ClientCommunicationCategory;
  channel?: ClientCommunicationChannel;
  subject?: string;
  body?: string;
  visibility?: ClientVisibility;
  requiresAcknowledgement?: boolean;
  supersedesCommunicationId?: string | null;
  originalCommitmentDate?: Date | null;
  revisedCommitmentDate?: Date | null;
  delayReason?: DelayReasonCategory | null;
  externalRef?: string | null;
}

export async function updateClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  data: ClientCommunicationUpdateInput,
) {
  const owned = await findOwnedClientCommunication(db, organisationId, communicationId);
  if (!owned) {
    return null;
  }

  return db.clientCommunication.update({
    where: { id: communicationId },
    data,
    select: clientCommunicationSelect,
  });
}

export async function setClientCommunicationStatus(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  data: Prisma.ClientCommunicationUncheckedUpdateInput,
) {
  const owned = await findOwnedClientCommunication(db, organisationId, communicationId);
  if (!owned) {
    return null;
  }

  return db.clientCommunication.update({
    where: { id: communicationId },
    data,
    select: clientCommunicationSelect,
  });
}

/** Send a draft for review. */
export function submitClientCommunicationForReview(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
) {
  return setClientCommunicationStatus(db, organisationId, communicationId, { status: "IN_REVIEW" });
}

/** Approve a communication, stamping who approved it and when. */
export function approveClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  input: { byUserId: string; at: Date },
) {
  return setClientCommunicationStatus(db, organisationId, communicationId, {
    status: "APPROVED",
    approvedByUserId: input.byUserId,
    approvedAt: input.at,
  });
}

/** Share an approved communication with the client. */
export function shareClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  input: { byUserId: string; at: Date; visibility?: ClientVisibility },
) {
  return setClientCommunicationStatus(db, organisationId, communicationId, {
    status: "SHARED",
    sharedByUserId: input.byUserId,
    sharedAt: input.at,
    ...(input.visibility ? { visibility: input.visibility } : {}),
  });
}

/** Withdraw a shared communication from the portal, keeping the record. */
export function revokeClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  input: { byUserId: string; at: Date },
) {
  return setClientCommunicationStatus(db, organisationId, communicationId, {
    status: "REVOKED",
    revokedByUserId: input.byUserId,
    revokedAt: input.at,
  });
}

/** Record the client's acknowledgement of a shared communication. */
export async function acknowledgeClientCommunication(
  db: PrismaClient,
  stakeholderId: string,
  communicationId: string,
  input: { byUserId: string; at: Date },
) {
  const owned = await findPortalClientCommunication(db, stakeholderId, communicationId);
  if (!owned) {
    return null;
  }

  return db.clientCommunication.update({
    where: { id: communicationId },
    data: {
      status: "SHARED",
      acknowledgedByUserId: input.byUserId,
      acknowledgedAt: input.at,
    },
    select: clientCommunicationSelect,
  });
}

export async function softDeleteClientCommunication(
  db: PrismaClient,
  organisationId: string,
  communicationId: string,
  at: Date,
) {
  const owned = await findOwnedClientCommunication(db, organisationId, communicationId);
  if (!owned) {
    return null;
  }

  return db.clientCommunication.update({
    where: { id: communicationId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, subject: true },
  });
}
