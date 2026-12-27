"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canAdminister, isOwner } from "@/lib/permissions";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";
import {
  isValidTimezone,
  profileSettingsSchema,
  workspaceSettingsSchema,
} from "@/lib/validations/settings";
import type { ActionResult } from "./auth";

export async function updateProfileAction(input: unknown): Promise<ActionResult> {
  const parsed = profileSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  if (!isValidTimezone(parsed.data.timezone)) {
    return { ok: false, error: "That timezone is not recognised." };
  }
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: parsed.data.fullName,
      timezone: parsed.data.timezone,
      theme: parsed.data.theme,
      notify_task_assigned: parsed.data.notifyTaskAssigned,
      notify_task_comment: parsed.data.notifyTaskComment,
      notify_invitation: parsed.data.notifyInvitation,
    })
    .eq("id", user.id);
  if (error) return { ok: false, error: "Could not save your profile. Please try again." };
  revalidatePath("/", "layout");
  return { ok: true, message: "Profile saved." };
}

export async function updateWorkspaceAction(
  workspaceSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = workspaceSettingsSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  }
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) return { ok: false, error: "Workspace not found." };
  if (!canAdminister(found.role)) {
    return { ok: false, error: "Only workspace admins can change these settings." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .eq("id", found.workspace.id);
  if (error) return { ok: false, error: "Could not save the workspace. Please try again." };
  await supabase.from("activity_logs").insert({
    workspace_id: found.workspace.id,
    actor_id: user.id,
    action: "workspace.updated",
    entity_type: "workspace",
    entity_id: found.workspace.id,
    metadata: { name: parsed.data.name },
  });
  revalidatePath(`/w/${workspaceSlug}`, "layout");
  return { ok: true, message: "Workspace saved." };
}

export async function deleteWorkspaceAction(
  workspaceSlug: string,
  confirmName: string,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) return { ok: false, error: "Workspace not found." };
  if (!isOwner(found.role)) {
    return { ok: false, error: "Only the workspace owner can delete it." };
  }
  if (confirmName.trim() !== found.workspace.name) {
    return { ok: false, error: "Type the workspace name exactly to confirm." };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspaces")
    .delete()
    .eq("id", found.workspace.id);
  if (error) return { ok: false, error: "Could not delete the workspace. Please try again." };
  redirect("/onboarding");
}

export async function markNotificationReadAction(
  notificationId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not update that notification." };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsReadAction(): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("user_id", user.id)
    .eq("is_read", false);
  if (error) return { ok: false, error: "Could not update notifications." };
  revalidatePath("/", "layout");
  return { ok: true, message: "All caught up." };
}

export async function deleteNotificationAction(
  notificationId: string,
): Promise<ActionResult> {
  const user = await requireUser();
  if (!user) return { ok: false, error: "You need to sign in first." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .delete()
    .eq("id", notificationId)
    .eq("user_id", user.id);
  if (error) return { ok: false, error: "Could not delete that notification." };
  revalidatePath("/", "layout");
  return { ok: true };
}
