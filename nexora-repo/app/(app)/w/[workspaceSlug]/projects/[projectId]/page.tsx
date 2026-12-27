import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProjectForm } from "@/components/projects/project-form";
import { TaskForm } from "@/components/tasks/task-form";
import { TaskList } from "@/components/tasks/task-list";
import { StatusBadge, formatDate } from "@/components/shared/badges";
import { canAdminister, canWrite } from "@/lib/permissions";
import { getProject, getTasks } from "@/lib/services/projects";
import { getMembers, getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string; projectId: string }>;
}) {
  const { workspaceSlug, projectId } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/projects/${projectId}`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const project = await getProject(found.workspace.id, projectId);
  if (!project) notFound();
  const members = await getMembers(found.workspace.id);
  const { tasks, total } = await getTasks(found.workspace.id, { projectId, page: 1 });
  const writable = canWrite(found.role);
  const canDelete = canAdminister(found.role) || project.created_by === user.id;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <Link href={`/w/${workspaceSlug}/projects`} className="text-sm font-medium text-accent">
        ← All projects
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="size-3.5 rounded-full" style={{ backgroundColor: project.color }} aria-hidden />
        <h1 className="text-2xl font-semibold tracking-tight">{project.name}</h1>
        <StatusBadge status={project.status} />
        <Link href={`/w/${workspaceSlug}/board?project=${project.id}`} className="text-sm font-medium text-accent">
          Open board →
        </Link>
      </div>
      <p className="mt-2 text-sm text-muted-foreground">
        {project.description ?? "No description."}
        {project.due_date ? ` · Due ${formatDate(project.due_date)}` : ""}
        {` · ${total} task${total === 1 ? "" : "s"}`}
      </p>

      <section className="mt-8" aria-label="Project tasks">
        <h2 className="pb-3 text-lg font-semibold">Tasks</h2>
        <TaskList workspaceSlug={workspaceSlug} tasks={tasks} canWrite={writable} showProject={false} />
        {total > tasks.length && (
          <p className="pt-3 text-sm text-muted-foreground">
            Showing {tasks.length} of {total}.{" "}
            <Link className="font-medium text-accent" href={`/w/${workspaceSlug}/tasks`}>
              View all tasks
            </Link>
          </p>
        )}
      </section>

      {writable && (
        <Card className="mt-8">
          <CardHeader>
            <CardTitle>Add a task</CardTitle>
            <CardDescription>Assign it, set a priority and a deadline.</CardDescription>
          </CardHeader>
          <CardContent>
            <TaskForm workspaceSlug={workspaceSlug} projectId={project.id} members={members} />
          </CardContent>
        </Card>
      )}

      {writable && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Project settings</CardTitle>
          </CardHeader>
          <CardContent>
            <ProjectForm
              workspaceSlug={workspaceSlug}
              members={members}
              projectId={project.id}
              canDelete={canDelete}
              initial={{
                name: project.name,
                description: project.description ?? "",
                status: project.status,
                color: project.color,
                leadId: project.lead_id ?? "",
                startDate: project.start_date ?? "",
                dueDate: project.due_date ?? "",
              }}
            />
          </CardContent>
        </Card>
      )}
    </main>
  );
}
