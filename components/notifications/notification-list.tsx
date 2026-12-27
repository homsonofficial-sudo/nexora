"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  deleteNotificationAction,
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/actions/settings";
import type { NotificationItem } from "@/lib/services/notifications";

function timeAgo(iso: string): string {
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function entityHref(n: NotificationItem): string | null {
  if (!n.workspaceSlug) return null;
  if (n.entity_type === "task" && n.entity_id) {
    return `/w/${n.workspaceSlug}/tasks/${n.entity_id}`;
  }
  return `/w/${n.workspaceSlug}/dashboard`;
}

export function NotificationList({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const unread = items.filter((n) => !n.is_read).length;

  function markRead(id: string) {
    setItems((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)),
    );
    startTransition(async () => {
      const res = await markNotificationReadAction(id);
      if (!res.ok) setError(res.error);
    });
  }

  function markAll() {
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    startTransition(async () => {
      const res = await markAllNotificationsReadAction();
      if (!res.ok) setError(res.error);
    });
  }

  function remove(id: string) {
    const previous = items;
    setItems((prev) => prev.filter((n) => n.id !== id));
    startTransition(async () => {
      const res = await deleteNotificationAction(id);
      if (!res.ok) {
        setItems(previous);
        setError(res.error);
      }
    });
  }

  if (items.length === 0) {
    return (
      <div className="rounded-[12px] border border-dashed border-border bg-surface px-6 py-14 text-center">
        <Bell className="mx-auto size-8 text-muted-foreground" aria-hidden />
        <p className="mt-3 font-medium">No notifications yet</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Task assignments and comments will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {unread > 0 ? `${unread} unread` : "All caught up"}
        </p>
        {unread > 0 && (
          <Button type="button" variant="secondary" size="sm" onClick={markAll}>
            <CheckCheck aria-hidden /> Mark all read
          </Button>
        )}
      </div>
      {error && (
        <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <ul className="divide-y divide-border rounded-[12px] border border-border bg-surface">
        {items.map((n) => {
          const href = entityHref(n);
          const content = (
            <>
              <span
                aria-hidden
                className={`mt-1.5 size-2 shrink-0 rounded-full ${n.is_read ? "bg-border" : "bg-accent"}`}
              />
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm ${n.is_read ? "" : "font-medium"}`}>
                  {n.title}
                </span>
                {n.body && (
                  <span className="mt-0.5 block truncate text-sm text-muted-foreground">
                    {n.body}
                  </span>
                )}
                <span className="mt-1 block text-xs text-muted-foreground">
                  {n.workspaceName ? `${n.workspaceName} · ` : ""}
                  {timeAgo(n.created_at)}
                </span>
              </span>
            </>
          );
          return (
            <li key={n.id} className="flex items-start gap-3 px-4 py-3.5">
              {href ? (
                <Link
                  href={href}
                  onClick={() => !n.is_read && markRead(n.id)}
                  className="flex min-w-0 flex-1 items-start gap-3 hover:opacity-80"
                >
                  {content}
                </Link>
              ) : (
                <span className="flex min-w-0 flex-1 items-start gap-3">{content}</span>
              )}
              <span className="flex shrink-0 gap-1">
                {!n.is_read && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label="Mark as read"
                    onClick={() => markRead(n.id)}
                  >
                    <Check aria-hidden />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label="Delete notification"
                  onClick={() => remove(n.id)}
                >
                  <Trash2 aria-hidden />
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
