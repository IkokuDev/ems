import { DomainRuleError } from "./errors";

/**
 * Client questions and issues: the vocabulary shared by the API and the web
 * application, and the small rules that govern an issue's lifecycle.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`.
 */

export const CLIENT_ISSUE_CATEGORIES = ["QUESTION", "REQUEST", "DEFECT", "COMPLAINT"] as const;
export type ClientIssueCategory = (typeof CLIENT_ISSUE_CATEGORIES)[number];

export const CLIENT_ISSUE_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"] as const;
export type ClientIssueStatus = (typeof CLIENT_ISSUE_STATUSES)[number];

export function isClientIssueCategory(value: string): value is ClientIssueCategory {
  return (CLIENT_ISSUE_CATEGORIES as readonly string[]).includes(value);
}

export function isClientIssueStatus(value: string): value is ClientIssueStatus {
  return (CLIENT_ISSUE_STATUSES as readonly string[]).includes(value);
}

/** An issue with no answer yet is still open; the portal counts these. */
export const OPEN_CLIENT_ISSUE_STATUSES: readonly ClientIssueStatus[] = ["OPEN", "IN_PROGRESS"];

export function isClientIssueOpen(status: ClientIssueStatus): boolean {
  return OPEN_CLIENT_ISSUE_STATUSES.includes(status);
}

export interface ClientIssueDetails {
  title: string;
  category: ClientIssueCategory;
}

/** An issue needs a subject line the organisation can triage. */
export function assertClientIssueDetails(details: ClientIssueDetails): void {
  if (details.title.trim().length < 3) {
    throw new DomainRuleError("An issue needs a title of at least three characters.");
  }

  if (!isClientIssueCategory(details.category)) {
    throw new DomainRuleError("That is not an issue category the platform recognises.");
  }
}

/**
 * An issue may be answered only while it is still open — a resolved or closed
 * issue is a settled record, and answering it again would rewrite the history.
 * Reopen it first if there is more to say.
 */
export function assertClientIssueRespondable(status: ClientIssueStatus): void {
  if (status === "CLOSED") {
    throw new DomainRuleError("A closed issue cannot be answered again. Reopen it first.");
  }
}
