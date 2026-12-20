import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertHandoverAppointmentAcceptable,
  assertHandoverAppointmentCancellable,
  assertHandoverAppointmentCompletable,
  assertHandoverAppointmentConfirmable,
  assertHandoverAppointmentTransition,
  canTransitionHandoverAppointment,
  isHandoverAppointmentStatus,
} from "./handover-appointment";

describe("isHandoverAppointmentStatus", () => {
  it("recognises the statuses the platform stores", () => {
    expect(isHandoverAppointmentStatus("SCHEDULED")).toBe(true);
    expect(isHandoverAppointmentStatus("COMPLETED")).toBe(true);
    expect(isHandoverAppointmentStatus("PENDING")).toBe(false);
  });
});

describe("handover appointment transitions", () => {
  it("allows scheduling through to completion", () => {
    expect(canTransitionHandoverAppointment("SCHEDULED", "CONFIRMED")).toBe(true);
    expect(canTransitionHandoverAppointment("CONFIRMED", "COMPLETED")).toBe(true);
    expect(canTransitionHandoverAppointment("SCHEDULED", "CANCELLED")).toBe(true);
  });

  it("treats a completed or cancelled appointment as final", () => {
    expect(canTransitionHandoverAppointment("COMPLETED", "CANCELLED")).toBe(false);
    expect(canTransitionHandoverAppointment("CANCELLED", "CONFIRMED")).toBe(false);
    expect(() => assertHandoverAppointmentTransition("COMPLETED", "CANCELLED")).toThrow(
      DomainRuleError,
    );
  });
});

describe("handover appointment guards", () => {
  it("confirms only a scheduled appointment", () => {
    expect(() => assertHandoverAppointmentConfirmable("SCHEDULED")).not.toThrow();
    expect(() => assertHandoverAppointmentConfirmable("CONFIRMED")).toThrow(DomainRuleError);
  });

  it("completes only a confirmed appointment", () => {
    expect(() => assertHandoverAppointmentCompletable("CONFIRMED")).not.toThrow();
    expect(() => assertHandoverAppointmentCompletable("SCHEDULED")).toThrow(DomainRuleError);
  });

  it("cancels anything not already completed or cancelled", () => {
    expect(() => assertHandoverAppointmentCancellable("SCHEDULED")).not.toThrow();
    expect(() => assertHandoverAppointmentCancellable("CONFIRMED")).not.toThrow();
    expect(() => assertHandoverAppointmentCancellable("COMPLETED")).toThrow(DomainRuleError);
    expect(() => assertHandoverAppointmentCancellable("CANCELLED")).toThrow(DomainRuleError);
  });
});

describe("assertHandoverAppointmentAcceptable", () => {
  it("accepts a completed, not-yet-accepted handover", () => {
    expect(() =>
      assertHandoverAppointmentAcceptable({ status: "COMPLETED", acceptedAt: null }),
    ).not.toThrow();
  });

  it("refuses acceptance before the appointment is complete", () => {
    expect(() =>
      assertHandoverAppointmentAcceptable({ status: "CONFIRMED", acceptedAt: null }),
    ).toThrow(DomainRuleError);
  });

  it("refuses a second acceptance", () => {
    expect(() =>
      assertHandoverAppointmentAcceptable({ status: "COMPLETED", acceptedAt: new Date() }),
    ).toThrow(DomainRuleError);
  });
});
