# NEXORA — Authentication & Security Plan

## Authentication flows (Supabase Auth)

- Register → email verification required before first workspace creation.
- Login / logout via `@supabase/ssr` httpOnly cookie sessions; middleware
  refreshes tokens and redirects unauthenticated users from `(app)` routes.
- Password recovery → Supabase email → `/auth/callback` → reset form.
- Server code always calls `supabase.auth.getUser()` (validates with the
  Auth server). `getSession()` alone is never trusted for authorization.
- Invitations: admin creates invite → raw token emailed/linked once, only
  its SHA-256 hash stored → `accept_invitation(token)` RPC checks hash,
  expiry, status, and that the signed-in email matches → membership row.

## Authorization (defence in depth)

1. **RLS on every private table** (see migration). Helper functions
   `is_workspace_member()` / `workspace_role()` are `SECURITY DEFINER`
   with a pinned `search_path`, which also prevents policy recursion.
2. **Server Actions** re-validate input (Zod), re-check role, and scope
   every mutation by `workspace_id` — even though RLS would catch it.
3. **UI** hides controls a role cannot use. This is usability only.

## Secrets & configuration

- `NEXT_PUBLIC_SUPABASE_URL` + `NEXT_PUBLIC_SUPABASE_ANON_KEY` are the only
  client-exposed values; the anon key is safe *because* RLS is on.
- `SUPABASE_SERVICE_ROLE_KEY` is used only by local seed/demo scripts,
  never imported by app code, never prefixed `NEXT_PUBLIC_`, never committed.
- `.env.example` documents names only. Real values go in `.env.local`
  (gitignored) and Vercel environment settings.

## Hardening checklist (verified at the milestone noted)

- [ ] RLS tests: two users, two workspaces — cross-tenant read/write denied (M2)
- [ ] Viewer cannot mutate via direct API call, not just hidden buttons (M2/M4)
- [ ] Last-owner removal/demotion rejected by trigger (M2)
- [ ] Invitation token: expired/reused/wrong-email all rejected (M3)
- [ ] Security headers in `next.config` (CSP, X-Content-Type-Options,
      Referrer-Policy, frame protection) (M1)
- [ ] No service-role key in client bundle — grep the build output (M8)
- [ ] Auth rate limits + email confirmation enabled in Supabase dashboard (M1)
- [ ] Dependency audit clean at release (`npm audit`) (M8)

## Threats explicitly considered

IDOR via guessing project/task UUIDs (RLS + workspace scoping), privilege
escalation via role field in a crafted request (role never accepted from
client for self; admin-only policy), invitation link forwarding (email
match + single-use), and stored XSS in comments/titles (React escaping;
no `dangerouslySetInnerHTML` anywhere).
