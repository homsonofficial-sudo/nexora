import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { TaskList } from "@/components/tasks/task-list";
import { Pagination } from "@/components/shared/pagination";
import { canWrite } from "@/lib/permissions";
import { getTasks, TASKS_PAGE_SIZE } from "@/lib/services/projects";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";
import { parsePage } from "@/lib/validations/projects";

const selectClass = "h-10 w-full rounded-[10px] border border-border bg-surface px-2 text-sm sm:w-36";

export default async function TasksPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ q?: string; status?: string; priority?: string; assignee?: string; page?: string }>;
}) {
  const { workspaceSlug } = await params;
  const search = await searchParams;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/tasks`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const page = parsePage(search.page);
  const { tasks, total } = await getTasks(found.workspace.id, {
    q: search.q,
    status: search.status,
    priority: search.priority,
    assigneeId: search.assignee === "me" ? user.id : undefined,
    page,
  });

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Tasks</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {total} task{total === 1 ? "" : "s"} across {found.workspace.name}, soonest deadline first.
      </p>

      <form method="get" className="mt-6 flex flex-col gap-3 lg:flex-row" role="search">
        <div className="flex-1 space-y-2">
          <Label htmlFor="task-search">Search</Label>
          <Input id="task-search" name="q" defaultValue={search.q ?? ""} placeholder="Search tasks…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-status-filter">Status</Label>
          <select id="task-status-filter" name="status" defaultValue={search.status ?? "all"} className={selectClass}>
            <option value="all">All statuses</option>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="in_review">In review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-priority-filter">Priority</Label>
          <select id="task-priority-filter" name="priority" defaultValue={search.priority ?? "all"} className={selectClass}>
            <option value="all">All priorities</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-assignee-filter">Assignee</Label>
          <select id="task-assignee-filter" name="assignee" defaultValue={search.assignee ?? "all"} className={selectClass}>
            <option value="all">Everyone</option>
            <option value="me">Assigned to me</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" variant="secondary">Filter</Button>
          {(search.q || search.status || search.priority || search.assignee) && (
            <Button asChild variant="ghost">
              <Link href={`/w/${workspaceSlug}/tasks`}>Clear</Link>
            </Button>
          )}
        </div>
      </form>

      <section className="mt-8" aria-label="Task list">
        <TaskList workspaceSlug={workspaceSlug} tasks={tasks} canWrite={canWrite(found.role)} />
      </section>

      <Pagination
        basePath={`/w/${workspaceSlug}/tasks`}
        page={page}
        pageSize={TASKS_PAGE_SIZE}
        total={total}
        params={{ q: search.q, status: search.status, priority: search.priority, assignee: search.assignee }}
      />
    </main>
  );
}
