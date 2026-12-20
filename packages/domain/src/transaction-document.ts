import { DomainRuleError } from "./errors";

/**
 * Transaction documents: the checklist of documents that make up a sale — an
 * offer, an agreement, a payment schedule, an identity document, a title, and an
 * allocation letter.
 *
 * This is a status record over the existing document register, not a second
 * document store: where bytes exist they live in the established `Document`
 * record, and this row tracks what is still outstanding. No legal advice is
 * produced. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const TRANSACTION_DOCUMENT_TYPES = [
  "RESERVATION_FORM",
  "RESERVATION_RECEIPT",
  "ALLOCATION_LETTER",
  "OFFER",
  "SALE_AGREEMENT",
  "OFF_PLAN_AGREEMENT",
  "LEASE",
  "PAYMENT_SCHEDULE",
  "IDENTITY",
  "TITLE",
  "SPECIFICATION",
  "DEED",
  "OTHER",
] as const;
export type TransactionDocumentType = (typeof TRANSACTION_DOCUMENT_TYPES)[number];

export const TRANSACTION_DOCUMENT_STATUSES = [
  "OUTSTANDING",
  "REQUESTED",
  "RECEIVED",
  "UNDER_REVIEW",
  "APPROVED",
  "REJECTED",
  "WAIVED",
] as const;
export type TransactionDocumentStatus = (typeof TRANSACTION_DOCUMENT_STATUSES)[number];

/**
 * The section of the transaction the checklist row belongs to, so the client
 * reads the paperwork as grouped stages rather than one long list.
 */
export const TRANSACTION_DOCUMENT_GROUPS = [
  "PRE_SALE",
  "AGREEMENT",
  "PAYMENT",
  "IDENTITY",
  "TITLE",
  "COMPLIANCE",
  "HANDOVER",
  "OTHER",
] as const;
export type TransactionDocumentGroup = (typeof TRANSACTION_DOCUMENT_GROUPS)[number];

export function isTransactionDocumentType(value: string): value is TransactionDocumentType {
  return (TRANSACTION_DOCUMENT_TYPES as readonly string[]).includes(value);
}

export function isTransactionDocumentStatus(value: string): value is TransactionDocumentStatus {
  return (TRANSACTION_DOCUMENT_STATUSES as readonly string[]).includes(value);
}

export function isTransactionDocumentGroup(value: string): value is TransactionDocumentGroup {
  return (TRANSACTION_DOCUMENT_GROUPS as readonly string[]).includes(value);
}

/** A checklist item is settled once it is approved or deliberately waived. */
export function isTransactionDocumentSettled(status: TransactionDocumentStatus): boolean {
  return status === "APPROVED" || status === "WAIVED";
}

/** Everything not yet settled is still outstanding against the transaction. */
export function isTransactionDocumentOutstanding(status: TransactionDocumentStatus): boolean {
  return !isTransactionDocumentSettled(status);
}

const TRANSACTION_DOCUMENT_TRANSITIONS: Record<
  TransactionDocumentStatus,
  readonly TransactionDocumentStatus[]
> = {
  OUTSTANDING: ["REQUESTED", "RECEIVED", "WAIVED"],
  REQUESTED: ["RECEIVED", "WAIVED"],
  RECEIVED: ["UNDER_REVIEW", "APPROVED", "REJECTED"],
  UNDER_REVIEW: ["APPROVED", "REJECTED"],
  REJECTED: ["RECEIVED", "WAIVED"],
  APPROVED: [],
  WAIVED: [],
};

export function canTransitionTransactionDocumentStatus(
  from: TransactionDocumentStatus,
  to: TransactionDocumentStatus,
): boolean {
  return TRANSACTION_DOCUMENT_TRANSITIONS[from].includes(to);
}

export function assertTransactionDocumentStatusTransition(from: string, to: string): void {
  if (!isTransactionDocumentStatus(from) || !isTransactionDocumentStatus(to)) {
    throw new DomainRuleError("That is not a document status the platform recognises.");
  }

  if (from === to) {
    throw new DomainRuleError(`The document is already "${to}".`);
  }

  if (!canTransitionTransactionDocumentStatus(from, to)) {
    throw new DomainRuleError(`A document cannot move from "${from}" to "${to}".`);
  }
}

/** The transaction checklist a client sees: only the items marked client-visible. */
export function clientVisibleTransactionDocuments<T extends { clientVisible: boolean }>(
  documents: readonly T[],
): T[] {
  return documents.filter((document) => document.clientVisible);
}

/**
 * A client may acknowledge a document only once the organisation has approved
 * it, and only once — the acknowledgement is the client's "I have this" record.
 */
export function assertTransactionDocumentAcknowledgeable(
  status: TransactionDocumentStatus,
  acknowledgedAt: Date | string | null,
): void {
  if (status !== "APPROVED") {
    throw new DomainRuleError(
      "You can acknowledge a document only once the developer has approved it.",
    );
  }

  if (acknowledgedAt) {
    throw new DomainRuleError("You have already acknowledged this document.");
  }
}

export interface TransactionDocumentSection<T> {
  group: TransactionDocumentGroup;
  documents: T[];
}

/** Group a checklist by section, dropping empty groups so the reading is tight. */
export function groupTransactionDocuments<T extends { group: TransactionDocumentGroup }>(
  documents: readonly T[],
): TransactionDocumentSection<T>[] {
  return TRANSACTION_DOCUMENT_GROUPS.map((group) => ({
    group,
    documents: documents.filter((document) => document.group === group),
  })).filter((section) => section.documents.length > 0);
}

export interface TransactionChecklistSummary {
  total: number;
  approved: number;
  outstanding: number;
}

export function summariseTransactionChecklist(
  documents: readonly { status: TransactionDocumentStatus }[],
): TransactionChecklistSummary {
  return {
    total: documents.length,
    approved: documents.filter((document) => document.status === "APPROVED").length,
    outstanding: documents.filter((document) => isTransactionDocumentOutstanding(document.status))
      .length,
  };
}
