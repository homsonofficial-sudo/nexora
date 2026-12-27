import { redirect } from "next/navigation";
import { NotificationList } from "@/components/notifications/notification-list";
import { getNotifications } from "@/lib/services/notifications";
import { requireUser } from "@/lib/services/workspaces";

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/notifications`);
  const notifications = await getNotifications(user.id);

  return (
    <main className="mx-auto w-full max-w-2xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Notifications</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Assignments, comments and invitations across your workspaces.
      </p>
      <div className="mt-6">
        <NotificationList initial={notifications} />
      </div>
    </main>
  );
}
