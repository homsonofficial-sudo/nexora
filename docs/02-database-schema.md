# NEXORA — Database Schema

Executable source of truth: `supabase/migrations/20261227000000_init.sql`.
This document explains the decisions; if they ever disagree, the migration wins.

## Tables

| Table | Purpose | Key constraints |
|---|---|---|
| `profiles` | 1:1 with `auth.users`; name, avatar, timezone, theme, notification prefs | PK = auth user id, cascade delete |
| `workspaces` | Tenancy boundary | Unique slug (regex-checked), `owner_id → profiles` |
| `workspace_members` | Membership + role | PK `(workspace_id, user_id)`, role enum |
| `invitations` | Pending invites | Only `token_hash` stored; partial-unique pending invite per email+workspace; expiry |
| `projects` | Projects inside a workspace | `UNIQUE(id, workspace_id)` enables composite FKs below |
| `tasks` | Tasks; Kanban `position`, status, priority, assignee, due date | Composite FK `(project_id, workspace_id) → projects` makes cross-workspace tasks impossible; assignee composite FK to `workspace_members` makes non-member assignment impossible |
| `task_comments` | Comments | Composite FK `(task_id, workspace_id) → tasks` |
| `notifications` | Per-user inbox | Client can read/mark-read own rows only; inserts are server/trigger-only |
| `activity_logs` | Append-only audit/activity feed | No client insert/update/delete policies at all |

## Design decisions worth defending in an interview

1. **Denormalised `workspace_id` on tasks/comments** — not for convenience:
   it lets RLS check membership without a join, and composite foreign keys
   guarantee the denormalised value can never disagree with the parent row.
2. **Enums in Postgres** (`workspace_role`, `task_status`, `task_priority`,
   `project_status`, `invitation_status`) — invalid states are unrepresentable,
   and TypeScript types are generated from the schema (`supabase gen types`).
3. **Fractional Kanban ordering** — `position numeric`; moving a card writes
   one row (midpoint of neighbours), with a rebalance job if gaps get tiny.
4. **Invitation tokens are hashed** (SHA-256) at rest, single-use, expiring,
   accepted through a `SECURITY DEFINER` RPC that validates email + expiry.
5. **Triggers for invariants, not just app code**: profile creation on
   signup, owner membership on workspace creation, `updated_at`,
   `completed_at` sync with task status, last-owner protection.
6. **Indexes follow the queries**: tasks by `(workspace_id, status, position)`
   for the board, `(assignee_id, due_at)` for "my tasks", partial index on
   unread notifications, `(workspace_id, created_at desc)` for activity.
7. **Cascades are deliberate**: deleting a workspace deletes its content;
   deleting a user keeps their tasks (assignee/creator set null) so team
   history survives. `activity_logs.actor_id` is set null, never cascaded.
