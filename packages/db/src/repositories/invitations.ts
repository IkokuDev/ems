import type { InvitationStatus, MembershipRole, PrismaClient } from "@prisma/client";

/**
 * Invitation repository.
 *
 * Only the hash of the invitation token is ever stored. The raw token is
 * returned once by the API when the invitation is created.
 */

export interface CreateInvitationInput {
  organisationId: string;
  email: string;
  role: MembershipRole;
  tokenHash: string;
  invitedByUserId: string | null;
  expiresAt: Date;
}

export function createInvitation(db: PrismaClient, input: CreateInvitationInput) {
  return db.invitation.create({ data: input });
}

export function listInvitations(db: PrismaClient, organisationId: string) {
  return db.invitation.findMany({
    where: { organisationId },
    orderBy: [{ createdAt: "desc" }],
  });
}

export function findInvitationById(db: PrismaClient, organisationId: string, invitationId: string) {
  return db.invitation.findFirst({
    where: { id: invitationId, organisationId },
  });
}

export function findInvitationByTokenHash(db: PrismaClient, tokenHash: string) {
  return db.invitation.findUnique({
    where: { tokenHash },
    include: {
      organisation: { select: { id: true, name: true, slug: true } },
    },
  });
}

/** A pending invitation already covering this address, if any. */
export function findPendingInvitationForEmail(
  db: PrismaClient,
  organisationId: string,
  email: string,
) {
  return db.invitation.findFirst({
    where: { organisationId, email, status: "PENDING" },
  });
}

export function setInvitationStatus(
  db: PrismaClient,
  organisationId: string,
  invitationId: string,
  status: InvitationStatus,
  patch: { acceptedAt?: Date; revokedAt?: Date; acceptedByUserId?: string } = {},
) {
  return db.invitation.update({
    where: { id: invitationId, organisationId },
    data: { status, ...patch },
  });
}

export function countPendingInvitations(db: PrismaClient, organisationId: string) {
  return db.invitation.count({
    where: { organisationId, status: "PENDING" },
  });
}
