"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { taskSchema, type TaskInput } from "@/lib/validations/projects";
import { createTaskAction, deleteTaskAction, updateTaskAction } from "@/actions/projects";
import type { MemberWithProfile } from "@/lib/services/workspaces";

const selectClass = "h-10 w-full rounded-[10px] border border-border bg-surface px-2 text-sm";

export function TaskForm({
  workspaceSlug,
  projectId,
  members,
  taskId,
  initial,
  canDelete,
}: {
  workspaceSlug: string;
  projectId?: string;
  members: MemberWithProfile[];
  taskId?: string;
  initial?: TaskInput;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<TaskInput>({
    resolver: zodResolver(taskSchema),
    defaultValues: initial ?? {
      title: "", description: "", status: "todo", priority: "medium",
      assigneeId: "", dueAt: "",
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: TaskInput) {
    setError(null);
    setMessage(null);
    const res = taskId
      ? await updateTaskAction(workspaceSlug, taskId, values)
      : await createTaskAction(workspaceSlug, projectId ?? "", values);
    if (res && !res.ok) setError(res.error);
    if (res?.ok) {
      setMessage(res.message ?? "Saved.");
      if (!taskId) form.reset();
      router.refresh();
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="task-title">Task title</Label>
        <Input id="task-title" placeholder="e.g. Design the landing page" {...form.register("title")} />
        {errors.title && <p className="text-sm text-red-600">{errors.title.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="task-description">Description</Label>
        <Input id="task-description" placeholder="Details, links, acceptance criteria…" {...form.register("description")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <Label htmlFor="task-status">Status</Label>
          <select id="task-status" className={selectClass} {...form.register("status")}>
            <option value="todo">To do</option>
            <option value="in_progress">In progress</option>
            <option value="in_review">In review</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-priority">Priority</Label>
          <select id="task-priority" className={selectClass} {...form.register("priority")}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="urgent">Urgent</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-assignee">Assignee</Label>
          <select id="task-assignee" className={selectClass} {...form.register("assigneeId")}>
            <option value="">Unassigned</option>
            {members.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.profile?.full_name || m.profile?.email || "Member"}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="task-due">Deadline</Label>
          <Input id="task-due" type="datetime-local" {...form.register("dueAt")} />
        </div>
      </div>
      {error && <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving…" : taskId ? "Save task" : "Add task"}
        </Button>
        {taskId && canDelete && (
          <Button
            type="button"
            variant="ghost"
            className="text-red-600"
            onClick={async () => {
              if (!window.confirm("Delete this task and its comments? This cannot be undone.")) return;
              const res = await deleteTaskAction(workspaceSlug, taskId);
              if (res && !res.ok) setError(res.error);
            }}
          >
            Delete task
          </Button>
        )}
      </div>
    </form>
  );
}
