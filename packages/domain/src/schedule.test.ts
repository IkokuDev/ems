import { describe, expect, it } from "vitest";
import { DomainRuleError } from "./errors";
import {
  assertMilestoneDateRevision,
  assertNoDependencyCycle,
  assertTaskDependency,
  clientVisibleMilestones,
  milestoneDelay,
  summariseDeadline,
} from "./schedule";

describe("assertTaskDependency", () => {
  it("rejects a task depending on itself", () => {
    expect(() => assertTaskDependency({ taskId: "t1", dependsOnTaskId: "t1" })).toThrow(
      DomainRuleError,
    );
  });

  it("rejects two tasks from different projects", () => {
    expect(() =>
      assertTaskDependency({
        taskId: "t1",
        dependsOnTaskId: "t2",
        taskProjectId: "p1",
        dependsOnProjectId: "p2",
      }),
    ).toThrow(DomainRuleError);
  });

  it("accepts two distinct tasks in the same project", () => {
    expect(() =>
      assertTaskDependency({
        taskId: "t1",
        dependsOnTaskId: "t2",
        taskProjectId: "p1",
        dependsOnProjectId: "p1",
      }),
    ).not.toThrow();
  });

  it("accepts a link when the projects are not yet known", () => {
    expect(() => assertTaskDependency({ taskId: "t1", dependsOnTaskId: "t2" })).not.toThrow();
  });
});

describe("assertNoDependencyCycle", () => {
  it("accepts a first dependency", () => {
    expect(() => assertNoDependencyCycle("b", "a", [])).not.toThrow();
  });

  it("rejects a direct cycle", () => {
    const edges = [{ taskId: "a", dependsOnTaskId: "b" }];
    expect(() => assertNoDependencyCycle("b", "a", edges)).toThrow(DomainRuleError);
  });

  it("rejects a transitive cycle", () => {
    const edges = [
      { taskId: "a", dependsOnTaskId: "b" },
      { taskId: "b", dependsOnTaskId: "c" },
    ];
    expect(() => assertNoDependencyCycle("c", "a", edges)).toThrow(DomainRuleError);
  });

  it("accepts a diamond that does not close a loop", () => {
    const edges = [
      { taskId: "b", dependsOnTaskId: "a" },
      { taskId: "c", dependsOnTaskId: "a" },
    ];
    expect(() => assertNoDependencyCycle("d", "b", edges)).not.toThrow();
  });
});

describe("summariseDeadline", () => {
  const now = new Date("2026-06-15T12:00:00.000Z");

  it("marks a done task, regardless of its dates", () => {
    expect(
      summariseDeadline({ status: "DONE", plannedEnd: new Date("2026-01-01") }, [], now).state,
    ).toBe("DONE");
  });

  it("marks a task with an actual end as done", () => {
    expect(
      summariseDeadline({ status: "IN_PROGRESS", actualEnd: new Date("2026-06-01") }, [], now)
        .state,
    ).toBe("DONE");
  });

  it("marks a past planned end as overdue with a negative day count", () => {
    const summary = summariseDeadline(
      { status: "IN_PROGRESS", plannedEnd: new Date("2026-06-10") },
      [],
      now,
    );
    expect(summary.state).toBe("OVERDUE");
    expect(summary.daysUntilDue).toBe(-5);
  });

  it("marks a task with unfinished dependencies as blocked", () => {
    expect(
      summariseDeadline(
        { status: "TODO", plannedEnd: new Date("2026-09-01") },
        ["DONE", "IN_PROGRESS"],
        now,
      ).state,
    ).toBe("BLOCKED");
  });

  it("marks a task due within a week as due soon", () => {
    const summary = summariseDeadline(
      { status: "TODO", plannedEnd: new Date("2026-06-18") },
      ["DONE"],
      now,
    );
    expect(summary.state).toBe("DUE_SOON");
    expect(summary.daysUntilDue).toBe(3);
  });

  it("marks a well-ahead task as on track", () => {
    expect(
      summariseDeadline({ status: "TODO", plannedEnd: new Date("2026-09-01") }, [], now).state,
    ).toBe("ON_TRACK");
  });

  it("marks an undated, unblocked task as unscheduled", () => {
    expect(summariseDeadline({ status: "TODO" }, [], now).state).toBe("UNSCHEDULED");
  });
});

describe("milestoneDelay", () => {
  it("reports a slip and counts the days", () => {
    const delay = milestoneDelay({
      originalPlannedDate: "2026-06-01",
      plannedDate: "2026-06-11",
    });
    expect(delay).toEqual({
      delayed: true,
      originalDate: "2026-06-01",
      revisedDate: "2026-06-11",
      daysSlipped: 10,
    });
  });

  it("does not treat an early or unchanged date as a delay", () => {
    expect(
      milestoneDelay({ originalPlannedDate: "2026-06-01", plannedDate: "2026-06-01" }).delayed,
    ).toBe(false);
    expect(
      milestoneDelay({ originalPlannedDate: "2026-06-01", plannedDate: "2026-05-01" }).delayed,
    ).toBe(false);
  });

  it("needs both dates to call a delay", () => {
    expect(milestoneDelay({ plannedDate: "2026-06-11" }).delayed).toBe(false);
    expect(milestoneDelay({ originalPlannedDate: "2026-06-01" }).delayed).toBe(false);
  });

  it("keeps the original date beside the revised one", () => {
    const delay = milestoneDelay({ originalPlannedDate: "2026-06-01", plannedDate: "2026-07-01" });
    expect(delay.originalDate).toBe("2026-06-01");
    expect(delay.revisedDate).toBe("2026-07-01");
  });
});

describe("assertMilestoneDateRevision", () => {
  it("accepts valid dates and absences", () => {
    expect(() =>
      assertMilestoneDateRevision({ originalPlannedDate: "2026-06-01", plannedDate: "2026-07-01" }),
    ).not.toThrow();
    expect(() => assertMilestoneDateRevision({})).not.toThrow();
  });

  it("rejects an unparseable date", () => {
    expect(() => assertMilestoneDateRevision({ plannedDate: "not-a-date" })).toThrow(
      DomainRuleError,
    );
  });
});

describe("clientVisibleMilestones", () => {
  it("shows only the milestones staff approved for the client", () => {
    const milestones = [
      { id: "m1", clientVisible: true },
      { id: "m2", clientVisible: false },
      { id: "m3", clientVisible: true },
    ];
    expect(clientVisibleMilestones(milestones).map((milestone) => milestone.id)).toEqual([
      "m1",
      "m3",
    ]);
  });
});
