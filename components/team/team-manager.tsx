"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { inviteSchema, type InviteInput } from "@/lib/validations/auth";
import type { MemberWithProfile } from "@/lib/services/workspaces";
import type { WorkspaceRole } from "@/types/database";
import {
  changeRoleAction,
  inviteMemberAction,
  removeMemberAction,
  revokeInvitationAction,
} from "@/actions/workspaces";

interface PendingInvite {
  id: string;
  email: string;
  role: string;
  expires_at: string;
}

export function TeamManager({
  workspaceSlug,
  members,
  invitations,
  myRole,
  myUserId,
}: {
  workspaceSlug: string;
  members: MemberWithProfile[];
  invitations: PendingInvite[];
  myRole: WorkspaceRole;
  myUserId: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const canAdmin = myRole === "owner" || myRole === "admin";

  const form = useForm<InviteInput>({
    resolver: zodResolver(inviteSchema),
    defaultValues: { email: "", role: "member" },
  });

  function run(fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (res.ok) {
        setMessage(res.message ?? "Done.");
        router.refresh();
      } else {
        setError(res.error ?? "Something went wrong.");
      }
    });
  }

  async function onInvite(values: InviteInput) {
    setMessage(null);
    setError(null);
    setInviteUrl(null);
    const res = await inviteMemberAction(workspaceSlug, values);
    if (res.ok) {
      setInviteUrl(res.inviteUrl);
      setMessage(
        res.emailSent
          ? `Invitation email sent to ${res.email}. The link below is a backup — it expires in 7 days and only works for that email.`
          : `Invitation created for ${res.email}, but the email could not be sent. Share this link with them — it expires in 7 days and only works for that email.`,
      );
      form.reset();
      router.refresh();
    } else {
      setError(res.error);
    }
  }

  return (
    <div className="space-y-6">
      {message && (
        <p role="status" className="rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      {inviteUrl && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input readOnly value={inviteUrl} aria-label="Invitation link" onFocus={(e) => e.target.select()} />
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigator.clipboard?.writeText(inviteUrl)}
          >
            Copy link
          </Button>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Members ({members.length})</CardTitle>
          <CardDescription>Roles control what each person can do in this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border">
            {members.map((member) => (
              <li key={member.user_id} className="flex flex-wrap items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {member.profile?.full_name || member.profile?.email || "Member"}
                    {member.user_id === myUserId ? " (you)" : ""}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{member.profile?.email}</p>
                </div>
                {canAdmin && member.user_id !== myUserId ? (
                  <>
                    <select
                      aria-label={`Role for ${member.profile?.email ?? "member"}`}
                      className="h-9 rounded-[10px] border border-border bg-surface px-2 text-sm"
                      value={member.role}
                      disabled={pending}
                      onChange={(e) =>
                        run(() => changeRoleAction(workspaceSlug, member.user_id, e.target.value as WorkspaceRole))
                      }
                    >
                      {myRole === "owner" && <option value="owner">Owner</option>}
                      <option value="admin">Admin</option>
                      <option value="member">Member</option>
                      <option value="viewer">Viewer</option>
                    </select>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() => run(() => removeMemberAction(workspaceSlug, member.user_id))}
                    >
                      Remove
                    </Button>
                  </>
                ) : (
                  <span className="rounded-full border border-border px-2 py-0.5 text-xs capitalize text-muted-foreground">
                    {member.role}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {canAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>Invite a member</CardTitle>
            <CardDescription>
              Creates a single-use invitation link tied to their email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={form.handleSubmit(onInvite)} className="flex flex-col gap-3 sm:flex-row" noValidate>
              <div className="flex-1 space-y-2">
                <Label htmlFor="invite-email">Email</Label>
                <Input id="invite-email" type="email" placeholder="teammate@example.com" {...form.register("email")} />
                {form.formState.errors.email && (
                  <p className="text-sm text-red-600">{form.formState.errors.email.message}</p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="invite-role">Role</Label>
                <select
                  id="invite-role"
                  className="h-10 w-full rounded-[10px] border border-border bg-surface px-2 text-sm sm:w-32"
                  {...form.register("role")}
                >
                  <option value="admin">Admin</option>
                  <option value="member">Member</option>
                  <option value="viewer">Viewer</option>
                </select>
              </div>
              <div className="flex items-end">
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting ? "Creating…" : "Create invite"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {canAdmin && invitations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Pending invitations ({invitations.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {invitations.map((invite) => (
                <li key={invite.id} className="flex flex-wrap items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{invite.email}</p>
                    <p className="text-xs capitalize text-muted-foreground">
                      {invite.role} · expires {new Date(invite.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => run(() => revokeInvitationAction(workspaceSlug, invite.id))}
                  >
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
