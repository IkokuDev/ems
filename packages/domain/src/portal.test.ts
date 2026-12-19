import { describe, expect, it } from "vitest";
import {
  clientPaymentLedger,
  clientVisibleReports,
  clientVisibleSiteUpdates,
  findPortalProjectLink,
  hasPortalAccessToProject,
} from "./portal";
import type { PortalProjectLink } from "./portal";

const links: PortalProjectLink[] = [
  { stakeholderId: "s1", projectId: "p1", hasPortalAccess: true },
  { stakeholderId: "s2", projectId: "p2", hasPortalAccess: false },
];

describe("findPortalProjectLink", () => {
  it("returns the link only when it grants portal access", () => {
    expect(findPortalProjectLink(links, "p1")?.stakeholderId).toBe("s1");
    expect(findPortalProjectLink(links, "p2")).toBeNull();
    expect(findPortalProjectLink(links, "p3")).toBeNull();
  });
});

describe("hasPortalAccessToProject", () => {
  it("is true only for a granted project", () => {
    expect(hasPortalAccessToProject(links, "p1")).toBe(true);
    expect(hasPortalAccessToProject(links, "p2")).toBe(false);
  });
});

describe("clientVisibleSiteUpdates", () => {
  it("keeps only the updates shared with the client", () => {
    const updates = [
      { id: "a", sharedWithClient: true },
      { id: "b", sharedWithClient: false },
    ];
    expect(clientVisibleSiteUpdates(updates).map((u) => u.id)).toEqual(["a"]);
  });
});

describe("clientVisibleReports", () => {
  it("keeps only reports that are both shared and in the shared state", () => {
    const reports = [
      { id: "a", status: "SHARED", sharedWithClient: true },
      { id: "b", status: "APPROVED", sharedWithClient: true },
      { id: "c", status: "SHARED", sharedWithClient: false },
      { id: "d", status: "DRAFT", sharedWithClient: true },
    ];
    expect(clientVisibleReports(reports).map((r) => r.id)).toEqual(["a"]);
  });
});

describe("clientPaymentLedger", () => {
  const milestones = [
    { id: "m1", name: "Deposit", dueDate: "2026-01-10", amount: 1000 },
    { id: "m2", name: "Topping out", dueDate: "2026-06-10", amount: 2000 },
  ];

  it("pairs each instalment with the receipts attributed to it", () => {
    const ledger = clientPaymentLedger(milestones, [
      { paymentMilestoneId: "m1", amount: 1000 },
      { paymentMilestoneId: "m2", amount: 500 },
    ]);

    expect(ledger.entries).toEqual([
      {
        id: "m1",
        label: "Deposit",
        dueDate: "2026-01-10",
        amount: 1000,
        paidAmount: 1000,
        outstanding: 0,
        state: "PAID",
      },
      {
        id: "m2",
        label: "Topping out",
        dueDate: "2026-06-10",
        amount: 2000,
        paidAmount: 500,
        outstanding: 1500,
        state: "PART_PAID",
      },
    ]);
    expect(ledger.scheduledTotal).toBe(3000);
    expect(ledger.received).toBe(1500);
    expect(ledger.outstanding).toBe(1500);
  });

  it("counts an unattributed receipt towards the totals but no instalment", () => {
    const ledger = clientPaymentLedger(milestones, [{ paymentMilestoneId: null, amount: 400 }]);

    expect(ledger.entries.every((entry) => entry.state === "OUTSTANDING")).toBe(true);
    expect(ledger.received).toBe(400);
    expect(ledger.outstanding).toBe(2600);
  });
});
