# NEXORA

A production-oriented workspace & project management SaaS — workspaces,
projects, tasks with a Kanban board, team roles and invitations, comments,
notifications, and analytics computed from real data.

Built as a portfolio project demonstrating full-stack engineering:
Next.js App Router, TypeScript (strict), Tailwind CSS, shadcn/ui,
Supabase Auth + PostgreSQL with Row Level Security, Recharts,
React Hook Form + Zod, deployed on Vercel.

## Status

**Phase 0 + Milestone 1 (app skeleton): complete and verified**
(lint, typecheck, unit tests and production build all pass).
Application code is built milestone by milestone (see `docs/06-milestones.md`);
nothing here is a placeholder dressed up as a finished feature.

| Milestone | State |
|---|---|
| M0 Architecture, schema, ER diagram, security plan | ✅ Done — `docs/01–06`, `supabase/migrations/` |
| M1 Next.js foundation | ✅ Done — skeleton, tokens, Supabase clients, proxy session refresh, security headers, CI |
| M2 Database live + RLS tests | ⏳ Needs a Supabase project |
| M3 Auth, workspaces, team & invitations | ✅ Code complete + build/smoke verified; live signup test pending deployment or local run |
| M4 Projects & tasks | ✅ CRUD, search/filter/pagination, assignees, deadlines, comments; build + tests verified, live test pending deployment |
| M5 Kanban board | ✅ dnd-kit drag + keyboard, fractional positions persisted, optimistic with revert; drag tested in browser, live persistence pending deployment |
| M6 Dashboard & analytics | ✅ Recharts trend/status/workload, project progress, overdue/upcoming, activity feed — all computed from real rows, honest empty states |
| M7 Settings & notifications | ⏳ |
| M8 Polish, demo account, production deploy | ⏳ Needs GitHub + Vercel |

## Documentation

- [Architecture plan](docs/01-architecture.md)
- [Database schema & decisions](docs/02-database-schema.md)
- [ER diagram](docs/03-er-diagram.md)
- [Routes & component architecture](docs/04-routes-and-components.md)
- [Authentication & security plan](docs/05-auth-and-security.md)
- [Development milestones](docs/06-milestones.md)

## Local development (from M1)

```bash
cp .env.example .env.local   # fill in your Supabase URL + anon key
npm install
npm run dev
```

Database: paste `supabase/nexora-full-database.sql` into the Supabase
SQL Editor and run it once on a fresh project (instructions are at the
top of that file), or apply `supabase/migrations/` with the Supabase CLI.

## Security notes

- Row Level Security is enabled on every private table; the workspace is
  the tenancy boundary and permissions are enforced in the database and
  on the server, never only in the UI.
- The Supabase service-role key is never used by app code or exposed to
  the browser; it exists only for local seed/demo scripts.
- Invitation tokens are stored as SHA-256 hashes, are single-use, expire,
  and must be accepted by the invited email address.

## Roadmap (not in v1, not faked in the UI)

Billing, file attachments, real-time presence, email digests.

## Deployment (Vercel)

1. Push this repository to GitHub.
2. In [Vercel](https://vercel.com/new), import the repository. Framework
   preset: Next.js (auto-detected). No build settings need changing.
3. Add environment variables (Production + Preview):
   - `NEXT_PUBLIC_SUPABASE_URL` — your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` — the publishable/anon key (safe for
     the browser; Row Level Security protects the data)
   - `NEXT_PUBLIC_SITE_URL` — your production URL, e.g.
     `https://nexora.vercel.app` (set after the first deploy, then redeploy)
4. Deploy. Then in Supabase → Authentication → URL Configuration, set the
   Site URL to your production URL and add
   `https://YOUR-DOMAIN/auth/callback` to Redirect URLs so email
   verification and password reset links return to the app.
5. Database: run `supabase/nexora-full-database.sql` once in the Supabase
   SQL Editor (includes RLS policies and Data API grants), then optionally
   `supabase/verify-install.sql` to confirm 9 tables / 32 policies.

Never add the Supabase `service_role` key to Vercel or the repo — the app
does not need it.
