"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { projectSchema, type ProjectInput } from "@/lib/validations/projects";
import { createProjectAction, deleteProjectAction, updateProjectAction } from "@/actions/projects";
import type { MemberWithProfile } from "@/lib/services/workspaces";

const selectClass = "h-10 w-full rounded-[10px] border border-border bg-surface px-2 text-sm";

export function ProjectForm({
  workspaceSlug,
  members,
  projectId,
  initial,
  canDelete,
}: {
  workspaceSlug: string;
  members: MemberWithProfile[];
  projectId?: string;
  initial?: ProjectInput;
  canDelete?: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const form = useForm<ProjectInput>({
    resolver: zodResolver(projectSchema),
    defaultValues: initial ?? {
      name: "", description: "", status: "active", color: "#635BEB",
      leadId: "", startDate: "", dueDate: "",
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: ProjectInput) {
    setError(null);
    setMessage(null);
    const res = projectId
      ? await updateProjectAction(workspaceSlug, projectId, values)
      : await createProjectAction(workspaceSlug, values);
    if (res && !res.ok) setError(res.error);
    if (res?.ok) {
      setMessage(res.message ?? "Saved.");
      router.refresh();
    }
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="project-name">Project name</Label>
        <Input id="project-name" placeholder="e.g. Website relaunch" {...form.register("name")} />
        {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="project-description">Description</Label>
        <Input id="project-description" placeholder="What is this project about?" {...form.register("description")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-2">
          <Label htmlFor="project-status">Status</Label>
          <select id="project-status" className={selectClass} {...form.register("status")}>
            <option value="planned">Planned</option>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="project-lead">Lead</Label>
          <select id="project-lead" className={selectClass} {...form.register("leadId")}>
            <option value="">No lead</option>
            {members.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.profile?.full_name || m.profile?.email || "Member"}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="project-color">Colour</Label>
          <Input id="project-color" type="color" className="h-10 p-1" {...form.register("color")} />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="project-start">Start date</Label>
          <Input id="project-start" type="date" {...form.register("startDate")} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="project-due">Due date</Label>
          <Input id="project-due" type="date" {...form.register("dueDate")} />
          {errors.dueDate && <p className="text-sm text-red-600">{errors.dueDate.message}</p>}
        </div>
      </div>
      {error && <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving…" : projectId ? "Save project" : "Create project"}
        </Button>
        {projectId && canDelete && (
          <Button
            type="button"
            variant="ghost"
            className="text-red-600"
            onClick={async () => {
              if (!window.confirm("Delete this project and all its tasks? This cannot be undone.")) return;
              const res = await deleteProjectAction(workspaceSlug, projectId);
              if (res && !res.ok) setError(res.error);
            }}
          >
            Delete project
          </Button>
        )}
      </div>
    </form>
  );
}
