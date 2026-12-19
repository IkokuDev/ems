import { DomainRuleError } from "./errors";

/**
 * Documents and approvals: the vocabulary the document register shares with the
 * web application, and the invariants it satisfies.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const DOCUMENT_CATEGORIES = [
  "CONTRACT",
  "DRAWING",
  "PERMIT",
  "CERTIFICATE",
  "APPROVAL",
  "REPORT",
  "PHOTO",
  "FINANCIAL",
  "LEGAL",
  "CORRESPONDENCE",
  "OTHER",
] as const;
export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

/**
 * The lifecycle of a document as a whole, independent of any approval: a draft
 * is being prepared, an active document is current, a superseded document has
 * been replaced by a newer one, and an archived document is retained but no
 * longer in use.
 */
export const DOCUMENT_STATUSES = ["DRAFT", "ACTIVE", "SUPERSEDED", "ARCHIVED"] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];

/** Whether a document needs a decision and where that decision stands. */
export const DOCUMENT_APPROVAL_STATUSES = [
  "NOT_REQUIRED",
  "PENDING",
  "APPROVED",
  "REJECTED",
] as const;
export type DocumentApprovalStatus = (typeof DOCUMENT_APPROVAL_STATUSES)[number];

/** A recorded decision on a document version. */
export const APPROVAL_DECISIONS = ["APPROVED", "REJECTED"] as const;
export type ApprovalDecision = (typeof APPROVAL_DECISIONS)[number];

export function isDocumentCategory(value: string): value is DocumentCategory {
  return (DOCUMENT_CATEGORIES as readonly string[]).includes(value);
}

export function isDocumentStatus(value: string): value is DocumentStatus {
  return (DOCUMENT_STATUSES as readonly string[]).includes(value);
}

export function isDocumentApprovalStatus(value: string): value is DocumentApprovalStatus {
  return (DOCUMENT_APPROVAL_STATUSES as readonly string[]).includes(value);
}

/**
 * The next version number for a document: one more than the highest already
 * recorded, so versions start at 1 and never repeat or move backwards even if an
 * earlier version has been archived.
 */
export function nextVersionNumber(existing: readonly number[]): number {
  return existing.length === 0 ? 1 : Math.max(...existing) + 1;
}

/**
 * A document may be edited while it is a draft or active. A superseded or
 * archived document is a historical record; changing it would rewrite history,
 * so a change is a new version or a new document.
 */
export function assertDocumentEditable(status: DocumentStatus): void {
  if (status === "SUPERSEDED" || status === "ARCHIVED") {
    throw new DomainRuleError(
      "A superseded or archived document cannot be changed. Upload a new version instead.",
    );
  }
}

/**
 * Approval is a decision about a file, so a document with no version has nothing
 * to approve, and a document already approved need not be approved again.
 */
export function assertDocumentApprovable(input: {
  versionCount: number;
  approvalStatus: DocumentApprovalStatus;
}): void {
  if (input.versionCount === 0) {
    throw new DomainRuleError(
      "A document must have at least one version before it can be approved.",
    );
  }
  if (input.approvalStatus === "APPROVED") {
    throw new DomainRuleError("This document is already approved.");
  }
}

/**
 * A document can be shared with the client only once it has been approved, so a
 * client never receives an unsigned document — the same promise the report
 * register makes.
 */
export function assertDocumentShareable(input: {
  status: DocumentStatus;
  approvalStatus: DocumentApprovalStatus;
}): void {
  if (input.status === "ARCHIVED") {
    throw new DomainRuleError("An archived document cannot be shared with the client.");
  }
  if (input.approvalStatus !== "APPROVED") {
    throw new DomainRuleError("Only an approved document can be shared with the client.");
  }
}

/** Whether a dated document has lapsed as of `now`. */
export function isDocumentExpired(expiresOn: string | null, now: Date): boolean {
  if (!expiresOn) {
    return false;
  }

  const expiry = new Date(expiresOn);
  return Number.isFinite(expiry.getTime()) && expiry.getTime() < now.getTime();
}

/**
 * Only a document the organisation has explicitly shared, and that has not been
 * archived, appears in the portal — never an internal-only document.
 */
export function clientVisibleDocuments<T extends { sharedWithClient: boolean; status: string }>(
  documents: readonly T[],
): T[] {
  return documents.filter(
    (document) => document.sharedWithClient && document.status !== "ARCHIVED",
  );
}

export interface DocumentRegisterSummary {
  total: number;
  byStatus: Record<DocumentStatus, number>;
  pendingApproval: number;
  sharedWithClient: number;
  expired: number;
}

/** Roll a document register up into the counts the register screen shows. */
export function summariseDocumentRegister(
  documents: readonly {
    status: DocumentStatus;
    approvalStatus: DocumentApprovalStatus;
    sharedWithClient: boolean;
    expiresOn: string | null;
  }[],
  now: Date,
): DocumentRegisterSummary {
  const byStatus: Record<DocumentStatus, number> = {
    DRAFT: 0,
    ACTIVE: 0,
    SUPERSEDED: 0,
    ARCHIVED: 0,
  };

  let pendingApproval = 0;
  let sharedWithClient = 0;
  let expired = 0;

  for (const document of documents) {
    byStatus[document.status] += 1;

    if (document.approvalStatus === "PENDING") {
      pendingApproval += 1;
    }
    if (document.sharedWithClient) {
      sharedWithClient += 1;
    }
    if (isDocumentExpired(document.expiresOn, now)) {
      expired += 1;
    }
  }

  return { total: documents.length, byStatus, pendingApproval, sharedWithClient, expired };
}
