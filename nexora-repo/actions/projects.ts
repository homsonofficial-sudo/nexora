"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { canAdminister, canWrite } from "@/lib/permissions";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";
import { commentSchema, projectSchema, taskSchema } from "@/lib/validations/projects";
import type { ActionResult } from "./auth";
import type { TaskStatus } from "@/types/database";

async function context(workspaceSlug: string, write = true) {
  const user = await requireUser();
  if (!user) return { error: "You need to sign in first." as const };
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) return { error: "Workspace not found." as const };
  if (write && !canWrite(found.role)) {
    return { error: "Viewers cannot make changes in this workspace." as const };
  }
  return { user, ...found };
}

async function logActivity(
  workspaceId: string,
  actorId: string,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown> = {},
) {
  const supabase = await createClient();
  await supabase.from("activity_logs").insert({
    workspace_id: workspaceId,
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    metadata,
  });
}

function revalidateWorkspace(slug: string) {
  revalidatePath(`/w/${slug}/projects`);
  revalidatePath(`/w/${slug}/tasks`);
  revalidatePath(`/w/${slug}/board`);
  revalidatePath(`/w/${slug}/dashboard`);
}

export async function createProjectAction(
  workspaceSlug: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: ctx.workspace.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
      status: parsed.data.status,
      color: parsed.data.color,
      lead_id: parsed.data.leadId || null,
      created_by: ctx.user.id,
      start_date: parsed.data.startDate || null,
      due_date: parsed.data.dueDate || null,
    })
    .select("id")
    .single();
  if (error || !data) return { ok: false, error: "Could not create the project." };
  await logActivity(ctx.workspace.id, ctx.user.id, "project.created", "project", data.id, {
    name: parsed.data.name,
  });
  revalidateWorkspace(workspaceSlug);
  redirect(`/w/${workspaceSlug}/projects/${data.id}`);
}

export async function updateProjectAction(
  workspaceSlug: string,
  projectId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = projectSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("projects")
    .update({
      name: parsed.data.name,
      description: parsed.data.description || null,
      status: parsed.data.status,
      color: parsed.data.color,
      lead_id: parsed.data.leadId || null,
      start_date: parsed.data.startDate || null,
      due_date: parsed.data.dueDate || null,
      archived_at: parsed.data.status === "archived" ? new Date().toISOString() : null,
    })
    .eq("id", projectId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not update the project." };
  await logActivity(ctx.workspace.id, ctx.user.id, "project.updated", "project", projectId);
  revalidateWorkspace(workspaceSlug);
  revalidatePath(`/w/${workspaceSlug}/projects/${projectId}`);
  return { ok: true, message: "Project saved." };
}

export async function deleteProjectAction(
  workspaceSlug: string,
  projectId: string,
): Promise<ActionResult> {
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { data: project } = await supabase
    .from("projects")
    .select("created_by, name")
    .eq("id", projectId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!project) return { ok: false, error: "Project not found." };
  if (!canAdminister(ctx.role) && project.created_by !== ctx.user.id) {
    return { ok: false, error: "Only admins or the project creator can delete it." };
  }
  const { error } = await supabase
    .from("projects")
    .delete()
    .eq("id", projectId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not delete the project." };
  await logActivity(ctx.workspace.id, ctx.user.id, "project.deleted", "project", projectId, {
    name: project.name,
  });
  revalidateWorkspace(workspaceSlug);
  redirect(`/w/${workspaceSlug}/projects`);
}

export async function createTaskAction(
  workspaceSlug: string,
  projectId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();

  const { data: project } = await supabase
    .from("projects")
    .select("id")
    .eq("id", projectId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!project) return { ok: false, error: "Project not found." };

  const { data: last } = await supabase
    .from("tasks")
    .select("position")
    .eq("project_id", projectId)
    .eq("status", parsed.data.status)
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data, error } = await supabase
    .from("tasks")
    .insert({
      project_id: projectId,
      workspace_id: ctx.workspace.id,
      title: parsed.data.title,
      description: parsed.data.description || null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      assignee_id: parsed.data.assigneeId || null,
      created_by: ctx.user.id,
      position: (last?.position ?? 0) + 1000,
      due_at: parsed.data.dueAt ? new Date(parsed.data.dueAt).toISOString() : null,
    })
    .select("id")
    .single();
  if (error || !data) {
    return {
      ok: false,
      error: error?.code === "23503"
        ? "The assignee must be a member of this workspace."
        : "Could not create the task.",
    };
  }
  await logActivity(ctx.workspace.id, ctx.user.id, "task.created", "task", data.id, {
    title: parsed.data.title,
  });
  revalidateWorkspace(workspaceSlug);
  revalidatePath(`/w/${workspaceSlug}/projects/${projectId}`);
  return { ok: true, message: "Task created." };
}

export async function updateTaskAction(
  workspaceSlug: string,
  taskId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = taskSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({
      title: parsed.data.title,
      description: parsed.data.description || null,
      status: parsed.data.status,
      priority: parsed.data.priority,
      assignee_id: parsed.data.assigneeId || null,
      due_at: parsed.data.dueAt ? new Date(parsed.data.dueAt).toISOString() : null,
    })
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) {
    return {
      ok: false,
      error: error.code === "23503"
        ? "The assignee must be a member of this workspace."
        : "Could not update the task.",
    };
  }
  await logActivity(ctx.workspace.id, ctx.user.id, "task.updated", "task", taskId, {
    status: parsed.data.status,
  });
  revalidateWorkspace(workspaceSlug);
  revalidatePath(`/w/${workspaceSlug}/tasks/${taskId}`);
  return { ok: true, message: "Task saved." };
}

