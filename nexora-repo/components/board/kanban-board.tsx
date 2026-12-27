"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical } from "lucide-react";
import { PriorityBadge, formatDate, isOverdue } from "@/components/shared/badges";
import { BOARD_COLUMNS, computePosition } from "@/lib/kanban";
import { moveTaskAction } from "@/actions/projects";
import type { TaskWithRefs } from "@/lib/services/projects";
import type { TaskStatus } from "@/types/database";
import { cn } from "@/lib/utils";

type Columns = Record<TaskStatus, TaskWithRefs[]>;

function group(tasks: TaskWithRefs[]): Columns {
  const columns: Columns = { todo: [], in_progress: [], in_review: [], done: [] };
  for (const task of tasks) columns[task.status].push(task);
  for (const status of Object.keys(columns) as TaskStatus[]) {
    columns[status].sort((a, b) => a.position - b.position);
  }
  return columns;
}

function CardBody({ task, workspaceSlug }: { task: TaskWithRefs; workspaceSlug: string }) {
  return (
    <>
      <div className="flex items-start justify-between gap-2">
        <Link
          href={`/w/${workspaceSlug}/tasks/${task.id}`}
          className={cn("text-sm font-medium leading-snug hover:text-accent", task.status === "done" && "text-muted-foreground line-through")}
          onClick={(e) => e.stopPropagation()}
        >
          {task.title}
        </Link>
        <PriorityBadge priority={task.priority} />
      </div>
      <p className="pt-2 text-xs text-muted-foreground">
        {task.assigneeName || task.assigneeEmail || "Unassigned"}
        {task.due_at ? ` · Due ${formatDate(task.due_at)}` : ""}
        {isOverdue(task.due_at, task.status) && (
          <span className="font-semibold text-red-600"> · Overdue</span>
        )}
      </p>
    </>
  );
}

function SortableCard({
  task,
  workspaceSlug,
  canWrite,
}: {
  task: TaskWithRefs;
  workspaceSlug: string;
  canWrite: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
    disabled: !canWrite,
  });
  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "rounded-[12px] border border-border bg-surface p-3 shadow-sm",
        isDragging && "opacity-40",
      )}
    >
      <div className="flex items-start gap-1">
        {canWrite && (
          <button
            type="button"
            aria-label={`Drag ${task.title}. Press space to pick up, arrow keys to move, space to drop.`}
            className="mt-0.5 cursor-grab touch-none rounded p-0.5 text-muted-foreground hover:text-foreground focus:outline-none focus:ring-2 focus:ring-accent"
            {...attributes}
            {...listeners}
          >
            <GripVertical className="size-4" aria-hidden />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <CardBody task={task} workspaceSlug={workspaceSlug} />
        </div>
      </div>
    </li>
  );
}

