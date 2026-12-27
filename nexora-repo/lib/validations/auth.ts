import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email("Enter a valid email address");
export const passwordSchema = z.string().min(8, "Password must be at least 8 characters").max(72);

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your name").max(120),
  email: emailSchema,
  password: passwordSchema,
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password"),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export const resetPasswordSchema = z.object({ password: passwordSchema });

export const createWorkspaceSchema = z.object({
  name: z.string().trim().min(2, "Workspace name needs at least 2 characters").max(80),
  description: z.string().trim().max(500).optional().or(z.literal("")),
});
export type CreateWorkspaceInput = z.infer<typeof createWorkspaceSchema>;

export const inviteSchema = z.object({
  email: emailSchema,
  role: z.enum(["admin", "member", "viewer"]),
});
export type InviteInput = z.infer<typeof inviteSchema>;

export function slugify(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug.length >= 3 ? slug : `${slug}-workspace`.slice(0, 48);
}

/** Only allow internal redirect targets (open-redirect protection). */
export function safeRedirectPath(path: string | null | undefined, fallback = "/onboarding"): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) return fallback;
  return path;
}
