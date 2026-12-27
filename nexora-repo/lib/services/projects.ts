import { createClient } from "@/lib/supabase/server";
import { escapeLike } from "@/lib/validations/projects";
import type { Project, Task, TaskComment } from "@/types/database";

export const PROJECTS_PAGE_SIZE = 12;
export const TASKS_PAGE_SIZE = 25;

export async function getProjects(
  workspaceId: string,
  opts: { q?: string; status?: string; page: number },
): Promise<{ projects: (Project & { taskCount: number })[]; total: number }> {
  const supabase = await createClient();
  let query = supabase
    .from("projects")
    .select("*", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });
  if (opts.q) query = query.ilike("name", `%${escapeLike(opts.q)}%`);
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
  const from = (opts.page - 1) * PROJECTS_PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + PROJECTS_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load projects.");
  const projects = (data ?? []) as Project[];

  // Real per-project task counts in one query.
  const counts = new Map<string, number>();
  if (projects.length > 0) {
    const { data: tasks } = await supabase
      .from("tasks")
      .select("project_id")
      .in("project_id", projects.map((p) => p.id));
    for (const t of tasks ?? []) counts.set(t.project_id, (counts.get(t.project_id) ?? 0) + 1);
  }
  return {
    projects: projects.map((p) => ({ ...p, taskCount: counts.get(p.id) ?? 0 })),
    total: count ?? 0,
  };
}

export async function getProject(workspaceId: string, projectId: string): Promise<Project | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("id", projectId)
    .maybeSingle();
  return (data as Project) ?? null;
}

export interface TaskWithRefs extends Task {
  projectName: string | null;
  assigneeName: string | null;
  assigneeEmail: string | null;
}

export async function getTasks(
  workspaceId: string,
  opts: {
    q?: string;
    status?: string;
    priority?: string;
    assigneeId?: string;
    projectId?: string;
    page: number;
  },
): Promise<{ tasks: TaskWithRefs[]; total: number }> {
  const supabase = await createClient();
  let query = supabase
    .from("tasks")
    .select("*, projects(name)", { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("due_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false });
  if (opts.projectId) query = query.eq("project_id", opts.projectId);
  if (opts.q) query = query.ilike("title", `%${escapeLike(opts.q)}%`);
  if (opts.status && opts.status !== "all") query = query.eq("status", opts.status);
  if (opts.priority && opts.priority !== "all") query = query.eq("priority", opts.priority);
  if (opts.assigneeId) query = query.eq("assignee_id", opts.assigneeId);
  const from = (opts.page - 1) * TASKS_PAGE_SIZE;
  const { data, count, error } = await query.range(from, from + TASKS_PAGE_SIZE - 1);
  if (error) throw new Error("Could not load tasks.");
  const rows = (data ?? []) as unknown as (Task & { projects: { name: string } | null })[];
  const profiles = await getProfileMap(rows.map((r) => r.assignee_id));
  const tasks = rows.map((r) => ({
    ...r,
    projectName: r.projects?.name ?? null,
    assigneeName: (r.assignee_id && profiles.get(r.assignee_id)?.full_name) || null,
    assigneeEmail: (r.assignee_id && profiles.get(r.assignee_id)?.email) || null,
  }));
  return { tasks, total: count ?? 0 };
}

export async function getTask(workspaceId: string, taskId: string): Promise<TaskWithRefs | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tasks")
    .select("*, projects(name)")
    .eq("workspace_id", workspaceId)
    .eq("id", taskId)
    .maybeSingle();
  if (!data) return null;
  const r = data as unknown as Task & { projects: { name: string } | null };
  const profiles = await getProfileMap([r.assignee_id]);
  return {
    ...r,
    projectName: r.projects?.name ?? null,
    assigneeName: (r.assignee_id && profiles.get(r.assignee_id)?.full_name) || null,
    assigneeEmail: (r.assignee_id && profiles.get(r.assignee_id)?.email) || null,
  };
}

export interface CommentWithAuthor extends TaskComment {
  authorName: string | null;
  authorEmail: string | null;
}

export async function getComments(taskId: string): Promise<CommentWithAuthor[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("task_comments")
    .select("*, profiles(full_name, email)")
    .eq("task_id", taskId)
    .order("created_at", { ascending: true });
  if (error) throw new Error("Could not load comments.");
  return (data ?? []).map((row) => {
    const r = row as unknown as TaskComment & {
      profiles: { full_name: string; email: string } | null;
    };
    return {
      ...r,
      authorName: r.profiles?.full_name || null,
      authorEmail: r.profiles?.email ?? null,
    };
  });
}

async function getProfileMap(ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))];
  const map = new Map<string, { full_name: string; email: string }>();
  if (unique.length === 0) return map;
  const supabase = await createClient();
  const { data } = await supabase.from("profiles").select("id, full_name, email").in("id", unique);
  for (const row of data ?? []) map.set(row.id, { full_name: row.full_name, email: row.email });
  return map;
}

export interface BoardProject {
  id: string;
  name: string;
  color: string;
  status: string;
}

export async function getBoardProjects(workspaceId: string): Promise<BoardProject[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("projects")
    .select("id,name,color,status")
    .eq("workspace_id", workspaceId)
    .neq("status", "archived")
    .order("created_at", { ascending: true });
  return (data ?? []) as BoardProject[];
}

export async function getBoardTasks(
  workspaceId: string,
  projectId: string,
): Promise<TaskWithRefs[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("tasks")
    .select("*")
    .eq("workspace_id", workspaceId)
    .eq("project_id", projectId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  const tasks = (data ?? []) as Task[];
  const profiles = await getProfileMap(tasks.map((t) => t.assignee_id));
  return tasks.map((t) => ({
    ...t,
    projectName: null,
    assigneeName: t.assignee_id ? (profiles.get(t.assignee_id)?.full_name ?? null) : null,
    assigneeEmail: t.assignee_id ? (profiles.get(t.assignee_id)?.email ?? null) : null,
  }));
}
