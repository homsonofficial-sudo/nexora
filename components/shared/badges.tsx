import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<string, string> = {
  planned: "bg-slate-100 text-slate-700",
  active: "bg-emerald-50 text-emerald-700",
  on_hold: "bg-amber-50 text-amber-700",
  completed: "bg-emerald-100 text-emerald-800",
  archived: "bg-slate-100 text-slate-500",
  todo: "bg-slate-100 text-slate-700",
  in_progress: "bg-indigo-50 text-indigo-700",
  in_review: "bg-amber-50 text-amber-700",
  done: "bg-emerald-50 text-emerald-700",
};

const PRIORITY_STYLES: Record<string, string> = {
  low: "text-slate-500",
  medium: "text-indigo-600",
  high: "text-amber-600",
  urgent: "text-red-600",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium capitalize", STATUS_STYLES[status] ?? "bg-slate-100 text-slate-700")}>
      {status.replaceAll("_", " ")}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span className={cn("text-xs font-semibold uppercase tracking-wide", PRIORITY_STYLES[priority] ?? "text-slate-500")}>
      {priority}
    </span>
  );
}

export function formatDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

export function isOverdue(dueAt: string | null, status: string): boolean {
  return Boolean(dueAt && status !== "done" && new Date(dueAt).getTime() < Date.now());
}
