import { describe, expect, it } from "vitest";
import {
  isValidTimezone,
  profileSettingsSchema,
  workspaceSettingsSchema,
} from "./settings";

describe("profileSettingsSchema", () => {
  const base = {
    fullName: "Homson",
    timezone: "Asia/Kolkata",
    theme: "system" as const,
    notifyTaskAssigned: true,
    notifyTaskComment: false,
    notifyInvitation: true,
  };
  it("accepts valid settings", () => {
    expect(profileSettingsSchema.safeParse(base).success).toBe(true);
  });
  it("rejects an unknown theme", () => {
    expect(
      profileSettingsSchema.safeParse({ ...base, theme: "neon" }).success,
    ).toBe(false);
  });
  it("rejects an over-long name", () => {
    expect(
      profileSettingsSchema.safeParse({ ...base, fullName: "x".repeat(121) })
        .success,
    ).toBe(false);
  });
});

describe("workspaceSettingsSchema", () => {
  it("requires a 2+ character name", () => {
    expect(
      workspaceSettingsSchema.safeParse({ name: "A", description: "" }).success,
    ).toBe(false);
    expect(
      workspaceSettingsSchema.safeParse({ name: "Acme", description: "" }).success,
    ).toBe(true);
  });
});

describe("isValidTimezone", () => {
  it("recognises real zones and rejects junk", () => {
    expect(isValidTimezone("Asia/Kolkata")).toBe(true);
    expect(isValidTimezone("Mars/Olympus")).toBe(false);
  });
});
