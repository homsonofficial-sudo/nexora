"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  deleteWorkspaceAction,
  updateProfileAction,
  updateWorkspaceAction,
} from "@/actions/settings";
import type { ActionResult } from "@/actions/auth";
import {
  profileSettingsSchema,
  TIMEZONES,
  workspaceSettingsSchema,
  type Theme,
} from "@/lib/validations/settings";
import { applyTheme } from "./theme-sync";
import type { Profile, Workspace } from "@/types/database";

function ResultNote({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return result.ok ? (
    <p role="status" className="rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
      {result.message ?? "Saved."}
    </p>
  ) : (
    <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {result.error}
    </p>
  );
}

const selectClass =
  "h-10 w-full rounded-[10px] border border-border bg-surface px-3 text-sm";

export function ProfileSettingsForm({ profile }: { profile: Profile }) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const form = useForm({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues: {
      fullName: profile.full_name,
      timezone: profile.timezone,
      theme: profile.theme,
      notifyTaskAssigned: profile.notify_task_assigned,
      notifyTaskComment: profile.notify_task_comment,
      notifyInvitation: profile.notify_invitation,
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: {
    fullName: string;
    timezone: string;
    theme: Theme;
    notifyTaskAssigned: boolean;
    notifyTaskComment: boolean;
    notifyInvitation: boolean;
  }) {
    setResult(null);
    const res = await updateProfileAction(values);
    setResult(res);
    if (res.ok) applyTheme(values.theme);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="fullName">Full name</Label>
        <Input id="fullName" autoComplete="name" {...form.register("fullName")} />
        {errors.fullName && <p className="text-sm text-red-600">{errors.fullName.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input id="email" value={profile.email} disabled readOnly />
        <p className="text-xs text-muted-foreground">
          Email is your sign-in identity and cannot be changed here.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="timezone">Timezone</Label>
          <select id="timezone" className={selectClass} {...form.register("timezone")}>
            {TIMEZONES.map((tz) => (
              <option key={tz} value={tz}>{tz.replace("_", " ")}</option>
            ))}
            {!TIMEZONES.includes(profile.timezone as never) && (
              <option value={profile.timezone}>{profile.timezone}</option>
            )}
          </select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="theme">Theme</Label>
          <select id="theme" className={selectClass} {...form.register("theme")}>
            <option value="system">System</option>
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
      </div>
      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Notifications</legend>
        {(
          [
            ["notifyTaskAssigned", "When a task is assigned to me"],
            ["notifyTaskComment", "When someone comments on my task"],
            ["notifyInvitation", "Workspace invitations and role changes"],
          ] as const
        ).map(([name, label]) => (
          <label key={name} className="flex items-center gap-2.5 text-sm">
            <input type="checkbox" className="size-4 accent-[#635beb]" {...form.register(name)} />
            {label}
          </label>
        ))}
      </fieldset>
      <ResultNote result={result} />
      <Button type="submit" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Saving…" : "Save profile"}
      </Button>
    </form>
  );
}

export function WorkspaceSettingsForm({
  workspace,
  canEdit,
}: {
  workspace: Workspace;
  canEdit: boolean;
}) {
  const [result, setResult] = useState<ActionResult | null>(null);
  const form = useForm({
    resolver: zodResolver(workspaceSettingsSchema),
    defaultValues: {
      name: workspace.name,
      description: workspace.description ?? "",
    },
  });
  const errors = form.formState.errors;

  async function onSubmit(values: { name: string; description: string }) {
    setResult(null);
    setResult(await updateWorkspaceAction(workspace.slug, values));
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="ws-name">Workspace name</Label>
        <Input id="ws-name" disabled={!canEdit} {...form.register("name")} />
        {errors.name && <p className="text-sm text-red-600">{errors.name.message}</p>}
      </div>
      <div className="space-y-2">
        <Label htmlFor="ws-description">Description</Label>
        <textarea
          id="ws-description"
          rows={3}
          disabled={!canEdit}
          className="w-full rounded-[10px] border border-border bg-surface px-3 py-2 text-sm disabled:opacity-60"
          {...form.register("description")}
        />
        {errors.description && (
          <p className="text-sm text-red-600">{errors.description.message}</p>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        URL slug <span className="font-mono">/{workspace.slug}</span> stays fixed so
        existing links keep working.
      </p>
      {!canEdit && (
        <p className="text-sm text-muted-foreground">
          Only workspace admins can change these settings.
        </p>
      )}
      <ResultNote result={result} />
      {canEdit && (
        <Button type="submit" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Saving…" : "Save workspace"}
        </Button>
      )}
    </form>
  );
}

export function DeleteWorkspaceForm({ workspace }: { workspace: Workspace }) {
  const [confirm, setConfirm] = useState("");
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, setPending] = useState(false);

  async function onDelete() {
    setPending(true);
    setResult(null);
    const res = await deleteWorkspaceAction(workspace.slug, confirm);
    // Success redirects to onboarding; only failures return here.
    setResult(res);
    setPending(false);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Permanently deletes this workspace with all its projects, tasks,
        comments and invitations. This cannot be undone. Type{" "}
        <strong className="text-foreground">{workspace.name}</strong> to confirm.
      </p>
      <Input
        value={confirm}
        onChange={(e) => setConfirm(e.target.value)}
        placeholder={workspace.name}
        aria-label="Type the workspace name to confirm deletion"
      />
      <ResultNote result={result} />
      <Button
        type="button"
        variant="danger"
        disabled={pending || confirm.trim() !== workspace.name}
        onClick={onDelete}
      >
        {pending ? "Deleting…" : "Delete workspace"}
      </Button>
    </div>
  );
}
