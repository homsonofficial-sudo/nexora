import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/input";
import { ProjectForm } from "@/components/projects/project-form";
import { Pagination } from "@/components/shared/pagination";
import { StatusBadge, formatDate } from "@/components/shared/badges";
import { canWrite } from "@/lib/permissions";
import { getProjects, PROJECTS_PAGE_SIZE } from "@/lib/services/projects";
import { getMembers, getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";
import { parsePage } from "@/lib/validations/projects";

export default async function ProjectsPage({
  params,
  searchParams,
}: {
  params: Promise<{ workspaceSlug: string }>;
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  const { workspaceSlug } = await params;
  const search = await searchParams;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/projects`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const page = parsePage(search.page);
  const { projects, total } = await getProjects(found.workspace.id, {
    q: search.q, status: search.status, page,
  });
  const members = await getMembers(found.workspace.id);
  const writable = canWrite(found.role);

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Projects</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {total} project{total === 1 ? "" : "s"} in {found.workspace.name}.
      </p>

      <form method="get" className="mt-6 flex flex-col gap-3 sm:flex-row" role="search">
        <div className="flex-1 space-y-2">
          <Label htmlFor="project-search">Search</Label>
          <Input id="project-search" name="q" defaultValue={search.q ?? ""} placeholder="Search projects…" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="project-filter">Status</Label>
          <select
            id="project-filter"
            name="status"
            defaultValue={search.status ?? "all"}
            className="h-10 w-full rounded-[10px] border border-border bg-surface px-2 text-sm sm:w-40"
          >
            <option value="all">All statuses</option>
            <option value="planned">Planned</option>
            <option value="active">Active</option>
            <option value="on_hold">On hold</option>
            <option value="completed">Completed</option>
            <option value="archived">Archived</option>
          </select>
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit" variant="secondary">Filter</Button>
          {(search.q || search.status) && (
            <Button asChild variant="ghost">
              <Link href={`/w/${workspaceSlug}/projects`}>Clear</Link>
            </Button>
          )}
        </div>
      </form>

      {projects.length === 0 ? (
        <p className="mt-8 rounded-[12px] border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
          No projects match. {writable ? "Create the first one below." : "Ask an admin to create one."}
        </p>
      ) : (
        <section className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label="Project list">
          {projects.map((project) => (
            <Card key={project.id}>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="size-3 rounded-full"
                    style={{ backgroundColor: project.color }}
                    aria-hidden
                  />
                  <StatusBadge status={project.status} />
                </div>
                <CardTitle className="pt-2">
                  <Link href={`/w/${workspaceSlug}/projects/${project.id}`} className="hover:text-accent">
                    {project.name}
                  </Link>
                </CardTitle>
                <CardDescription className="line-clamp-2">
                  {project.description ?? "No description."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">
                  {project.taskCount} task{project.taskCount === 1 ? "" : "s"}
                  {project.due_date ? ` · Due ${formatDate(project.due_date)}` : ""}
                </p>
              </CardContent>
            </Card>
          ))}
        </section>
      )}

      <Pagination
        basePath={`/w/${workspaceSlug}/projects`}
        page={page}
        pageSize={PROJECTS_PAGE_SIZE}
        total={total}
        params={{ q: search.q, status: search.status }}
      />

      {writable && (
        <Card className="mt-10">
          <CardHeader>
            <CardTitle>New project</CardTitle>
            <CardDescription>Projects group tasks, deadlines and owners.</CardDescription>
          </CardHeader>
          <CardContent>
            <ProjectForm workspaceSlug={workspaceSlug} members={members} />
          </CardContent>
        </Card>
      )}
    </main>
  );
}
