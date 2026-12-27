import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  CompletionTrendChart,
  StatusChart,
  WorkloadChart,
} from "@/components/dashboard/charts";
import { PriorityBadge, formatDate } from "@/components/shared/badges";
import {
  completionRate,
  completionTrend,
  describeActivity,
  overdueTasks,
  priorityDistribution,
  projectProgress,
  statusDistribution,
  upcomingTasks,
  workload,
  type AnalyticsProject,
  type AnalyticsTask,
} from "@/lib/analytics";
import type { ActivityLog } from "@/types/database";

export interface DashboardViewProps {
  workspaceSlug: string;
  workspaceName: string;
  description: string | null;
  stats: { members: number; projects: number; tasks: number; openTasks: number };
  tasks: AnalyticsTask[];
  projects: AnalyticsProject[];
  activity: (ActivityLog & { actorName: string | null })[];
  memberNames: Map<string, string>;
}

function TaskMiniList({
  workspaceSlug,
  tasks,
  emptyText,
}: {
  workspaceSlug: string;
  tasks: AnalyticsTask[];
  emptyText: string;
}) {
  if (tasks.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <ul className="divide-y divide-border">
      {tasks.slice(0, 5).map((task) => (
        <li key={task.id} className="flex items-center justify-between gap-3 py-2.5">
          <Link
            href={`/w/${workspaceSlug}/tasks/${task.id}`}
            className="min-w-0 truncate text-sm font-medium hover:text-accent"
          >
            {task.title}
          </Link>
          <span className="flex shrink-0 items-center gap-3">
            <PriorityBadge priority={task.priority} />
            <span className="text-xs text-muted-foreground">{formatDate(task.due_at)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

export function DashboardView({
  workspaceSlug,
  workspaceName,
  description,
  stats,
  tasks,
  projects,
  activity,
  memberNames,
}: DashboardViewProps) {
  const overdue = overdueTasks(tasks);
  const upcoming = upcomingTasks(tasks);
  const progress = projectProgress(tasks, projects);
  const priorities = priorityDistribution(tasks);
  const cards = [
    { label: "Team members", value: String(stats.members) },
    { label: "Projects", value: String(stats.projects) },
    { label: "Open tasks", value: String(stats.openTasks) },
    { label: "Completion", value: `${completionRate(tasks)}%` },
    { label: "Overdue", value: String(overdue.length) },
  ];

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">{workspaceName}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {description ?? "Your workspace overview, computed from live data."}
      </p>

      <section className="mt-8 grid gap-4 grid-cols-2 lg:grid-cols-5" aria-label="Workspace statistics">
        {cards.map((card) => (
          <Card key={card.label}>
            <CardHeader>
              <CardDescription>{card.label}</CardDescription>
              <CardTitle className="text-3xl">{card.value}</CardTitle>
            </CardHeader>
            <CardContent />
          </Card>
        ))}
      </section>

      {stats.projects === 0 ? (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>No projects yet</CardTitle>
            <CardDescription>
              Create your first project, add tasks, and invite your team to
              collaborate. Analytics appear here as real work flows in.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href={`/w/${workspaceSlug}/projects`}>Create a project</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <section className="mt-6 grid gap-4 lg:grid-cols-2" aria-label="Analytics charts">
            <Card>
              <CardHeader>
                <CardTitle>Completion trend</CardTitle>
                <CardDescription>Tasks completed per day, last 14 days</CardDescription>
              </CardHeader>
              <CardContent>
                <CompletionTrendChart data={completionTrend(tasks)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Tasks by status</CardTitle>
                <CardDescription>Where work sits right now</CardDescription>
              </CardHeader>
              <CardContent>
                <StatusChart data={statusDistribution(tasks)} />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Team workload</CardTitle>
                <CardDescription>Open tasks per person</CardDescription>
              </CardHeader>
              <CardContent>
                {workload(tasks, memberNames).length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No open tasks. Inbox zero for the whole team.
                  </p>
                ) : (
                  <WorkloadChart data={workload(tasks, memberNames)} />
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Project progress</CardTitle>
                <CardDescription>
                  Open by priority:{" "}
                  {priorities.map((p) => `${p.label} ${p.count}`).join(" · ")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-4">
                  {progress.map((project) => (
                    <li key={project.id}>
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <Link
                          href={`/w/${workspaceSlug}/projects/${project.id}`}
                          className="flex min-w-0 items-center gap-2 font-medium hover:text-accent"
                        >
                          <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: project.color }} aria-hidden />
                          <span className="truncate">{project.name}</span>
                        </Link>
                        <span className="shrink-0 text-xs text-muted-foreground">
                          {project.done}/{project.total} · {project.percent}%
                        </span>
                      </div>
                      <div
                        className="mt-1.5 h-2 overflow-hidden rounded-full bg-background"
                        role="progressbar"
                        aria-valuenow={project.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${project.name} ${project.percent}% complete`}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${project.percent}%`, backgroundColor: project.color }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          </section>

          <section className="mt-6 grid gap-4 lg:grid-cols-3" aria-label="Deadlines and activity">
            <Card>
              <CardHeader>
                <CardTitle>Overdue</CardTitle>
                <CardDescription>Past deadline and still open</CardDescription>
              </CardHeader>
              <CardContent>
                <TaskMiniList workspaceSlug={workspaceSlug} tasks={overdue} emptyText="Nothing overdue. Nice." />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Due this week</CardTitle>
                <CardDescription>Next 7 days</CardDescription>
              </CardHeader>
              <CardContent>
                <TaskMiniList workspaceSlug={workspaceSlug} tasks={upcoming} emptyText="No deadlines in the next 7 days." />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Recent activity</CardTitle>
                <CardDescription>Latest changes in this workspace</CardDescription>
              </CardHeader>
              <CardContent>
                {activity.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No activity yet. Create a project or task to get started.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {activity.slice(0, 8).map((entry) => (
                      <li key={entry.id} className="text-sm">
                        <span className="font-medium">{entry.actorName ?? "Someone"}</span>{" "}
                        {describeActivity(entry.action)}
                        <span className="block text-xs text-muted-foreground">
                          {new Date(entry.created_at).toLocaleString("en-IN", {
                            day: "numeric",
                            month: "short",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </section>
        </>
      )}
    </main>
  );
}
