import { DomainRuleError } from "./errors";

/**
 * Document requests: the files an organisation asks a client to provide.
 *
 * The request tracks what is needed and its review; the bytes, once supplied,
 * live in the existing document register and are linked by `documentId`. The
 * list mirrors the Prisma `DocumentRequestStatus` enum.
 */

export const DOCUMENT_REQUEST_STATUSES = [
  "REQUESTED",
  "SUBMITTED",
  "UNDER_REVIEW",
  "ACCEPTED",
  "REJECTED",
  "CANCELLED",
] as const;
export type DocumentRequestStatus = (typeof DOCUMENT_REQUEST_STATUSES)[number];

export function isDocumentRequestStatus(value: string): value is DocumentRequestStatus {
  return (DOCUMENT_REQUEST_STATUSES as readonly string[]).includes(value);
}

/**
 * The moves a request may make. A request is raised, then submitted by the
 * client; staff review it and either accept or reject it. A rejected request
 * can be answered again — a rejection usually means "this is not quite right,
 * try once more" — and any open request may be cancelled.
 */
const DOCUMENT_REQUEST_TRANSITIONS: Record<
  DocumentRequestStatus,
  readonly DocumentRequestStatus[]
> = {
  REQUESTED: ["SUBMITTED", "CANCELLED"],
  SUBMITTED: ["UNDER_REVIEW", "ACCEPTED", "REJECTED", "CANCELLED"],
  UNDER_REVIEW: ["ACCEPTED", "REJECTED", "CANCELLED"],
  ACCEPTED: [],
  REJECTED: ["SUBMITTED", "CANCELLED"],
  CANCELLED: [],
};

export function canTransitionDocumentRequest(
  from: DocumentRequestStatus,
  to: DocumentRequestStatus,
): boolean {
  return DOCUMENT_REQUEST_TRANSITIONS[from].includes(to);
}

export function assertDocumentRequestTransition(from: string, to: string): void {
  if (!isDocumentRequestStatus(from) || !isDocumentRequestStatus(to)) {
    throw new DomainRuleError("That is not a status a document request recognises.");
  }
  if (!canTransitionDocumentRequest(from, to)) {
    throw new DomainRuleError(`A document request cannot move from "${from}" to "${to}".`);
  }
}

/**
 * A request is open while it still needs something of the client or the staff.
 * Only an accepted or cancelled request is settled.
 */
export function isDocumentRequestOpen(status: DocumentRequestStatus): boolean {
  return status !== "ACCEPTED" && status !== "CANCELLED";
}
