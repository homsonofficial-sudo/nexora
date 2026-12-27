import { describe, expect, it } from "vitest";
import { computePosition } from "./kanban";

describe("computePosition", () => {
  it("starts an empty column at 1000", () => {
    expect(computePosition(null, null)).toBe(1000);
  });
  it("appends after the last card", () => {
    expect(computePosition(3000, null)).toBe(4000);
  });
  it("prepends before the first card", () => {
    expect(computePosition(null, 1000)).toBe(0);
  });
  it("takes the midpoint between neighbours", () => {
    expect(computePosition(1000, 2000)).toBe(1500);
    expect(computePosition(1000, 1500)).toBe(1250);
  });
});
