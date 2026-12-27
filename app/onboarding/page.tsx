import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";
import { getMyWorkspaces, requireUser } from "@/lib/services/workspaces";
import { logoutAction } from "@/actions/auth";
import { Button } from "@/components/ui/button";

export default async function OnboardingPage() {
  const user = await requireUser();
  if (!user) redirect("/login?next=/onboarding");
  const pendingInvite = (await cookies()).get("nexora-pending-invite")?.value;
  if (pendingInvite && /^\/invite\/[A-Za-z0-9_-]+$/.test(pendingInvite)) {
    redirect(pendingInvite);
  }
  const workspaces = await getMyWorkspaces();
  if (workspaces.length > 0) redirect(`/w/${workspaces[0].slug}/dashboard`);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <span className="mb-8 text-lg font-semibold tracking-tight">NEXORA</span>
      <h1 className="text-2xl font-semibold tracking-tight">Create your workspace</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Signed in as {user.email}. A workspace holds your team, projects and tasks.
      </p>
      <CreateWorkspaceForm />
      <form action={logoutAction} className="mt-6">
        <Button type="submit" variant="ghost" size="sm">
          Sign out
        </Button>
      </form>
      <p className="mt-2 text-sm text-muted-foreground">
        Invited by a teammate? Open the invitation link they sent you.{" "}
        <Link className="font-medium text-accent" href="/">
          About NEXORA
        </Link>
      </p>
    </main>
  );
}
