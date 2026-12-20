import { DomainRuleError } from "./errors";

/**
 * Warranty and defects-period reference.
 *
 * A development carries a defects-liability or warranty period per unit (or
 * per project where the cover is shared). The period is a plain date range —
 * what it *covers* is recorded by its kind — and its status (scheduled, active,
 * expired) is derived from today's date rather than stored, so the record never
 * goes stale. Defect cases reference the period that was running when they were
 * reported. The kinds and statuses mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const WARRANTY_KINDS = ["STRUCTURAL", "MEP", "FINISHING", "COMPREHENSIVE", "OTHER"] as const;
export type WarrantyKind = (typeof WARRANTY_KINDS)[number];

export function isWarrantyKind(value: string): value is WarrantyKind {
  return (WARRANTY_KINDS as readonly string[]).includes(value);
}

export const WARRANTY_STATUSES = ["SCHEDULED", "ACTIVE", "EXPIRED"] as const;
export type WarrantyStatus = (typeof WARRANTY_STATUSES)[number];

export function isWarrantyStatus(value: string): value is WarrantyStatus {
  return (WARRANTY_STATUSES as readonly string[]).includes(value);
}

export interface WarrantyPeriod {
  startDate: Date | string | null;
  endDate: Date | string | null;
}

/**
 * Where a period sits relative to `now`: not started yet, running, or over.
 * A period with no dates is treated as not yet scheduled.
 */
export function warrantyStatus(period: WarrantyPeriod, now: Date): WarrantyStatus {
  if (!period.startDate || !period.endDate) {
    return "SCHEDULED";
  }

  const start = new Date(period.startDate).getTime();
  const end = new Date(period.endDate).getTime();
  const at = now.getTime();

  if (at < start) {
    return "SCHEDULED";
  }
  if (at > end) {
    return "EXPIRED";
  }
  return "ACTIVE";
}

/** A period covers a defect only while it is running. */
export function isWarrantyActive(period: WarrantyPeriod, now: Date): boolean {
  return warrantyStatus(period, now) === "ACTIVE";
}

/**
 * A period needs a label and, once both dates are set, an end that follows its
 * start — a period that ends before it begins covers nothing.
 */
export function assertWarrantyPeriod(input: { label: string; period: WarrantyPeriod }): void {
  if (input.label.trim().length === 0) {
    throw new DomainRuleError("A warranty period needs a label.");
  }

  const { startDate, endDate } = input.period;
  if (startDate && endDate && new Date(endDate).getTime() < new Date(startDate).getTime()) {
    throw new DomainRuleError("A warranty period cannot end before it starts.");
  }
}
