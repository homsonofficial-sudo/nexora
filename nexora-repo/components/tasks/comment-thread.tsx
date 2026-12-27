"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { commentSchema } from "@/lib/validations/projects";
import { addCommentAction, deleteCommentAction } from "@/actions/projects";
import type { CommentWithAuthor } from "@/lib/services/projects";

export function CommentThread({
  workspaceSlug,
  taskId,
  comments,
  myUserId,
  canWrite,
  canModerate,
}: {
  workspaceSlug: string;
  taskId: string;
  comments: CommentWithAuthor[];
  myUserId: string;
  canWrite: boolean;
  canModerate: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const form = useForm<{ body: string }>({ resolver: zodResolver(commentSchema) });

  async function onSubmit(values: { body: string }) {
    setError(null);
    const res = await addCommentAction(workspaceSlug, taskId, values);
    if (res && !res.ok) setError(res.error);
    if (res?.ok) {
      form.reset();
      router.refresh();
    }
  }

  return (
    <div className="space-y-4">
      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No comments yet. Start the discussion.</p>
      ) : (
        <ul className="space-y-3">
          {comments.map((comment) => (
            <li key={comment.id} className="rounded-[12px] border border-border bg-surface px-4 py-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium">
                  {comment.authorName || comment.authorEmail || "Former member"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {new Date(comment.created_at).toLocaleString("en-IN", {
                    day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
                  })}
                </p>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm">{comment.body}</p>
              {(comment.author_id === myUserId || canModerate) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="mt-1 px-0 text-red-600"
                  disabled={pending}
                  onClick={() =>
                    startTransition(async () => {
                      await deleteCommentAction(workspaceSlug, taskId, comment.id);
                      router.refresh();
                    })
                  }
                >
                  Delete
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {canWrite && (
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-2" noValidate>
          <Label htmlFor="comment-body">Add a comment</Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input id="comment-body" placeholder="Write an update…" {...form.register("body")} />
            <Button type="submit" disabled={form.formState.isSubmitting}>
              {form.formState.isSubmitting ? "Posting…" : "Comment"}
            </Button>
          </div>
          {form.formState.errors.body && (
            <p className="text-sm text-red-600">{form.formState.errors.body.message}</p>
          )}
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        </form>
      )}
    </div>
  );
}
