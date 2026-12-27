import { AuthForm } from "@/components/auth/auth-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const { next, error } = await searchParams;
  const notice =
    error === "auth-callback"
      ? "That verification link could not be completed — it may have expired or already been used. Try signing in; if that fails, register again to get a fresh link."
      : undefined;
  return <AuthForm mode="login" next={next} notice={notice} />;
}
