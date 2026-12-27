import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { KanbanBoard } from "@/components/board/kanban-board";
import { canWrite } from "@/lib/permissions";
import { getBoardProjects, getBoardTasks } from "@/lib/services/projects";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

export default async function BoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ project?: string }>;
}) {
  const { workspaceSlug } = await params;
  const search = await searchParams;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/board`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const projects = await getBoardProjects(found.workspace.id);
  const selected =
    projects.find((p) => p.id === search.project) ?? projects[0] ?? null;
  const tasks = selected
    ? await getBoardTasks(found.workspace.id, selected.id)
    : [];

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Board</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Move work through To do, In progress, In review and Done.
      </p>

      {projects.length === 0 || !selected ? (
        <div className="mt-8 rounded-[12px] border border-dashed border-border px-4 py-10 text-center">
          <p className="text-sm text-muted-foreground">
            The board needs a project first.
          </p>
          <Button asChild className="mt-4">
            <Link href={`/w/${workspaceSlug}/projects`}>Create a project</Link>
          </Button>
        </div>
      ) : (
        <>
          <form method="get" className="mt-6 flex items-end gap-3">
            <div className="space-y-2">
              <Label htmlFor="board-project">Project</Label>
              <select
                id="board-project"
                name="project"
                defaultValue={selected.id}
                className="h-10 rounded-[10px] border border-border bg-surface px-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <Button type="submit" variant="secondary">Open</Button>
            <span
              className="mb-2.5 size-3 rounded-full"
              style={{ backgroundColor: selected.color }}
              aria-hidden
            />
          </form>
          <section className="mt-6" aria-label={`${selected.name} board`}>
            <KanbanBoard
              key={selected.id}
              workspaceSlug={workspaceSlug}
              initialTasks={tasks}
              canWrite={canWrite(found.role)}
            />
          </section>
        </>
      )}
    </main>
  );
}
