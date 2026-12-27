import { describe, expect, it } from "vitest";
import { registerSchema, safeRedirectPath, slugify } from "./auth";

describe("slugify", () => {
  it("makes url-safe slugs", () => {
    expect(slugify("Homson's Team!")).toBe("homson-s-team");
    expect(slugify("  NEXORA   HQ ")).toBe("nexora-hq");
  });
  it("pads very short names to satisfy the DB constraint", () => {
    expect(slugify("AI").length).toBeGreaterThanOrEqual(3);
  });
});

describe("registerSchema", () => {
  it("normalises email and rejects short passwords", () => {
    const ok = registerSchema.parse({ fullName: "Homson", email: " A@B.COM ", password: "longenough" });
    expect(ok.email).toBe("a@b.com");
    expect(registerSchema.safeParse({ fullName: "H", email: "a@b.com", password: "short" }).success).toBe(false);
  });
});

describe("safeRedirectPath", () => {
  it("blocks open redirects", () => {
    expect(safeRedirectPath("https://evil.example")).toBe("/onboarding");
    expect(safeRedirectPath("//evil.example")).toBe("/onboarding");
    expect(safeRedirectPath("/invite/abc")).toBe("/invite/abc");
  });
});
