import { createClient } from "@/lib/supabase/server";
import type { AppNotification, Profile } from "@/types/database";

export interface NotificationItem extends AppNotification {
  workspaceSlug: string | null;
  workspaceName: string | null;
}

export async function getMyProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .maybeSingle();
  return (data as Profile | null) ?? null;
}

export async function getUnreadNotificationCount(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("is_read", false);
  return count ?? 0;
}

export async function getNotifications(
  userId: string,
  limit = 50,
): Promise<NotificationItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  const rows = (data ?? []) as AppNotification[];

  const workspaceIds = [
    ...new Set(rows.map((n) => n.workspace_id).filter(Boolean)),
  ] as string[];
  const slugById = new Map<string, { slug: string; name: string }>();
  if (workspaceIds.length > 0) {
    const { data: workspaces } = await supabase
      .from("workspaces")
      .select("id, slug, name")
      .in("id", workspaceIds);
    for (const w of workspaces ?? []) {
      slugById.set(w.id as string, {
        slug: w.slug as string,
        name: w.name as string,
      });
    }
  }

  return rows.map((n) => ({
    ...n,
    workspaceSlug: n.workspace_id
      ? (slugById.get(n.workspace_id)?.slug ?? null)
      : null,
    workspaceName: n.workspace_id
      ? (slugById.get(n.workspace_id)?.name ?? null)
      : null,
  }));
}
