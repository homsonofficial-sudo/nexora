import { z } from "zod";

const optionalDate = z
  .string()
  .trim()
  .optional()
  .or(z.literal(""))
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Enter a valid date");

export const projectSchema = z
  .object({
    name: z.string().trim().min(2, "Project name needs at least 2 characters").max(120),
    description: z.string().trim().max(2000).optional().or(z.literal("")),
    status: z.enum(["planned", "active", "on_hold", "completed", "archived"]),
    color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Pick a colour"),
    leadId: z.string().uuid().optional().or(z.literal("")),
    startDate: optionalDate,
    dueDate: optionalDate,
  })
  .refine(
    (v) => !v.startDate || !v.dueDate || v.dueDate >= v.startDate,
    { message: "Due date must be after the start date", path: ["dueDate"] },
  );
export type ProjectInput = z.infer<typeof projectSchema>;

export const taskSchema = z.object({
  title: z.string().trim().min(1, "Task title is required").max(200),
  description: z.string().trim().max(5000).optional().or(z.literal("")),
  status: z.enum(["todo", "in_progress", "in_review", "done"]),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  assigneeId: z.string().uuid().optional().or(z.literal("")),
  dueAt: optionalDate,
});
export type TaskInput = z.infer<typeof taskSchema>;

export const commentSchema = z.object({
  body: z.string().trim().min(1, "Write something first").max(5000),
});

/** Escape LIKE wildcards in user search text. */
export function escapeLike(value: string): string {
  return value.replace(/[%_\\]/g, (m) => `\\${m}`);
}

export function parsePage(value: string | undefined): number {
  const page = Number.parseInt(value ?? "1", 10);
  return Number.isFinite(page) && page > 0 ? Math.min(page, 10000) : 1;
}
