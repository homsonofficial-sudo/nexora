import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TaskForm } from "@/components/tasks/task-form";
import { CommentThread } from "@/components/tasks/comment-thread";
import { PriorityBadge, StatusBadge, formatDate, isOverdue } from "@/components/shared/badges";
import { canAdminister, canWrite } from "@/lib/permissions";
import { getComments, getTask } from "@/lib/services/projects";
import { getMembers, getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

function toLocalInput(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default async function TaskDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; taskId: string }>;
}) {
  const { workspaceSlug, taskId } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/tasks/${taskId}`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const task = await getTask(found.workspace.id, taskId);
  if (!task) notFound();
  const members = await getMembers(found.workspace.id);
  const comments = await getComments(task.id);
  const writable = canWrite(found.role);
  const canDelete = canAdminister(found.role) || task.created_by === user.id;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href={`/w/${workspaceSlug}/projects/${task.project_id}`} className="text-sm font-medium text-accent">
        ← {task.projectName ?? "Project"}
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">{task.title}</h1>
        <StatusBadge status={task.status} />
        <PriorityBadge priority={task.priority} />
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {task.description ?? "No description."}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Assignee: {task.assigneeName || task.assigneeEmail || "Unassigned"}
        {task.due_at ? ` · Due ${formatDate(task.due_at)}` : ""}
        {isOverdue(task.due_at, task.status) && (
          <span className="font-semibold text-red-600"> · Overdue</span>
        )}
        {task.completed_at ? ` · Completed ${formatDate(task.completed_at)}` : ""}
      </p>

      {writable && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Edit task</CardTitle>
          </CardHeader>
          <CardContent>
            <TaskForm
              workspaceSlug={workspaceSlug}
              members={members}
              taskId={task.id}
              canDelete={canDelete}
              initial={{
                title: task.title,
                description: task.description ?? "",
                status: task.status,
                priority: task.priority,
                assigneeId: task.assignee_id ?? "",
                dueAt: toLocalInput(task.due_at),
              }}
            />
          </CardContent>
        </Card>
      )}

      <section className="mt-10" aria-label="Comments">
        <h2 className="pb-4 text-lg font-semibold">Comments ({comments.length})</h2>
        <CommentThread
          workspaceSlug={workspaceSlug}
          taskId={task.id}
          comments={comments}
          myUserId={user.id}
          canWrite={writable}
          canModerate={canAdminister(found.role)}
        />
      </section>
    </main>
  );
}