function Column({
  status,
  label,
  tasks,
  workspaceSlug,
  canWrite,
}: {
  status: TaskStatus;
  label: string;
  tasks: TaskWithRefs[];
  workspaceSlug: string;
  canWrite: boolean;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `column:${status}` });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${label} column, ${tasks.length} tasks`}
      className={cn(
        "flex min-w-60 flex-1 flex-col rounded-[14px] border border-border bg-background p-3 transition-colors",
        isOver && "border-accent bg-indigo-50/50",
      )}
    >
      <header className="flex items-center justify-between px-1 pb-3">
        <h2 className="text-sm font-semibold">{label}</h2>
        <span className="rounded-full bg-surface px-2 py-0.5 text-xs text-muted-foreground">
          {tasks.length}
        </span>
      </header>
      <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
        <ul className="flex min-h-16 flex-col gap-2">
          {tasks.map((task) => (
            <SortableCard key={task.id} task={task} workspaceSlug={workspaceSlug} canWrite={canWrite} />
          ))}
          {tasks.length === 0 && (
            <li className="rounded-[12px] border border-dashed border-border px-3 py-6 text-center text-xs text-muted-foreground">
              Drop tasks here
            </li>
          )}
        </ul>
      </SortableContext>
    </section>
  );
}

export function KanbanBoard({
  workspaceSlug,
  initialTasks,
  canWrite,
}: {
  workspaceSlug: string;
  initialTasks: TaskWithRefs[];
  canWrite: boolean;
}) {
  const [columns, setColumns] = useState<Columns>(() => group(initialTasks));
  const [activeId, setActiveId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const activeTask = useMemo(
    () => Object.values(columns).flat().find((t) => t.id === activeId) ?? null,
    [columns, activeId],
  );

  function findColumn(taskId: string): TaskStatus | null {
    for (const { status } of BOARD_COLUMNS) {
      if (columns[status].some((t) => t.id === taskId)) return status;
    }
    return null;
  }

  async function onDragEnd(event: DragEndEvent) {
    setActiveId(null);
    const { active, over } = event;
    if (!over || !canWrite) return;
    const taskId = String(active.id);
    const from = findColumn(taskId);
    if (!from) return;
    const overId = String(over.id);
    const to: TaskStatus | null = overId.startsWith("column:")
      ? (overId.slice(7) as TaskStatus)
      : findColumn(overId);
    if (!to) return;

    const sourceList = columns[from];
    const oldIndex = sourceList.findIndex((t) => t.id === taskId);
    const task = sourceList[oldIndex];
    let targetList = columns[to].filter((t) => t.id !== taskId);
    let newIndex: number;
    if (overId.startsWith("column:")) {
      newIndex = targetList.length;
    } else if (from === to) {
      newIndex = columns[to].findIndex((t) => t.id === overId);
      targetList = arrayMove(columns[to], oldIndex, newIndex).filter((t) => t.id !== taskId);
      newIndex = Math.min(newIndex, targetList.length);
    } else {
      newIndex = targetList.findIndex((t) => t.id === overId);
      if (newIndex < 0) newIndex = targetList.length;
    }
    if (from === to && newIndex === oldIndex) return;

    const before = targetList[newIndex - 1]?.position;
    const after = targetList[newIndex]?.position;
    const position = computePosition(before, after);
    const moved: TaskWithRefs = { ...task, status: to, position };
    const previous = columns;
    const next: Columns = { ...columns };
    next[from] = columns[from].filter((t) => t.id !== taskId);
    const inserted = [...targetList];
    inserted.splice(newIndex, 0, moved);
    next[to] = inserted;
    setColumns(next);
    setError(null);
    setAnnouncement(
      `${task.title} moved to ${BOARD_COLUMNS.find((c) => c.status === to)?.label}.`,
    );
    const res = await moveTaskAction(workspaceSlug, taskId, to, position);
    if (res && !res.ok) {
      setColumns(previous);
      setError(res.error);
      setAnnouncement(`${task.title} could not be moved.`);
    }
  }

  return (
    <div>
      {!canWrite && (
        <p className="pb-4 text-sm text-muted-foreground">
          You have view-only access, so cards cannot be moved.
        </p>
      )}
      {error && (
        <p role="alert" className="mb-4 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <p aria-live="polite" className="sr-only">{announcement}</p>
      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))}
        onDragEnd={onDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="flex gap-4 overflow-x-auto pb-4">
          {BOARD_COLUMNS.map(({ status, label }) => (
            <Column
              key={status}
              status={status}
              label={label}
              tasks={columns[status]}
              workspaceSlug={workspaceSlug}
              canWrite={canWrite}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <div className="w-64 rounded-[12px] border border-border bg-surface p-3 shadow-lg">
              <CardBody task={activeTask} workspaceSlug={workspaceSlug} />
            </div>
          ) : null}
        </DragOverlay>
      </DndContext>
      <p className="text-xs text-muted-foreground">
        Drag cards between columns, or focus a card handle and use Space + arrow keys.
        Order is saved to the database and survives reload.
      </p>
    </div>
  );
}
