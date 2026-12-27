import { describe, expect, it } from "vitest";
import { escapeLike, parsePage, projectSchema, taskSchema } from "./projects";

describe("projectSchema", () => {
  it("rejects due date before start date", () => {
    const res = projectSchema.safeParse({
      name: "Launch", status: "active", color: "#635BEB",
      startDate: "2026-12-10", dueDate: "2026-12-01",
    });
    expect(res.success).toBe(false);
  });
  it("accepts a valid project", () => {
    expect(projectSchema.safeParse({
      name: "Launch", status: "planned", color: "#16A37A",
    }).success).toBe(true);
  });
});

describe("taskSchema", () => {
  it("requires a title and valid priority", () => {
    expect(taskSchema.safeParse({ title: "", status: "todo", priority: "high" }).success).toBe(false);
    expect(taskSchema.safeParse({ title: "Ship it", status: "todo", priority: "urgent" }).success).toBe(true);
  });
});

describe("helpers", () => {
  it("escapes LIKE wildcards", () => {
    expect(escapeLike("50%_done\\")).toBe("50\\%\\_done\\\\");
  });
  it("parses page numbers safely", () => {
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage("-3")).toBe(1);
    expect(parsePage("4")).toBe(4);
  });
});
