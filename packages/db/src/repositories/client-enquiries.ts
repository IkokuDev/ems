import type {
  EnquiryClientType,
  EnquiryIntendedUse,
  EnquiryProfile,
  EnquirySource,
  EnquiryStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";

/**
 * Client enquiry repository: a prospect, before they are a purchaser.
 *
 * An enquiry carries `organisationId` directly, so every staff read and write is
 * scoped in one query. It may name a preferred project, but it does not need
 * one — a walk-in can be recorded before a development is chosen. Converting a
 * qualified enquiry into a client relationship is a separate, later step.
 */

const clientEnquirySelect = {
  id: true,
  organisationId: true,
  projectId: true,
  stakeholderId: true,
  source: true,
  referralName: true,
  clientType: true,
  intendedUse: true,
  profile: true,
  contactName: true,
  contactEmail: true,
  contactPhone: true,
  preferredLocation: true,
  preferredProperty: true,
  budgetMinAmount: true,
  budgetMaxAmount: true,
  currency: true,
  paymentPreference: true,
  approvedMaterials: true,
  assignedToUserId: true,
  followUpOwnerUserId: true,
  followUpDate: true,
  nextAction: true,
  notes: true,
  status: true,
  createdByUserId: true,
  createdAt: true,
  updatedAt: true,
  project: { select: { id: true, name: true, code: true } },
  stakeholder: { select: { id: true, name: true, email: true } },
  assignedTo: { select: { id: true, name: true, email: true } },
  followUpOwner: { select: { id: true, name: true, email: true } },
} satisfies Prisma.ClientEnquirySelect;

export type ClientEnquiryRecord = Prisma.ClientEnquiryGetPayload<{
  select: typeof clientEnquirySelect;
}>;

export interface ClientEnquiryListFilter {
  projectId?: string;
  status?: EnquiryStatus;
  assignedToUserId?: string;
}

export function listClientEnquiriesForOrganisation(
  db: PrismaClient,
  organisationId: string,
  filter: ClientEnquiryListFilter = {},
) {
  return db.clientEnquiry.findMany({
    where: {
      organisationId,
      deletedAt: null,
      ...(filter.projectId ? { projectId: filter.projectId } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.assignedToUserId ? { assignedToUserId: filter.assignedToUserId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: clientEnquirySelect,
  });
}

export function listClientEnquiriesForProject(
  db: PrismaClient,
  organisationId: string,
  projectId: string,
  filter: ClientEnquiryListFilter = {},
) {
  return db.clientEnquiry.findMany({
    where: {
      organisationId,
      projectId,
      deletedAt: null,
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.assignedToUserId ? { assignedToUserId: filter.assignedToUserId } : {}),
    },
    orderBy: [{ createdAt: "desc" }],
    select: clientEnquirySelect,
  });
}

export function findOwnedClientEnquiry(
  db: PrismaClient,
  organisationId: string,
  enquiryId: string,
) {
  return db.clientEnquiry.findFirst({
    where: { id: enquiryId, organisationId, deletedAt: null },
    select: clientEnquirySelect,
  });
}

export interface ClientEnquiryCreateInput {
  organisationId: string;
  projectId?: string | null;
  stakeholderId?: string | null;
  source?: EnquirySource;
  referralName?: string | null;
  clientType?: EnquiryClientType;
  intendedUse?: EnquiryIntendedUse;
  profile?: EnquiryProfile;
  contactName: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  preferredLocation?: string | null;
  preferredProperty?: string | null;
  budgetMinAmount?: Prisma.Decimal | number | string | null;
  budgetMaxAmount?: Prisma.Decimal | number | string | null;
  currency?: string;
  paymentPreference?: string | null;
  approvedMaterials?: string | null;
  assignedToUserId?: string | null;
  followUpOwnerUserId?: string | null;
  followUpDate?: Date | null;
  nextAction?: string | null;
  notes?: string | null;
  status?: EnquiryStatus;
  createdByUserId?: string | null;
}

export function createClientEnquiry(db: PrismaClient, input: ClientEnquiryCreateInput) {
  return db.clientEnquiry.create({
    data: {
      organisationId: input.organisationId,
      projectId: input.projectId ?? null,
      stakeholderId: input.stakeholderId ?? null,
      ...(input.source ? { source: input.source } : {}),
      referralName: input.referralName ?? null,
      ...(input.clientType ? { clientType: input.clientType } : {}),
      ...(input.intendedUse ? { intendedUse: input.intendedUse } : {}),
      ...(input.profile ? { profile: input.profile } : {}),
      contactName: input.contactName,
      contactEmail: input.contactEmail ?? null,
      contactPhone: input.contactPhone ?? null,
      preferredLocation: input.preferredLocation ?? null,
      preferredProperty: input.preferredProperty ?? null,
      budgetMinAmount: input.budgetMinAmount ?? null,
      budgetMaxAmount: input.budgetMaxAmount ?? null,
      ...(input.currency ? { currency: input.currency } : {}),
      paymentPreference: input.paymentPreference ?? null,
      approvedMaterials: input.approvedMaterials ?? null,
      assignedToUserId: input.assignedToUserId ?? null,
      followUpOwnerUserId: input.followUpOwnerUserId ?? null,
      followUpDate: input.followUpDate ?? null,
      nextAction: input.nextAction ?? null,
      notes: input.notes ?? null,
      ...(input.status ? { status: input.status } : {}),
      createdByUserId: input.createdByUserId ?? null,
    },
    select: clientEnquirySelect,
  });
}

export interface ClientEnquiryUpdateInput {
  projectId?: string | null;
  stakeholderId?: string | null;
  source?: EnquirySource;
  referralName?: string | null;
  clientType?: EnquiryClientType;
  intendedUse?: EnquiryIntendedUse;
  profile?: EnquiryProfile;
  contactName?: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  preferredLocation?: string | null;
  preferredProperty?: string | null;
  budgetMinAmount?: Prisma.Decimal | number | string | null;
  budgetMaxAmount?: Prisma.Decimal | number | string | null;
  paymentPreference?: string | null;
  approvedMaterials?: string | null;
  assignedToUserId?: string | null;
  followUpOwnerUserId?: string | null;
  followUpDate?: Date | null;
  nextAction?: string | null;
  notes?: string | null;
}

export async function updateClientEnquiry(
  db: PrismaClient,
  organisationId: string,
  enquiryId: string,
  data: ClientEnquiryUpdateInput,
) {
  const owned = await findOwnedClientEnquiry(db, organisationId, enquiryId);
  if (!owned) {
    return null;
  }

  return db.clientEnquiry.update({
    where: { id: enquiryId },
    data,
    select: clientEnquirySelect,
  });
}

/** Move an enquiry along its journey, or close it. */
export function changeClientEnquiryStatus(
  db: PrismaClient,
  organisationId: string,
  enquiryId: string,
  status: EnquiryStatus,
) {
  return setClientEnquiryStatus(db, organisationId, enquiryId, { status });
}

async function setClientEnquiryStatus(
  db: PrismaClient,
  organisationId: string,
  enquiryId: string,
  data: Prisma.ClientEnquiryUncheckedUpdateInput,
) {
  const owned = await findOwnedClientEnquiry(db, organisationId, enquiryId);
  if (!owned) {
    return null;
  }

  return db.clientEnquiry.update({
    where: { id: enquiryId },
    data,
    select: clientEnquirySelect,
  });
}

export async function softDeleteClientEnquiry(
  db: PrismaClient,
  organisationId: string,
  enquiryId: string,
  at: Date,
) {
  const owned = await findOwnedClientEnquiry(db, organisationId, enquiryId);
  if (!owned) {
    return null;
  }

  return db.clientEnquiry.update({
    where: { id: enquiryId },
    data: { deletedAt: at },
    select: { id: true, projectId: true, contactName: true },
  });
}
