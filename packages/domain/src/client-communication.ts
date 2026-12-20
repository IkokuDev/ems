import { DomainRuleError } from "./errors";

/**
 * Client communications: the messages an organisation sends a client, and the
 * rules that keep a client from ever seeing an unsigned or internal note.
 *
 * A communication is drafted, optionally reviewed, approved, then shared. Only a
 * SHARED communication with client visibility appears in the portal. A DELAY
 * notice carries the commitment dates it changes, so a date is explained rather
 * than silently overwritten. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const CLIENT_COMMUNICATION_CATEGORIES = [
  "MILESTONE",
  "PROGRESS",
  "DELAY",
  "RESERVATION",
  "PAYMENT",
  "DOCUMENT",
  "INSPECTION",
  "HANDOVER",
  "DECISION",
  "ANNOUNCEMENT",
  "ISSUE",
  "GENERAL",
] as const;
export type ClientCommunicationCategory = (typeof CLIENT_COMMUNICATION_CATEGORIES)[number];

export const CLIENT_COMMUNICATION_CHANNELS = [
  "PORTAL",
  "EMAIL",
  "SMS",
  "WHATSAPP",
  "PHONE",
  "MEETING",
  "OTHER",
] as const;
export type ClientCommunicationChannel = (typeof CLIENT_COMMUNICATION_CHANNELS)[number];

/**
 * A communication is drafted, optionally reviewed, approved, then shared. A
 * shared communication may later be revoked — withdrawn from the portal —
 * without deleting the record of what was said.
 */
export const CLIENT_COMMUNICATION_STATUSES = [
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "SHARED",
  "REVOKED",
] as const;
export type ClientCommunicationStatus = (typeof CLIENT_COMMUNICATION_STATUSES)[number];

/** Why a committed date had to move, recorded so a delay is explained. */
export const DELAY_REASON_CATEGORIES = [
  "WEATHER",
  "MATERIALS",
  "LABOUR",
  "APPROVALS",
  "FUNDING",
  "DESIGN",
  "CLIENT_REQUEST",
  "CONTRACTOR",
  "SITE",
  "OTHER",
] as const;
export type DelayReasonCategory = (typeof DELAY_REASON_CATEGORIES)[number];

export function isClientCommunicationCategory(value: string): value is ClientCommunicationCategory {
  return (CLIENT_COMMUNICATION_CATEGORIES as readonly string[]).includes(value);
}

export function isClientCommunicationChannel(value: string): value is ClientCommunicationChannel {
  return (CLIENT_COMMUNICATION_CHANNELS as readonly string[]).includes(value);
}

export function isClientCommunicationStatus(value: string): value is ClientCommunicationStatus {
  return (CLIENT_COMMUNICATION_STATUSES as readonly string[]).includes(value);
}

export function isDelayReasonCategory(value: string): value is DelayReasonCategory {
  return (DELAY_REASON_CATEGORIES as readonly string[]).includes(value);
}

/** A communication may be changed only while it is still a draft. */
export function assertClientCommunicationEditable(status: ClientCommunicationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError(
      "A communication can be changed only while it is a draft. Issue a new communication to say more.",
    );
  }
}

/** A draft may be sent for review. */
export function assertClientCommunicationSubmittable(status: ClientCommunicationStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft communication can be sent for review.");
  }
}

/** A communication may be approved from draft or review. */
export function assertClientCommunicationApprovable(status: ClientCommunicationStatus): void {
  if (status !== "DRAFT" && status !== "IN_REVIEW") {
    throw new DomainRuleError("Only a draft or in-review communication can be approved.");
  }
}

/**
 * A communication can be shared with the client only once it has been approved,
 * so a client never receives an unsigned message.
 */
export function assertClientCommunicationShareable(status: ClientCommunicationStatus): void {
  if (status !== "APPROVED") {
    throw new DomainRuleError("Only an approved communication can be shared with the client.");
  }
}

/** Only a shared communication can be revoked — nothing else is in the portal. */
export function assertClientCommunicationRevocable(status: ClientCommunicationStatus): void {
  if (status !== "SHARED") {
    throw new DomainRuleError("Only a shared communication can be revoked.");
  }
}

/**
 * A communication that asked for acknowledgement can be acknowledged only after
 * it has been shared, and only once.
 */
export function assertClientCommunicationAcknowledgeable(input: {
  requiresAcknowledgement: boolean;
  status: ClientCommunicationStatus;
  acknowledgedAt: Date | string | null;
}): void {
  if (!input.requiresAcknowledgement) {
    throw new DomainRuleError("This communication does not ask to be acknowledged.");
  }
  if (input.status !== "SHARED") {
    throw new DomainRuleError("A communication can be acknowledged only once it has been shared.");
  }
  if (input.acknowledgedAt) {
    throw new DomainRuleError("This communication has already been acknowledged.");
  }
}

export interface DelayNoticeDetails {
  originalCommitmentDate: string | null;
  revisedCommitmentDate: string | null;
  delayReason: DelayReasonCategory | null;
}

/**
 * A delay notice must say which date it changed, what the new date is, and why —
 * the original committed date is preserved beside the revised one so the promise
 * is never silently overwritten. Non-delay communications carry no such
 * requirement.
 */
export function assertDelayNoticeDetails(
  category: ClientCommunicationCategory,
  details: DelayNoticeDetails,
): void {
  if (category !== "DELAY") {
    return;
  }

  if (!details.originalCommitmentDate) {
    throw new DomainRuleError("A delay notice must record the date that was originally committed.");
  }
  if (!details.revisedCommitmentDate) {
    throw new DomainRuleError("A delay notice must record the revised date now committed.");
  }
  if (!details.delayReason) {
    throw new DomainRuleError("A delay notice must record why the date moved.");
  }

  const original = new Date(details.originalCommitmentDate);
  const revised = new Date(details.revisedCommitmentDate);
  if (!Number.isFinite(original.getTime()) || !Number.isFinite(revised.getTime())) {
    throw new DomainRuleError("A delay notice needs valid commitment dates.");
  }
  if (revised.getTime() < original.getTime()) {
    throw new DomainRuleError(
      "The revised commitment date cannot be earlier than the date it replaces.",
    );
  }
}

/**
 * The communications a client sees: only those that are both shared and marked
 * CLIENT. A draft or an internal note never appears, whatever its category.
 */
export function clientVisibleCommunications<T extends { status: string; visibility: string }>(
  communications: readonly T[],
): T[] {
  return communications.filter(
    (communication) => communication.status === "SHARED" && communication.visibility === "CLIENT",
  );
}
