import { describe, expect, it } from "vitest";
import { atLeast, canAdminister, canWrite, isOwner } from "./permissions";

describe("workspace permissions", () => {
  it("viewers are read-only", () => {
    expect(canWrite("viewer")).toBe(false);
    expect(canAdminister("viewer")).toBe(false);
  });

  it("members can write but not administer", () => {
    expect(canWrite("member")).toBe(true);
    expect(canAdminister("member")).toBe(false);
  });

  it("admins administer but are not owners", () => {
    expect(canAdminister("admin")).toBe(true);
    expect(isOwner("admin")).toBe(false);
  });

  it("owners can do everything", () => {
    expect(atLeast("owner", "viewer")).toBe(true);
    expect(isOwner("owner")).toBe(true);
  });
});
