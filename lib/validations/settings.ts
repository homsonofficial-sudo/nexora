import { z } from "zod";

export const THEMES = ["light", "dark", "system"] as const;
export type Theme = (typeof THEMES)[number];

export const profileSettingsSchema = z.object({
  fullName: z.string().trim().max(120, "Name is too long."),
  timezone: z.string().trim().min(1, "Choose a timezone.").max(64),
  theme: z.enum(THEMES),
  notifyTaskAssigned: z.boolean(),
  notifyTaskComment: z.boolean(),
  notifyInvitation: z.boolean(),
});

export const workspaceSettingsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Workspace name needs at least 2 characters.")
    .max(80, "Workspace name is too long."),
  description: z.string().trim().max(500, "Description is too long."),
});

export const TIMEZONES = [
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Karachi",
  "Asia/Dubai",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Europe/London",
  "Europe/Berlin",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "Australia/Sydney",
  "Pacific/Auckland",
  "UTC",
] as const;

export function isValidTimezone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
