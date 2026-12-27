import { describe, expect, it } from "vitest";
import {
  completionRate,
  completionTrend,
  describeActivity,
  overdueTasks,
  projectProgress,
  statusDistribution,
  upcomingTasks,
  workload,
  type AnalyticsTask,
} from "./analytics";

const now = new Date("2026-12-27T12:00:00Z");
function task(partial: Partial<AnalyticsTask>): AnalyticsTask {
  return {
    id: Math.random().toString(36).slice(2),
    title: "T",
    project_id: "p1",
    status: "todo",
    priority: "medium",
    assignee_id: "u1",
    due_at: null,
    completed_at: null,
    created_at: "2026-12-20T00:00:00Z",
    ...partial,
  };
}

const tasks = [
  task({ status: "done", completed_at: "2026-12-27T09:00:00Z" }),
  task({ status: "done", completed_at: "2026-12-26T09:00:00Z", assignee_id: "u2" }),
  task({ status: "in_progress", due_at: "2026-12-26T09:00:00Z" }),
  task({ status: "todo", due_at: "2026-12-30T09:00:00Z", assignee_id: null }),
];

describe("analytics", () => {
  it("computes completion rate, zero on empty", () => {
    expect(completionRate(tasks)).toBe(50);
    expect(completionRate([])).toBe(0);
  });
  it("distributes statuses", () => {
    expect(statusDistribution(tasks).map((s) => s.count)).toEqual([1, 1, 0, 2]);
  });
  it("buckets completions by day", () => {
    const trend = completionTrend(tasks, 14, now);
    expect(trend).toHaveLength(14);
    expect(trend.at(-1)?.completed).toBe(1);
    expect(trend.at(-2)?.completed).toBe(1);
    expect(trend.reduce((sum, b) => sum + b.completed, 0)).toBe(2);
  });
  it("counts open workload per assignee", () => {
    const names = new Map([["u1", "Homson"], ["u2", "Priya"]]);
    expect(workload(tasks, names)).toEqual([
      { name: "Homson", open: 1 },
      { name: "Unassigned", open: 1 },
    ]);
  });
  it("finds overdue and upcoming", () => {
    expect(overdueTasks(tasks, now)).toHaveLength(1);
    expect(upcomingTasks(tasks, 7, now)).toHaveLength(1);
  });
  it("computes project progress", () => {
    const [p] = projectProgress(tasks, [
      { id: "p1", name: "Site", color: "#635BEB", status: "active" },
    ]);
    expect(p).toMatchObject({ total: 4, done: 2, percent: 50 });
  });
  it("describes activity actions", () => {
    expect(describeActivity("task.status_changed")).toBe("moved a task");
    expect(describeActivity("custom.thing_happened")).toBe("custom thing happened");
  });
});
