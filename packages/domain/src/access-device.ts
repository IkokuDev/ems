import { DomainRuleError } from "./errors";

/**
 * Access devices: the keys, fobs, cards, and codes issued to a client on
 * handover, and the record of their return.
 *
 * A device is a physical thing with a label, so it is recorded once and
 * disappears only when it is soft-deleted, not when it is returned. The list
 * mirrors the Prisma enum in `packages/db/prisma/schema.prisma`.
 */

export const ACCESS_DEVICE_KINDS = ["KEY", "FOB", "CARD", "CODE", "REMOTE", "OTHER"] as const;
export type AccessDeviceKind = (typeof ACCESS_DEVICE_KINDS)[number];

export function isAccessDeviceKind(value: string): value is AccessDeviceKind {
  return (ACCESS_DEVICE_KINDS as readonly string[]).includes(value);
}

/**
 * A device is identified to the client by a label and understood by its kind,
 * so both must be present and the kind must be one the platform recognises.
 */
export interface AccessDeviceDetails {
  label: string;
  kind: AccessDeviceKind;
}

/** A device is identified to the client by a label, so a blank one is useless. */
export function assertAccessDeviceDetails(details: AccessDeviceDetails): void {
  if (details.label.trim().length === 0) {
    throw new DomainRuleError("An access device needs a label identifying it.");
  }

  if (!isAccessDeviceKind(details.kind)) {
    throw new DomainRuleError("That is not an access-device kind the platform recognises.");
  }
}

/** A device can be issued only if it has not been issued before. */
export function assertAccessDeviceIssuable(issuedAt: Date | string | null): void {
  if (issuedAt) {
    throw new DomainRuleError("This access device has already been issued.");
  }
}

/** Only a device that was issued and not yet returned can be recorded as returned. */
export function assertAccessDeviceReturnable(input: {
  issuedAt: Date | string | null;
  returnedAt: Date | string | null;
}): void {
  if (!input.issuedAt) {
    throw new DomainRuleError("An access device must be issued before it can be returned.");
  }
  if (input.returnedAt) {
    throw new DomainRuleError("This access device has already been returned.");
  }
}
