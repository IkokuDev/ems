/**
 * Presentation formatting helpers.
 *
 * These exist only for display. Domain-level formatting and money handling
 * belong in the API and shared packages, not here.
 */

const defaultCurrency = "NGN";

/** Formats a whole-currency amount compactly, e.g. ₦4.8B. */
export function formatCurrency(value: number, currency: string = defaultCurrency): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

/** Formats a whole-currency amount in full, e.g. ₦68,000,000. */
export function formatCurrencyFull(value: number, currency: string = defaultCurrency): string {
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-GB").format(value);
}

export function formatPercent(value: number): string {
  return `${Math.round(value)}%`;
}

/**
 * Formats an ISO date (YYYY-MM-DD) as e.g. 12 Dec 2026. Dates are treated as
 * UTC calendar dates so the rendered day never shifts with the server timezone.
 */
export function formatDate(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Formats an ISO date as a short label, e.g. 12 Dec 26. */
export function formatDateShort(isoDate: string): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

/**
 * Formats a full ISO timestamp as e.g. 12 Dec 2026, 10:24. Unlike the date
 * helpers above this keeps the time of day, rendered in UTC so a record's
 * moment never shifts with the server timezone.
 */
export function formatDateTime(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return isoTimestamp;
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

/** Whole days between two ISO dates (b - a). */
export function daysBetween(from: string, to: string): number {
  const start = new Date(`${from}T00:00:00Z`).getTime();
  const end = new Date(`${to}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end)) return 0;
  return Math.round((end - start) / 86_400_000);
}
