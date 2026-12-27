import type { TaskPriority, TaskStatus } from "@/types/database";

export interface AnalyticsTask {
  id: string;
  title: string;
  project_id: string;
  status: TaskStatus;
  priority: TaskPriority;
  assignee_id: string | null;
  due_at: string | null;
  completed_at: string | null;
  created_at: string;
}

export interface AnalyticsProject {
  id: string;
  name: string;
  color: string;
  status: string;
}

export function completionRate(tasks: AnalyticsTask[]): number {
  if (tasks.length === 0) return 0;
  const done = tasks.filter((t) => t.status === "done").length;
  return Math.round((done / tasks.length) * 100);
}

export function statusDistribution(tasks: AnalyticsTask[]) {
  const labels: Record<TaskStatus, string> = {
    todo: "To do",
    in_progress: "In progress",
    in_review: "In review",
    done: "Done",
  };
  return (Object.keys(labels) as TaskStatus[]).map((status) => ({
    status,
    label: labels[status],
    count: tasks.filter((t) => t.status === status).length,
  }));
}

export function priorityDistribution(tasks: AnalyticsTask[]) {
  const order: TaskPriority[] = ["urgent", "high", "medium", "low"];
  const open = tasks.filter((t) => t.status !== "done");
  return order.map((priority) => ({
    priority,
    label: priority[0].toUpperCase() + priority.slice(1),
    count: open.filter((t) => t.priority === priority).length,
  }));
}

/** Tasks completed per day for the last `days` days, oldest first. */
function localDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function completionTrend(tasks: AnalyticsTask[], days = 14, now = new Date()) {
  const buckets: { date: string; label: string; completed: number }[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - i);
    buckets.push({
      date: localDateKey(day),
      label: day.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
      completed: 0,
    });
  }
  const byDate = new Map(buckets.map((b) => [b.date, b]));
  for (const task of tasks) {
    if (!task.completed_at) continue;
    const key = localDateKey(new Date(task.completed_at));
    const bucket = byDate.get(key);
    if (bucket) bucket.completed += 1;
  }
  return buckets;
}

export function workload(
  tasks: AnalyticsTask[],
  names: Map<string, string>,
) {
  const open = tasks.filter((t) => t.status !== "done");
  const counts = new Map<string, number>();
  for (const task of open) {
    const key = task.assignee_id ?? "unassigned";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([id, count]) => ({
      name: id === "unassigned" ? "Unassigned" : (names.get(id) ?? "Former member"),
      open: count,
    }))
    .sort((a, b) => b.open - a.open);
}

export function overdueTasks(tasks: AnalyticsTask[], now = new Date()) {
  return tasks
    .filter((t) => t.status !== "done" && t.due_at && new Date(t.due_at) < now)
    .sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)));
}

export function upcomingTasks(tasks: AnalyticsTask[], days = 7, now = new Date()) {
  const horizon = new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  return tasks
    .filter(
      (t) =>
        t.status !== "done" &&
        t.due_at &&
        new Date(t.due_at) >= now &&
        new Date(t.due_at) <= horizon,
    )
    .sort((a, b) => String(a.due_at).localeCompare(String(b.due_at)));
}

export function projectProgress(tasks: AnalyticsTask[], projects: AnalyticsProject[]) {
  return projects.map((project) => {
    const own = tasks.filter((t) => t.project_id === project.id);
    const done = own.filter((t) => t.status === "done").length;
    return {
      ...project,
      total: own.length,
      done,
      percent: own.length === 0 ? 0 : Math.round((done / own.length) * 100),
    };
  });
}

const ACTION_LABELS: Record<string, string> = {
  "project.created": "created a project",
  "project.updated": "updated a project",
  "project.deleted": "deleted a project",
  "task.created": "created a task",
  "task.updated": "updated a task",
  "task.deleted": "deleted a task",
  "task.status_changed": "moved a task",
  "member.invited": "invited a teammate",
  "member.role_changed": "changed a member's role",
  "member.removed": "removed a member",
  "invitation.revoked": "revoked an invitation",
  "invitation.accepted": "joined the workspace",
  "workspace.created": "created the workspace",
  "workspace.updated": "updated workspace settings",
};

export function describeActivity(action: string): string {
  return ACTION_LABELS[action] ?? action.replaceAll(".", " ").replaceAll("_", " ");
}
