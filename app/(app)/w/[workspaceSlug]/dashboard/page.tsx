import { notFound, redirect } from "next/navigation";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardData } from "@/lib/services/dashboard";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/dashboard`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const data = await getDashboardData(found.workspace.id);
  return (
    <DashboardView
      workspaceSlug={workspaceSlug}
      workspaceName={found.workspace.name}
      description={found.workspace.description}
      stats={data.stats}
      tasks={data.tasks}
      projects={data.projects}
      activity={data.activity}
      memberNames={data.memberNames}
    />
  );
}
