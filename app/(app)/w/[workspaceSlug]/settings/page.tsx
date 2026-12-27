import { notFound, redirect } from "next/navigation";
import {
  DeleteWorkspaceForm,
  ProfileSettingsForm,
  WorkspaceSettingsForm,
} from "@/components/settings/settings-forms";
import { canAdminister, isOwner } from "@/lib/permissions";
import { getMyProfile } from "@/lib/services/notifications";
import { getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/settings`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const profile = await getMyProfile(user.id);
  if (!profile) notFound();
  const { workspace, role } = found;

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Your profile, appearance and notification preferences, plus this
        workspace&apos;s details.
      </p>

      <section className="mt-8 rounded-[12px] border border-border bg-surface p-6">
        <h2 className="text-base font-semibold">Profile</h2>
        <div className="mt-4">
          <ProfileSettingsForm profile={profile} />
        </div>
      </section>

      <section className="mt-6 rounded-[12px] border border-border bg-surface p-6">
        <h2 className="text-base font-semibold">Workspace</h2>
        <div className="mt-4">
          <WorkspaceSettingsForm workspace={workspace} canEdit={canAdminister(role)} />
        </div>
      </section>

      {isOwner(role) && (
        <section className="mt-6 rounded-[12px] border border-red-200 bg-surface p-6">
          <h2 className="text-base font-semibold text-red-700">Danger zone</h2>
          <div className="mt-4">
            <DeleteWorkspaceForm workspace={workspace} />
          </div>
        </section>
      )}
    </main>
  );
}
