import type { TaskStatus } from "@/types/database";

export const BOARD_COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: "todo", label: "To do" },
  { status: "in_progress", label: "In progress" },
  { status: "in_review", label: "In review" },
  { status: "done", label: "Done" },
];

export const POSITION_STEP = 1000;

/**
 * Fractional position for a card dropped between two neighbours.
 * Only the moved card's row is updated — no renumbering of the column.
 * Concurrent moves can theoretically collide; ties break by created_at
 * in queries, and the next move re-spaces naturally.
 */
export function computePosition(
  before: number | null | undefined,
  after: number | null | undefined,
): number {
  if (before == null && after == null) return POSITION_STEP;
  if (before == null) return (after as number) - POSITION_STEP;
  if (after == null) return before + POSITION_STEP;
  return before + (after - before) / 2;
}
