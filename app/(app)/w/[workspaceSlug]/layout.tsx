import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Bell, CheckSquare, FolderKanban, LayoutDashboard, Settings, SquareKanban, Users } from "lucide-react";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { ThemeSync } from "@/components/settings/theme-sync";
import { getMyProfile, getUnreadNotificationCount } from "@/lib/services/notifications";
import { getMyWorkspaces, getWorkspaceBySlug, requireUser } from "@/lib/services/workspaces";

export default async function WorkspaceLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ workspaceSlug: string }>;
}) {
  const { workspaceSlug } = await params;
  const user = await requireUser();
  if (!user) redirect(`/login?next=/w/${workspaceSlug}/dashboard`);
  const found = await getWorkspaceBySlug(workspaceSlug);
  if (!found) notFound();
  const [workspaces, profile, unreadCount] = await Promise.all([
    getMyWorkspaces(),
    getMyProfile(user.id),
    getUnreadNotificationCount(user.id),
  ]);
  const { workspace, role } = found;

  return (
    <div className="flex min-h-full flex-1 flex-col md:flex-row">
      <aside className="border-b border-border bg-surface md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between px-4 py-4">
          <Link href="/" className="text-base font-semibold tracking-tight">
            NEXORA
          </Link>
          <span className="rounded-full border border-border px-2 py-0.5 text-xs capitalize text-muted-foreground">
            {role}
          </span>
        </div>
        <div className="px-4 pb-2">
          <p className="truncate text-sm font-medium">{workspace.name}</p>
          <p className="truncate text-xs text-muted-foreground">/{workspace.slug}</p>
        </div>
        <nav className="flex gap-1 px-3 pb-3 md:flex-col" aria-label="Workspace">
          <Link
            href={`/w/${workspace.slug}/dashboard`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <LayoutDashboard className="size-4" aria-hidden /> Dashboard
          </Link>
          <Link
            href={`/w/${workspace.slug}/projects`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <FolderKanban className="size-4" aria-hidden /> Projects
          </Link>
          <Link
            href={`/w/${workspace.slug}/board`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <SquareKanban className="size-4" aria-hidden /> Board
          </Link>
          <Link
            href={`/w/${workspace.slug}/tasks`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <CheckSquare className="size-4" aria-hidden /> Tasks
          </Link>
          <Link
            href={`/w/${workspace.slug}/notifications`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <Bell className="size-4" aria-hidden /> Notifications
            {unreadCount > 0 && (
              <span className="ml-auto rounded-full bg-accent px-1.5 py-0.5 text-[11px] font-medium leading-none text-accent-foreground">
                {unreadCount > 99 ? "99+" : unreadCount}
              </span>
            )}
          </Link>
          <Link
            href={`/w/${workspace.slug}/settings`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <Settings className="size-4" aria-hidden /> Settings
          </Link>
          <Link
            href={`/w/${workspace.slug}/team`}
            className="flex items-center gap-2 rounded-[10px] px-3 py-2 text-sm hover:bg-background"
          >
            <Users className="size-4" aria-hidden /> Team
          </Link>
        </nav>
        {workspaces.length > 1 && (
          <div className="hidden px-4 pb-3 md:block">
            <p className="pb-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Switch workspace
            </p>
            {workspaces
              .filter((w) => w.slug !== workspace.slug)
              .map((w) => (
                <Link
                  key={w.id}
                  href={`/w/${w.slug}/dashboard`}
                  className="block truncate rounded-[10px] px-3 py-1.5 text-sm hover:bg-background"
                >
                  {w.name}
                </Link>
              ))}
          </div>
        )}
        <div className="hidden px-4 pb-4 md:block">
          <p className="truncate pb-2 text-xs text-muted-foreground">{user.email}</p>
          <form action={logoutAction}>
            <Button type="submit" variant="secondary" size="sm" className="w-full">
              Sign out
            </Button>
          </form>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        {profile && <ThemeSync theme={profile.theme} />}
        {children}
      </div>
    </div>
  );
}
