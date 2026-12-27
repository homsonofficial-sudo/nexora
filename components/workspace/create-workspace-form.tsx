"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { createWorkspaceSchema, type CreateWorkspaceInput } from "@/lib/validations/auth";
import type { ActionResult } from "@/actions/auth";
import { createWorkspaceAction as createWorkspace } from "@/actions/workspaces";

export function CreateWorkspaceForm() {
  const [result, setResult] = useState<ActionResult | null>(null);
  const form = useForm<CreateWorkspaceInput>({
    resolver: zodResolver(createWorkspaceSchema),
  });
  const errors = form.formState.errors;

  async function onSubmit(values: CreateWorkspaceInput) {
    setResult(null);
    const res = await createWorkspace(values);
    if (res) setResult(res);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="name">Workspace name</Label>
        <Input id="name" placeholder="e.g. Homson Studio" {...form.register("name")} />
        {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description (optional)</Label>
        <Input id="description" placeholder="What does this team work on?" {...form.register("description")} />
        {errors.description && <p className="text-sm text-red-600">{errors.description.message}</p>}
      </div>
      {result && !result.ok && (
        <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {result.error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Creating…" : "Create workspace"}
      </Button>
    </form>
  );
}
