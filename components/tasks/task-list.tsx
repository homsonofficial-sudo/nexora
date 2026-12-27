"use client";

import Link from "next/link";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { PriorityBadge, StatusBadge, formatDate, isOverdue } from "@/components/shared/badges";
import { setTaskStatusAction } from "@/actions/projects";
import type { TaskWithRefs } from "@/lib/services/projects";
import type { TaskStatus } from "@/types/database";
import { cn } from "@/lib/utils";

export function TaskList({
  workspaceSlug,
  tasks,
  canWrite,
  showProject = true,
}: {
  workspaceSlug: string;
  tasks: TaskWithRefs[];
  canWrite: boolean;
  showProject?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (tasks.length === 0) {
    return (
      <p className="rounded-[12px] border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        No tasks match. Create the first one above.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-[12px] border border-border bg-surface">
      {tasks.map((task) => (
        <li key={task.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <Link
              href={`/w/${workspaceSlug}/tasks/${task.id}`}
              className={cn("text-sm font-medium hover:text-accent", task.status === "done" && "text-muted-foreground line-through")}
            >
              {task.title}
            </Link>
            <p className="truncate text-xs text-muted-foreground">
              {showProject && task.projectName ? `${task.projectName} · ` : ""}
              {task.assigneeName || task.assigneeEmail || "Unassigned"}
              {task.due_at ? ` · Due ${formatDate(task.due_at)}` : ""}
              {isOverdue(task.due_at, task.status) && (
                <span className="font-semibold text-red-600"> · Overdue</span>
              )}
            </p>
          </div>
          <PriorityBadge priority={task.priority} />
          {canWrite ? (
            <select
              aria-label={`Status for ${task.title}`}
              className="h-9 rounded-[10px] border border-border bg-surface px-2 text-sm"
              value={task.status}
              disabled={pending}
              onChange={(e) =>
                startTransition(async () => {
                  await setTaskStatusAction(workspaceSlug, task.id, e.target.value as TaskStatus);
                  router.refresh();
                })
              }
            >
              <option value="todo">To do</option>
              <option value="in_progress">In progress</option>
              <option value="in_review">In review</option>
              <option value="done">Done</option>
            </select>
          ) : (
            <StatusBadge status={task.status} />
          )}
        </li>
      ))}
    </ul>
  );
}
