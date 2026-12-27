# NEXORA — Development Milestones

Each milestone is verified before the next starts. "Verified" means the
listed checks actually pass — not that the code was written.

| # | Milestone | Deliverable | Verification gate |
|---|---|---|---|
| M0 | Architecture & schema design | `docs/01–06`, initial SQL migration, README, `.env.example` | Docs reviewed by Homson; SQL reviewed for RLS coverage |
| M1 ✅ | Project foundation | Next.js + TS strict + Tailwind + shadcn/ui + tokens, Supabase clients, middleware, security headers, CI (lint/typecheck/test) | `npm run build`, `tsc --noEmit`, lint all pass; empty shell deploys to Vercel preview |
| M2 | Database live + RLS | Migration applied to Supabase, generated TS types, seed script | SQL tests: cross-workspace access denied, viewer read-only, last-owner protected |
| M3 ✅ | Auth + workspaces + team | Register/verify/login/recovery, onboarding, workspace CRUD + switcher, invitations, roles | Playwright: full signup→workspace→invite→accept flow; expired invite rejected |
| M4 ✅ | Projects + tasks | Project CRUD/search/filter/pagination; task CRUD, assignees, deadlines, comments | Playwright CRUD flows; unit tests for Zod schemas + permission helpers |
| M5 ✅ | Kanban board | dnd-kit drag-and-drop, fractional position persistence, keyboard support | Drag persists after reload; concurrent-move behaviour documented |
| M6 ✅ | Dashboard + analytics | Real aggregates (counts, completion trend, workload, overdue), Recharts | Numbers cross-checked against SQL on seeded data; empty workspace shows honest zeros + empty states |
| M7 | Settings + notifications | Profile, workspace, notification prefs, theme; in-app notification inbox | Preferences persist across sessions; theme applies without flash |
| M8 | Polish + release | Responsive pass, a11y pass, screenshots, demo account + seed, README final, production deploy | Lighthouse + axe checks, `npm audit`, service-role grep of bundle, demo login works on production URL |

## Dependencies / blockers (need Homson, not code)

- **Supabase project** (free tier) — URL + anon key for M1/M2; service-role
  key only ever entered by Homson into local/Vercel env, never pasted in chat.
- **GitHub repository** — create empty repo `nexora` (or grant access) for pushes.
- **Vercel account** linked to that repo for preview + production deploys.
- M0–M1 can proceed locally before any of these exist.
