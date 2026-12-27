import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AcceptInviteButton } from "@/components/team/accept-invite-button";
import { requireUser } from "@/lib/services/workspaces";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const user = await requireUser();
  const next = `/invite/${token}`;

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <span className="mb-8 text-lg font-semibold tracking-tight">NEXORA</span>
      <Card>
        <CardHeader>
          <CardTitle>You have been invited</CardTitle>
          <CardDescription>
            {user
              ? `Signed in as ${user.email}. Accept to join the workspace. The invitation only works for the email it was sent to.`
              : "Sign in or create an account with the email this invitation was sent to, then accept it here."}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {user ? (
            <AcceptInviteButton token={token} />
          ) : (
            <>
              <Button asChild className="w-full">
                <Link href={`/login?next=${encodeURIComponent(next)}`}>Sign in to accept</Link>
              </Button>
              <Button asChild variant="secondary" className="w-full">
                <Link href={`/register?next=${encodeURIComponent(next)}`}>Create account</Link>
              </Button>
            </>
          )}
        </CardContent>
      </Card>
    </main>
  );
}
