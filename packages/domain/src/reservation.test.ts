import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertNoConflictingReservation,
  assertReservationActivatable,
  assertReservationCancellable,
  assertReservationConvertible,
  assertReservationDetails,
  assertReservationStatusTransition,
  canTransitionReservationStatus,
  clientVisibleReservations,
  isRefundStatus,
  isReservationActive,
  isReservationExpired,
} from "./reservation";

describe("reservation vocabulary", () => {
  it("recognises statuses and refund statuses", () => {
    expect(isReservationActive("ACTIVE")).toBe(true);
    expect(isReservationActive("DRAFT")).toBe(false);
    expect(isRefundStatus("PARTIAL")).toBe(true);
    expect(isRefundStatus("HELD")).toBe(false);
  });
});

describe("reservation status transitions", () => {
  it("activates a draft and then converts an active reservation", () => {
    expect(canTransitionReservationStatus("DRAFT", "ACTIVE")).toBe(true);
    expect(canTransitionReservationStatus("ACTIVE", "CONVERTED")).toBe(true);
    expect(() => assertReservationStatusTransition("DRAFT", "ACTIVE")).not.toThrow();
  });

  it("refuses a move the journey does not allow", () => {
    expect(canTransitionReservationStatus("DRAFT", "CONVERTED")).toBe(false);
    expect(() => assertReservationStatusTransition("DRAFT", "CONVERTED")).toThrow(DomainRuleError);
  });

  it("refuses a no-op change", () => {
    expect(() => assertReservationStatusTransition("ACTIVE", "ACTIVE")).toThrow(DomainRuleError);
  });

  it("refuses an unknown status", () => {
    expect(() => assertReservationStatusTransition("ACTIVE", "HOLDING")).toThrow(DomainRuleError);
  });

  it("cannot leave a terminal reservation", () => {
    expect(canTransitionReservationStatus("EXPIRED", "ACTIVE")).toBe(false);
    expect(canTransitionReservationStatus("CANCELLED", "ACTIVE")).toBe(false);
  });
});

describe("reservation gates", () => {
  it("activates only a draft", () => {
    expect(() => assertReservationActivatable("DRAFT")).not.toThrow();
    expect(() => assertReservationActivatable("ACTIVE")).toThrow(DomainRuleError);
  });

  it("cancels a draft or active reservation", () => {
    expect(() => assertReservationCancellable("DRAFT")).not.toThrow();
    expect(() => assertReservationCancellable("ACTIVE")).not.toThrow();
    expect(() => assertReservationCancellable("EXPIRED")).toThrow(DomainRuleError);
  });

  it("converts only an active reservation", () => {
    expect(() => assertReservationConvertible("ACTIVE")).not.toThrow();
    expect(() => assertReservationConvertible("DRAFT")).toThrow(DomainRuleError);
  });
});

describe("assertReservationDetails", () => {
  it("rejects a negative amount", () => {
    expect(() => assertReservationDetails({ reservationAmount: -1 })).toThrow(DomainRuleError);
    expect(() => assertReservationDetails({ approvedPrice: -1 })).toThrow(DomainRuleError);
  });

  it("requires an expiry after the reservation date", () => {
    expect(() =>
      assertReservationDetails({
        reservationDate: "2026-12-20T00:00:00Z",
        expiresAt: "2026-12-19T00:00:00Z",
      }),
    ).toThrow(DomainRuleError);

    expect(() =>
      assertReservationDetails({
        reservationDate: "2026-12-20T00:00:00Z",
        expiresAt: "2026-12-27T00:00:00Z",
      }),
    ).not.toThrow();
  });
});

describe("isReservationExpired", () => {
  const now = new Date("2026-12-20T12:00:00Z");

  it("expires an active reservation whose date has passed", () => {
    expect(isReservationExpired("2026-12-19T00:00:00Z", "ACTIVE", now)).toBe(true);
    expect(isReservationExpired("2026-12-21T00:00:00Z", "ACTIVE", now)).toBe(false);
  });

  it("never expires a reservation that is not active", () => {
    expect(isReservationExpired("2026-12-19T00:00:00Z", "CONVERTED", now)).toBe(false);
  });

  it("treats an absent expiry as never expiring", () => {
    expect(isReservationExpired(null, "ACTIVE", now)).toBe(false);
  });
});

describe("assertNoConflictingReservation", () => {
  const existing = [
    { id: "r1", unitId: "unit-a", status: "ACTIVE" as const },
    { id: "r2", unitId: "unit-b", status: "CANCELLED" as const },
  ];

  it("blocks a second active reservation on the same unit", () => {
    expect(() =>
      assertNoConflictingReservation({ unitId: "unit-a" }, existing, { unitLabel: "A-101" }),
    ).toThrow(DomainRuleError);
  });

  it("names the unit in the message", () => {
    expect(() =>
      assertNoConflictingReservation({ unitId: "unit-a" }, existing, { unitLabel: "A-101" }),
    ).toThrow(/A-101/);
  });

  it("allows a conflict when an override is recorded", () => {
    expect(() =>
      assertNoConflictingReservation({ unitId: "unit-a" }, existing, { override: true }),
    ).not.toThrow();
  });

  it("ignores reservations that are not active", () => {
    expect(() => assertNoConflictingReservation({ unitId: "unit-b" }, existing)).not.toThrow();
  });

  it("allows an active reservation on a free unit", () => {
    expect(() => assertNoConflictingReservation({ unitId: "unit-c" }, existing)).not.toThrow();
  });
});

describe("clientVisibleReservations", () => {
  it("shows only client-marked reservations that have been activated", () => {
    const reservations = [
      { id: "a", clientVisible: true, status: "DRAFT" as const },
      { id: "b", clientVisible: true, status: "ACTIVE" as const },
      { id: "c", clientVisible: false, status: "ACTIVE" as const },
      { id: "d", clientVisible: true, status: "CONVERTED" as const },
    ];

    expect(clientVisibleReservations(reservations).map((reservation) => reservation.id)).toEqual([
      "b",
      "d",
    ]);
  });
});
