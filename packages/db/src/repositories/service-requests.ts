import type {
  Prisma,
  PrismaClient,
  ServiceRequestCategory,
  ServiceRequestPriority,
  ServiceRequestStatus,
} from "@prisma/client";

/**
 * Service-request repository: a job raised against a private unit or a shared
 * estate asset — never both, never neither. The target is what the work is
 * about, so a request can be for a resident's front door or the estate road.
 *
 * A request hangs off a project, so every staff read and write is filtered
 * through the owning project's organisation. The portal reads the same rows
 * through the caller's own stakeholder relationship.
 */

const serviceRequestSelect = {
  id: true,
  projectId: true,
  unitId: true,
  estateAssetId: true,
  stakeholderId: true,
  title: true,
  description: true,
  category: true,
  priority: true,
  status: true,
  raisedByUserId: true,
  assignedToUserId: true,
  acknowledgedAt: true,
  acknowledgedByUserId: true,
  resolvedAt: true,
  resolvedByUserId: true,
  resolutionNote: true,
  closedAt: true,
  cancelledAt: true,
  cancellationReason: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  unit: { select: { id: true, name: true } },
  estateAsset: { select: { id: true, name: true, category: true } },
  stakeholder: { select: { id: true, name: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  acknowledgedBy: { select: { id: true, name: true } },
  resolvedBy: { select: { id: true, name: true } },
} satisfies Prisma.ServiceRequestSelect;

export type ServiceRequestRecord = Prisma.ServiceRequestGetPayload<{
  select: typeof serviceRequestSelect;
}>;

export interface ServiceRequestListFilter {
  status?: ServiceRequestStatus;
}

/** Staff view: every live service request on one project. */
export function listServiceRequestsForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ServiceRequestListFilter = {},
) {
  return db.serviceRequest.findMany({
    where: {
      projectId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
      ...(filter.status ? { status: filter.status } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: serviceRequestSelect,
  });
}

/** Portal view: the requests tied to a client's own relationship. */
export function listServiceRequestsForPortal(
  db: PrismaClient,
  stakeholderId: string,
  projectId: string,
) {
  return db.serviceRequest.findMany({
    where: { stakeholderId, projectId, deletedAt: null },
    orderBy: [{ createdAt: "desc" }],
    select: serviceRequestSelect,
  });
}

export function findOwnedServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
) {
  return db.serviceRequest.findFirst({
    where: {
      id: serviceRequestId,
      deletedAt: null,
      project: { organisationId, deletedAt: null },
    },
    select: serviceRequestSelect,
  });
}

/** Portal view: one of the client's own requests, or `null`. */
export function findPortalServiceRequest(
  db: PrismaClient,
  stakeholderId: string,
  serviceRequestId: string,
) {
  return db.serviceRequest.findFirst({
    where: { id: serviceRequestId, stakeholderId, deletedAt: null },
    select: serviceRequestSelect,
  });
}

export interface ServiceRequestCreateInput {
  projectId: string;
  unitId?: string | null;
  estateAssetId?: string | null;
  stakeholderId?: string | null;
  title: string;
  description?: string | null;
  category?: ServiceRequestCategory;
  priority?: ServiceRequestPriority;
  status?: ServiceRequestStatus;
  raisedByUserId?: string | null;
  createdByUserId?: string | null;
}

export function createServiceRequest(db: PrismaClient, input: ServiceRequestCreateInput) {
  return db.serviceRequest.create({
    data: {
      projectId: input.projectId,
      unitId: input.unitId ?? null,
      estateAssetId: input.estateAssetId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      title: input.title,
      description: input.description ?? null,
      ...(input.category ? { category: input.category } : {}),
      ...(input.priority ? { priority: input.priority } : {}),
      ...(input.status ? { status: input.status } : {}),
      raisedByUserId: input.raisedByUserId ?? null,
      createdByUserId: input.createdByUserId ?? null,
    },
    select: serviceRequestSelect,
  });
}

export interface ServiceRequestUpdateInput {
  title?: string;
  description?: string | null;
  category?: ServiceRequestCategory;
  priority?: ServiceRequestPriority;
  assignedToUserId?: string | null;
}

export async function updateServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  data: ServiceRequestUpdateInput,
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data,
    select: serviceRequestSelect,
  });
}

/** Assign a request, or clear the assignee by passing `null`. */
export async function assignServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  assignedToUserId: string | null,
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: { assignedToUserId },
    select: serviceRequestSelect,
  });
}

/** Move a request into its working state and stamp the acknowledgement. */
export async function acknowledgeServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  input: { acknowledgedByUserId: string; at: Date },
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: {
      status: "ACKNOWLEDGED",
      acknowledgedByUserId: input.acknowledgedByUserId,
      acknowledgedAt: input.at,
    },
    select: serviceRequestSelect,
  });
}

export interface ServiceRequestResolveInput {
  resolutionNote: string;
  resolvedByUserId: string;
  at: Date;
}

/** Record the work done to resolve a request. */
export async function resolveServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  input: ServiceRequestResolveInput,
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: {
      status: "RESOLVED",
      resolutionNote: input.resolutionNote,
      resolvedByUserId: input.resolvedByUserId,
      resolvedAt: input.at,
    },
    select: serviceRequestSelect,
  });
}

/** Close a resolved request. */
export async function closeServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  input: { at: Date },
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: { status: "CLOSED", closedAt: input.at },
    select: serviceRequestSelect,
  });
}

/**
 * Cancel an outstanding request. Staff cancel any owned request; a client may
 * cancel their own by passing their stakeholder id, which routes through the
 * portal lookup.
 */
export async function cancelServiceRequest(
  db: PrismaClient,
  scope: { organisationId: string } | { stakeholderId: string },
  serviceRequestId: string,
  input: { cancellationReason?: string | null; at: Date },
) {
  const owned =
    "organisationId" in scope
      ? await findOwnedServiceRequest(db, scope.organisationId, serviceRequestId)
      : await findPortalServiceRequest(db, scope.stakeholderId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: {
      status: "CANCELLED",
      cancellationReason: input.cancellationReason ?? null,
      cancelledAt: input.at,
    },
    select: serviceRequestSelect,
  });
}

export async function softDeleteServiceRequest(
  db: PrismaClient,
  organisationId: string,
  serviceRequestId: string,
  at: Date,
) {
  const owned = await findOwnedServiceRequest(db, organisationId, serviceRequestId);
  if (!owned) {
    return null;
  }

  return db.serviceRequest.update({
    where: { id: serviceRequestId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, title: true },
  });
}