export async function setTaskStatusAction(
  workspaceSlug: string,
  taskId: string,
  status: TaskStatus,
): Promise<ActionResult> {
  if (!["todo", "in_progress", "in_review", "done"].includes(status)) {
    return { ok: false, error: "Invalid status." };
  }
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("tasks")
    .update({ status })
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not update the task status." };
  await logActivity(ctx.workspace.id, ctx.user.id, "task.status_changed", "task", taskId, { status });
  revalidateWorkspace(workspaceSlug);
  return { ok: true, message: "Status updated." };
}

export async function deleteTaskAction(
  workspaceSlug: string,
  taskId: string,
): Promise<ActionResult> {
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { data: task } = await supabase
    .from("tasks")
    .select("created_by, title, project_id")
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!task) return { ok: false, error: "Task not found." };
  if (!canAdminister(ctx.role) && task.created_by !== ctx.user.id) {
    return { ok: false, error: "Only admins or the task creator can delete it." };
  }
  const { error } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not delete the task." };
  await logActivity(ctx.workspace.id, ctx.user.id, "task.deleted", "task", taskId, {
    title: task.title,
  });
  revalidateWorkspace(workspaceSlug);
  redirect(`/w/${workspaceSlug}/projects/${task.project_id}`);
}

export async function addCommentAction(
  workspaceSlug: string,
  taskId: string,
  input: unknown,
): Promise<ActionResult> {
  const parsed = commentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { data: task } = await supabase
    .from("tasks")
    .select("id")
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!task) return { ok: false, error: "Task not found." };
  const { error } = await supabase.from("task_comments").insert({
    task_id: taskId,
    workspace_id: ctx.workspace.id,
    author_id: ctx.user.id,
    body: parsed.data.body,
  });
  if (error) return { ok: false, error: "Could not post the comment." };
  revalidatePath(`/w/${workspaceSlug}/tasks/${taskId}`);
  return { ok: true, message: "Comment posted." };
}

export async function deleteCommentAction(
  workspaceSlug: string,
  taskId: string,
  commentId: string,
): Promise<ActionResult> {
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("task_comments")
    .delete()
    .eq("id", commentId)
    .eq("task_id", taskId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not delete the comment." };
  revalidatePath(`/w/${workspaceSlug}/tasks/${taskId}`);
  return { ok: true, message: "Comment deleted." };
}

const moveSchema = z.object({
  status: z.enum(["todo", "in_progress", "in_review", "done"]),
  position: z.number().finite(),
});

export async function moveTaskAction(
  workspaceSlug: string,
  taskId: string,
  status: TaskStatus,
  position: number,
): Promise<ActionResult> {
  const parsed = moveSchema.safeParse({ status, position });
  if (!parsed.success) return { ok: false, error: "Invalid move." };
  const ctx = await context(workspaceSlug);
  if ("error" in ctx) return { ok: false, error: ctx.error ?? "Not allowed." };
  const supabase = await createClient();
  const { data: existing } = await supabase
    .from("tasks")
    .select("id,status,project_id")
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Task not found." };
  const { error } = await supabase
    .from("tasks")
    .update({ status: parsed.data.status, position: parsed.data.position })
    .eq("id", taskId)
    .eq("workspace_id", ctx.workspace.id);
  if (error) return { ok: false, error: "Could not move the task. Try again." };
  if (existing.status !== parsed.data.status) {
    await logActivity(ctx.workspace.id, ctx.user.id, "task.status_changed", "task", taskId, {
      from: existing.status,
      to: parsed.data.status,
      via: "board",
    });
  }
  revalidateWorkspace(workspaceSlug);
  return { ok: true };
}
