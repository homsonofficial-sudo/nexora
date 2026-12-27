# NEXORA — Phase 0: Architecture Plan

Status: **Phase 0 (design) complete. No application code claimed yet.**
Owner: Homson. Purpose: a real, database-backed SaaS portfolio piece for
technical recruiters — every number on screen must come from PostgreSQL.

## 1. Product principles

1. Real operations only. No hardcoded metrics, no placeholder buttons.
   A control ships only when its server action + RLS policy + test exist.
2. Workspace is the tenancy boundary. Every private row carries
   `workspace_id`; every query and RLS policy is scoped by membership.
3. Permissions are enforced three times: UI (hide/disable), server
   (Server Actions re-check role), database (RLS). UI checks are UX, never security.
4. Demo data is real data: a seed script creates a labelled demo workspace
   with real rows, so analytics are computed, not faked.

## 2. Stack (as specified)

| Layer | Choice | Notes |
|---|---|---|
| Framework | Next.js App Router, React, TypeScript strict | Server Components by default; Client Components only for interactivity |
| Styling | Tailwind CSS + shadcn/ui + Lucide | Tokens in §7; 8px spacing scale |
| Auth + DB | Supabase Auth, PostgreSQL, RLS | `@supabase/ssr` cookie sessions |
| Charts | Recharts | Fed by server-aggregated queries, never client-invented data |
| Forms | React Hook Form + Zod | Same Zod schema reused on client and server |
| Kanban | dnd-kit | Position persisted as fractional `numeric` ordering |
| Tests | Vitest (unit), Playwright (e2e), pgTAP-style SQL tests for RLS | See milestones |
| Hosting | Vercel + Supabase | Needs Homson's accounts — see blockers in README |

## 3. System shape

```
Browser ──► Next.js (Vercel)
              ├─ Middleware: refresh Supabase session, guard (app) routes
              ├─ Server Components: read via server Supabase client (RLS applies)
              ├─ Server Actions: Zod-validate → role check → mutate → activity log
              └─ Route Handlers: auth callback, invitation acceptance only
                        │
                        ▼
              Supabase PostgreSQL ── RLS on every private table
                        ▲
              Service-role key: server-only scripts (seed/demo), never in client bundle
```

Data-access rule: presentation components never call Supabase directly.
They call `lib/services/*` (server) or Server Actions. Services return typed
DTOs (`types/`), so the UI cannot leak raw rows or bypass a role check.

## 4. Roles & permission matrix

| Capability | Owner | Admin | Member | Viewer |
|---|:-:|:-:|:-:|:-:|
| View workspace, projects, tasks, analytics | ✓ | ✓ | ✓ | ✓ |
| Create/edit projects & tasks, comment | ✓ | ✓ | ✓ | — |
| Invite members, change roles, remove members | ✓ | ✓ | — | — |
| Edit workspace settings | ✓ | ✓ | — | — |
| Delete workspace, transfer ownership | ✓ | — | — | — |
| Delete project | ✓ | ✓ | creator only | — |
| Edit/delete own comment | ✓ | ✓ | ✓ | — |

Invariant: a workspace always has ≥1 owner. Removing/demoting the last
owner is rejected in the Server Action **and** by a database trigger.

## 5. Cross-cutting engineering rules

- Pagination: cursor/keyset for tasks & activity (`created_at, id`),
  page-size 25 default, max 100. No unbounded list queries.
- Search/filter: server-side via query params (`?q=&status=&assignee=`),
  so URLs are shareable and results are RLS-scoped.
- States: every list/detail view ships loading (`loading.tsx` skeletons),
  empty (with a real CTA), error (`error.tsx` + toast), and success feedback.
- Errors: Server Actions return `{ ok: false, error: { code, message } }`;
  raw Postgres errors are logged server-side, never shown to users.
- Accessibility: focus-visible rings, aria labels on icon buttons,
  contrast-checked tokens, keyboard-operable Kanban (dnd-kit sensors).
- Observability: activity_logs for user-visible history; structured
  server logs for failures. No analytics SDK in v1.

## 6. What is deliberately out of v1

Billing, file attachments, real-time presence, email digests beyond
Supabase Auth + invitation mail. Each is listed in the README roadmap
instead of being faked in the UI.

## 7. Design tokens

```
--background:#F8FAFC  --surface:#FFFFFF  --text:#171C2B  --text-secondary:#64748B
--accent:#635BEB      --success:#16A37A  --warning:#F59E0B  --border:#E8ECF2
Radius: cards 12px, controls 10px. Shadow: 0 1px 2px rgb(23 28 43/.04) only.
Font: Inter (Geist Sans fallback). Spacing: multiples of 8 (4 for icon gaps).
Dark theme: token swap under [data-theme=dark], same semantic names.
```
