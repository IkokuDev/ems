import { summarisePaymentPlan } from "./payment";
import type { PaymentAmount, PaymentState } from "./payment";

/**
 * The client portal's projection rules.
 *
 * A client sees only the projects they hold an active stakeholder relationship
 * with, and within a project only the records the organisation has explicitly
 * shared. These rules are the single definition of "what a client may see"; the
 * API applies them server-side and the web application never widens them.
 */

export interface PortalProjectLink {
  stakeholderId: string;
  projectId: string;
  /** True only when the relationship grants portal access (user linked and granted). */
  hasPortalAccess: boolean;
}

/** The link that grants this client access to a project, or `null` if there is none. */
export function findPortalProjectLink(
  links: readonly PortalProjectLink[],
  projectId: string,
): PortalProjectLink | null {
  return links.find((link) => link.projectId === projectId && link.hasPortalAccess) ?? null;
}

export function hasPortalAccessToProject(
  links: readonly PortalProjectLink[],
  projectId: string,
): boolean {
  return findPortalProjectLink(links, projectId) !== null;
}

/**
 * Only a site update the organisation has shared with the client appears in the
 * portal. The field is the same one the site-update screen sets, so there is
 * one answer to "can the client see this?".
 */
export function clientVisibleSiteUpdates<T extends { sharedWithClient: boolean }>(
  updates: readonly T[],
): T[] {
  return updates.filter((update) => update.sharedWithClient);
}

/**
 * Only a report that has been approved and shared with the client appears in
 * the portal — never a draft, and never a report that was withdrawn.
 */
export function clientVisibleReports<T extends { status: string; sharedWithClient: boolean }>(
  reports: readonly T[],
): T[] {
  return reports.filter((report) => report.sharedWithClient && report.status === "SHARED");
}

/** One line of the client's payment ledger: a scheduled instalment and how far it is settled. */
export interface PortalLedgerEntry {
  id: string;
  label: string;
  dueDate: string | null;
  amount: number;
  paidAmount: number;
  outstanding: number;
  state: PaymentState;
}

export interface PortalLedger {
  entries: PortalLedgerEntry[];
  scheduledTotal: number;
  received: number;
  outstanding: number;
}

/**
 * The payment ledger a client sees: their project's instalments, each paired
 * with the receipts attributed to it. The arithmetic is the same one the staff
 * payment plan uses, so the portal and the finance screen can never disagree;
 * this projection only joins each instalment's position to its label and due
 * date for display.
 */
export function clientPaymentLedger(
  milestones: readonly { id: string; name: string; dueDate: string | null; amount: number }[],
  payments: readonly PaymentAmount[],
): PortalLedger {
  const summary = summarisePaymentPlan(
    milestones.map((milestone) => ({ id: milestone.id, amount: milestone.amount })),
    payments,
  );
  const positionById = new Map(
    summary.milestones.map((position) => [position.paymentMilestoneId, position]),
  );

  const entries = milestones.map((milestone): PortalLedgerEntry => {
    const position = positionById.get(milestone.id);

    return {
      id: milestone.id,
      label: milestone.name,
      dueDate: milestone.dueDate,
      amount: position?.scheduled ?? milestone.amount,
      paidAmount: position?.received ?? 0,
      outstanding: position?.outstanding ?? 0,
      state: position?.state ?? "OUTSTANDING",
    };
  });

  return {
    entries,
    scheduledTotal: summary.scheduledTotal,
    received: summary.received,
    outstanding: summary.outstanding,
  };
}
