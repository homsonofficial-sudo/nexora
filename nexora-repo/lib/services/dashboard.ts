import { createClient } from "@/lib/supabase/server";
import type { AnalyticsProject, AnalyticsTask } from "@/lib/analytics";
import type { ActivityLog } from "@/types/database";
import { getMembers, getWorkspaceStats } from "./workspaces";

export interface DashboardData {
  stats: Awaited<ReturnType<typeof getWorkspaceStats>>;
  tasks: AnalyticsTask[];
  projects: AnalyticsProject[];
  activity: (ActivityLog & { actorName: string | null })[];
  memberNames: Map<string, string>;
}

export async function getDashboardData(workspaceId: string): Promise<DashboardData> {
  const supabase = await createClient();
  const [stats, tasksRes, projectsRes, activityRes, members] = await Promise.all([
    getWorkspaceStats(workspaceId),
    supabase
      .from("tasks")
      .select("id,title,project_id,status,priority,assignee_id,due_at,completed_at,created_at")
      .eq("workspace_id", workspaceId),
    supabase
      .from("projects")
      .select("id,name,color,status")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("*")
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false })
      .limit(15),
    getMembers(workspaceId),
  ]);
  const memberNames = new Map(
    members.map((m) => [
      m.user_id,
      m.profile?.full_name || m.profile?.email || "Member",
    ]),
  );
  const activity = ((activityRes.data ?? []) as ActivityLog[]).map((entry) => ({
    ...entry,
    actorName: entry.actor_id ? (memberNames.get(entry.actor_id) ?? null) : null,
  }));
  return {
    stats,
    tasks: (tasksRes.data ?? []) as AnalyticsTask[],
    projects: (projectsRes.data ?? []) as AnalyticsProject[],
    activity,
    memberNames,
  };
}
