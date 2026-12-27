import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeRedirectPath } from "@/lib/validations/auth";

/**
 * Lands here from:
 * - OAuth (Google) and PKCE email links, with ?code=
 * - Email templates using {{ .TokenHash }}, with ?token_hash=&type=
 *   (works even when the email is opened on a different device/browser,
 *   unlike PKCE which needs the original browser's code verifier)
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type");
  let next = safeRedirectPath(searchParams.get("next"));
  const pendingInvite = request.cookies.get("nexora-pending-invite")?.value;
  if (
    next === "/onboarding" &&
    pendingInvite &&
    /^\/invite\/[A-Za-z0-9_-]+$/.test(pendingInvite)
  ) {
    next = pendingInvite;
  }
  const supabase = await createClient();

  if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: type as "signup" | "recovery" | "email",
    });
    if (!error) {
      const target = type === "recovery" ? "/reset-password" : next;
      return NextResponse.redirect(`${origin}${target}`);
    }
  } else if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  return NextResponse.redirect(`${origin}/login?error=auth-callback`);
}
