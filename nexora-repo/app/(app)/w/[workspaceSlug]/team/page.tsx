import { notFound, redirect } from "next/navigation";
import { TeamManager } from "@/components/team/team-manager";
import { canAdminister } from "@/lib/permissions";
import {
  getMembers,
  getPendingInvitations,
  getWorkspaceBySlug,
  requireUser,
} from "@/lib/services/workspaces";

export default async function TeamPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/team`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const members = await getMembers(found.workspace.id);
  const invitations = canAdminister(found.role)
    ? await getPendingInvitations(found.workspace.id)
    : [];

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Team</h1>
      <p className="mt-1 pb-8 text-sm text-muted-foreground">
        People in {found.workspace.name} and what they can do.
      </p>
      <TeamManager
        workspaceSlug={workspaceSlug}
        members={members}
        invitations={invitations}
        myRole={found.role}
        myUserId={user.id}
      />
    </main>
  );
}
