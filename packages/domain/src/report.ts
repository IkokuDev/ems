import { DomainRuleError } from "./errors";

/**
 * Reporting: the vocabulary that report templates and the reports generated
 * from them share with the web application, and the invariants they satisfy.
 *
 * The lists mirror the Prisma enums in `packages/db/prisma/schema.prisma`. They
 * live here as well because the web application needs the same vocabulary and
 * cannot import the Prisma client.
 */

export const REPORT_KINDS = ["WEEKLY", "MONTHLY"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

/**
 * A report is drafted, approved internally, then shared with the client. The
 * stages are ordered: a report can only be approved once drafted and shared
 * once approved, so a figure a client sees has always been signed off first.
 */
export const REPORT_STATUSES = ["DRAFT", "APPROVED", "SHARED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

/** Bounds on the lists a template and a report carry. */
export const MAX_REPORT_SECTIONS = 20;
export const MAX_REPORT_HIGHLIGHTS = 20;

/** Trim each section and drop the blanks, so an empty line is never stored. */
export function normaliseReportSections(sections: readonly string[]): string[] {
  return sections.map((section) => section.trim()).filter((section) => section.length > 0);
}

/** Trim each highlight and drop the blanks. */
export function normaliseReportHighlights(highlights: readonly string[]): string[] {
  return highlights
    .map((highlight) => highlight.trim())
    .filter((highlight) => highlight.length > 0);
}

/**
 * A template must describe at least one section — a shape with nothing in it
 * cannot guide a report — and may not carry more than the platform supports.
 */
export function assertReportTemplateSections(sections: readonly string[]): void {
  const normalised = normaliseReportSections(sections);

  if (normalised.length === 0) {
    throw new DomainRuleError("A report template needs at least one section.");
  }

  if (normalised.length > MAX_REPORT_SECTIONS) {
    throw new DomainRuleError(
      `A report template can carry at most ${MAX_REPORT_SECTIONS} sections.`,
    );
  }
}

export function assertReportHighlights(highlights: readonly string[]): void {
  if (normaliseReportHighlights(highlights).length > MAX_REPORT_HIGHLIGHTS) {
    throw new DomainRuleError(`A report can carry at most ${MAX_REPORT_HIGHLIGHTS} highlights.`);
  }
}

/**
 * A report may be changed only while it is a draft. Once it has been approved
 * its figures are fixed, and once shared with the client it is a record of what
 * was issued; a further change is a new report.
 */
export function assertReportEditable(status: ReportStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError(
      "A report can be changed only while it is a draft. Prepare a new report to report again.",
    );
  }
}

/** A report can be approved only while it is still a draft. */
export function assertReportApprovable(status: ReportStatus): void {
  if (status !== "DRAFT") {
    throw new DomainRuleError("Only a draft report can be approved.");
  }
}

/**
 * A report can be shared with the client only once it has been approved, so a
 * client never sees an unsigned report.
 */
export function assertReportShareable(status: ReportStatus): void {
  if (status !== "APPROVED") {
    throw new DomainRuleError("Only an approved report can be shared with the client.");
  }
}
