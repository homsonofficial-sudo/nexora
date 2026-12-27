import { createClient } from "@/lib/supabase/server";
import type { Profile, Workspace, WorkspaceMember, WorkspaceRole } from "@/types/database";

export async function requireUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}

export interface WorkspaceWithRole extends Workspace {
  role: WorkspaceRole;
}

/** Workspaces the signed-in user belongs to (RLS-scoped). */
export async function getMyWorkspaces(): Promise<WorkspaceWithRole[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspaces(*)")
    .order("joined_at", { ascending: true });
  if (error) throw new Error("Could not load your workspaces.");
  return (data ?? []).flatMap((row) => {
    const ws = row.workspaces as unknown as Workspace | null;
    return ws ? [{ ...ws, role: row.role as WorkspaceRole }] : [];
  });
}

/**
 * Resolve a workspace by slug for the signed-in user.
 * Returns null for non-members too, so existence is never leaked.
 */
export async function getWorkspaceBySlug(
  slug: string,
): Promise<{ workspace: Workspace; role: WorkspaceRole } | null> {
  const supabase = await createClient();
  const { data: workspace } = await supabase
    .from("workspaces")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();
  if (!workspace) return null;
  const user = await requireUser();
  if (!user) return null;
  const { data: member } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspace.id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!member) return null;
  return { workspace: workspace as Workspace, role: member.role as WorkspaceRole };
}

export interface MemberWithProfile extends WorkspaceMember {
  profile: Pick<Profile, "id" | "email" | "full_name" | "avatar_url"> | null;
}

export async function getMembers(workspaceId: string): Promise<MemberWithProfile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("*, profiles(id, email, full_name, avatar_url)")
    .eq("workspace_id", workspaceId)
    .order("joined_at", { ascending: true });
  if (error) throw new Error("Could not load team members.");
  return (data ?? []).map((row) => ({
    workspace_id: row.workspace_id,
    user_id: row.user_id,
    role: row.role as WorkspaceRole,
    joined_at: row.joined_at,
    profile: (row.profiles as MemberWithProfile["profile"]) ?? null,
  }));
}

export async function getPendingInvitations(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("invitations")
    .select("id, email, role, status, expires_at, created_at")
    .eq("workspace_id", workspaceId)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load invitations.");
  return data ?? [];
}

/** Real counts for the dashboard — computed from the database. */
export async function getWorkspaceStats(workspaceId: string) {
  const supabase = await createClient();
  const [members, projects, tasks, openTasks] = await Promise.all([
    supabase.from("workspace_members").select("*", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("projects").select("*", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("tasks").select("*", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("tasks").select("*", { count: "exact", head: true }).eq("workspace_id", workspaceId).neq("status", "done"),
  ]);
  return {
    members: members.count ?? 0,
    projects: projects.count ?? 0,
    tasks: tasks.count ?? 0,
    openTasks: openTasks.count ?? 0,
  };
}
