import { DomainRuleError } from "./errors";

/**
 * Service-charge statements: the placeholder read model that will carry estate
 * service charges once billing exists.
 *
 * This phase records the statement — a period label, an amount, a currency, and
 * a due date — and derives its status. It deliberately does not compute
 * charges, apply interest, or reconcile payments; those belong to a later
 * phase. The lists mirror the Prisma enums in
 * `packages/db/prisma/schema.prisma`.
 */

export const SERVICE_CHARGE_STATUSES = ["DRAFT", "ISSUED", "PAID", "VOID"] as const;
export type ServiceChargeStatus = (typeof SERVICE_CHARGE_STATUSES)[number];

export function isServiceChargeStatus(value: string): value is ServiceChargeStatus {
  return (SERVICE_CHARGE_STATUSES as readonly string[]).includes(value);
}

/** A statement is outstanding while it is issued and not yet paid. */
export function isServiceChargeOutstanding(status: ServiceChargeStatus): boolean {
  return status === "ISSUED";
}

export interface ServiceChargeAmount {
  amount: number | string | null;
}

/** A statement is a sum of money, so a recorded amount is never negative. */
export function assertServiceChargeAmount(input: ServiceChargeAmount): void {
  if (input.amount === null) {
    return;
  }
  const amount = typeof input.amount === "string" ? Number(input.amount) : input.amount;
  if (!Number.isFinite(amount)) {
    throw new DomainRuleError("A service-charge amount must be a number.");
  }
  if (amount < 0) {
    throw new DomainRuleError("A service-charge amount cannot be negative.");
  }
}

export interface ServiceChargePeriod {
  periodLabel: string;
}

/** A statement names the period it covers, so a resident knows what it is for. */
export function assertServiceChargePeriod(input: ServiceChargePeriod): void {
  if (input.periodLabel.trim().length === 0) {
    throw new DomainRuleError("A service-charge statement needs a period label.");
  }
}

export interface ServiceChargeSummary {
  total: number;
  drafted: number;
  issued: number;
  paid: number;
  voided: number;
  /** Statements still to be settled: issued and not yet paid. */
  outstanding: number;
}

/** Roll a project's or a client's statements up for a header or a badge. */
export function summariseServiceCharges(
  statements: readonly { status: ServiceChargeStatus }[],
): ServiceChargeSummary {
  const count = (status: ServiceChargeStatus) =>
    statements.filter((statement) => statement.status === status).length;

  return {
    total: statements.length,
    drafted: count("DRAFT"),
    issued: count("ISSUED"),
    paid: count("PAID"),
    voided: count("VOID"),
    outstanding: statements.filter((statement) => isServiceChargeOutstanding(statement.status))
      .length,
  };
}
