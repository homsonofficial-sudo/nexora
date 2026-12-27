"use server";

import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canAdminister, type WorkspaceRole } from "@/lib/permissions";
import { sendInviteEmail } from "@/lib/email";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";
import { createWorkspaceSchema, inviteSchema, slugify } from "@/lib/validations/auth";
import type { ActionResult } from "./auth";

export async function createWorkspaceAction(input: unknown): Promise<ActionResult> {
  const parsed = createWorkspaceSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const supabase = await createClient();

  const base = slugify(parsed.data.name);
  for (let attempt = 0; attempt < 5; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomBytes(2).toString("hex")}`;
    const { data, error } = await supabase
      .from("workspaces")
      .insert({
        name: parsed.data.name,
        slug,
        description: parsed.data.description || null,
        owner_id: user.id,
      })
      .select("slug")
      .single();
    if (!error && data) redirect(`/w/${data.slug}/dashboard`);
    if (error && error.code !== "23505") {
      return { ok: false, error: "Could not create the workspace. Please try again." };
    }
  }
  return { ok: false, error: "That workspace name is taken. Try a slightly different name." };
}

export type InviteResult =
  | { ok: true; inviteUrl: string; email: string; emailSent: boolean }
  | { ok: false; error: string };

export async function inviteMemberAction(
  workspaceSlug: string,
  input: unknown,
): Promise<InviteResult> {
  const parsed = inviteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) return { ok: false, error: "Workspace not found." };
  if (!canAdminister(found.role)) {
    return { ok: false, error: "Only owners and admins can invite members." };
  }
  if (parsed.data.email === user.email?.toLowerCase()) {
    return { ok: false, error: "You are already a member of this workspace." };
  }

  const token = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const supabase = await createClient();
  const { error } = await supabase.from("invitations").insert({
    workspace_id: found.workspace.id,
    email: parsed.data.email,
    role: parsed.data.role,
    token_hash: tokenHash,
    invited_by: user.id,
  });
  if (error) {
    return {
      ok: false,
      error:
        error.code === "23505"
          ? "That email already has a pending invitation."
          : "Could not create the invitation.",
    };
  }
  await supabase.from("activity_logs").insert({
    workspace_id: found.workspace.id,
    actor_id: user.id,
    action: "member.invited",
    entity_type: "invitation",
    metadata: { email: parsed.data.email, role: parsed.data.role },
  });
  revalidatePath(`/w/${workspaceSlug}/team`);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const inviteUrl = `${base}/invite/${token}`;
  // Email is best-effort: the invitation exists either way, and the raw
  // token is shown once to the admin as a fallback. Never stored.
  const emailSent = await sendInviteEmail({
    to: parsed.data.email,
    workspaceName: found.workspace.name,
    inviterEmail: user.email ?? "A teammate",
    role: parsed.data.role,
    inviteUrl,
  });
  return { ok: true, email: parsed.data.email, inviteUrl, emailSent };
}

async function requireAdmin(workspaceSlug: string) {
  const user = await requireUser();
  if (!user) return { error: "You need to sign in first." as const };
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) return { error: "Workspace not found." as const };
  if (!canAdminister(found.role)) {
    return { error: "Only owners and admins can manage members." as const };
  }
  return { user, ...found };
}

export async function changeRoleAction(
  workspaceSlug: string,
  userId: string,
  role: WorkspaceRole,
): Promise<ActionResult> {
  if (!["owner", "admin", "member", "viewer"].includes(role)) {
    return { ok: false, error: "Invalid role." };
  }
  const ctx = await requireAdmin(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  if (ctx.role !== "owner" && role === "owner") {
    return { ok: false, error: "Only an owner can grant ownership." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_members")
    .update({ role })
    .eq("workspace_id", ctx.workspace.id)
    .eq("user_id", userId);
  if (error) {
    return {
      ok: false,
      error: error.message.includes("at least one owner")
        ? "A workspace must keep at least one owner."
        : "Could not change that role.",
    };
  }
  revalidatePath(`/w/${workspaceSlug}/team`);
  return { ok: true, message: "Role updated." };
}

export async function removeMemberAction(
  workspaceSlug: string,
  userId: string,
): Promise<ActionResult> {
  const ctx = await requireAdmin(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  if (userId === ctx.user.id) {
    return { ok: false, error: "You cannot remove yourself here." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("workspace_id", ctx.workspace.id)
    .eq("user_id", userId);
  if (error) {
    return {
      ok: false,
      error: error.message.includes("at least one owner")
        ? "A workspace must keep at least one owner."
        : "Could not remove that member.",
    };
  }
  revalidatePath(`/w/${workspaceSlug}/team`);
  return { ok: true, message: "Member removed." };
}

export async function revokeInvitationAction(
  workspaceSlug: string,
  invitationId: string,
): Promise<ActionResult> {
  const ctx = await requireAdmin(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("workspace_id", ctx.workspace.id)
    .eq("status", "pending");
  if (error) return { ok: false, error: "Could not revoke that invitation." };
  revalidatePath(`/w/${workspaceSlug}/team`);
  return { ok: true, message: "Invitation revoked." };
}

export async function acceptInvitationAction(token: string): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "Sign in with the invited email to accept." };
  const supabase = await createClient();
  const { data: workspaceId, error } = await supabase.rpc("accept_invitation", {
    raw_token: token,
  });
  if (error) return { ok: false, error: error.message };
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("slug")
    .eq("id", workspaceId)
    .single();
  (await cookies()).delete("nexora-pending-invite");
  redirect(workspace ? `/w/${workspace.slug}/dashboard` : "/onboarding");
}
