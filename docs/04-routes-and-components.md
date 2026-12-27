# NEXORA — Routes & Component Architecture

## Routes (App Router)

```
app/
  (marketing)/page.tsx                  Landing (honest feature list, demo CTA)
  (auth)/
    login/page.tsx                      Email+password, link to recovery
    register/page.tsx                   → email verification notice
    forgot-password/page.tsx
    reset-password/page.tsx             From Supabase recovery link
  auth/callback/route.ts                Code exchange (verify / recovery / invite)
  invite/[token]/page.tsx               Accept invitation (RPC-backed)
  onboarding/page.tsx                   Create first workspace (post-signup, no workspace)
  (app)/                                Protected: middleware + layout getUser() check
    w/[workspaceSlug]/
      dashboard/page.tsx                Real stats, activity, upcoming tasks, chart
      projects/page.tsx                 Search/filter/sort, paginated grid
      projects/[projectId]/page.tsx     Detail + its tasks (list/board toggle)
      tasks/page.tsx                    My tasks / all tasks, filters
      board/page.tsx                    Kanban across workspace (dnd-kit)
      team/page.tsx                     Members, roles, pending invitations
      analytics/page.tsx                Completion, workload, overdue, per-project
      settings/profile/page.tsx
      settings/workspace/page.tsx       Owner/admin only (server-checked)
      settings/notifications/page.tsx
      settings/appearance/page.tsx      Theme preference (persisted to profile)
  not-found.tsx / error.tsx / loading.tsx per segment
```

Route rules: workspace slug in the URL (shareable, multi-workspace safe);
the layout resolves slug → workspace via RLS, so a non-member gets 404,
not a permission leak. All list state lives in search params.

## Component architecture

```
components/
  ui/            shadcn/ui primitives (button, card, dialog, table, …) — no business logic
  layout/        AppShell, Sidebar, MobileNav (drawer), WorkspaceSwitcher, Topbar, UserMenu
  dashboard/     StatCard, ActivityFeed, UpcomingTasks, CompletionChart
  projects/      ProjectCard, ProjectForm (RHF+Zod), ProjectFilters, DeleteProjectDialog
  tasks/         TaskRow, TaskForm, TaskDetailSheet, CommentThread, PriorityBadge, StatusSelect
  board/         KanbanBoard, KanbanColumn, TaskCard (dnd-kit sortable)
  team/          MemberTable, RoleSelect, InviteDialog, PendingInvitations
  analytics/     CompletionTrend, WorkloadChart, OverdueList, ProjectPerformance (Recharts)
  shared/        EmptyState, PageHeader, Pagination, ConfirmDialog, AvatarStack
lib/
  supabase/      client.ts (browser, anon key), server.ts (cookies), middleware.ts
  services/      workspaces.ts, projects.ts, tasks.ts, team.ts, analytics.ts, activity.ts
  validations/   Zod schemas shared by forms and Server Actions
  permissions.ts Role capability helpers (mirrors DB matrix; server is authority)
  errors.ts      Typed action-result helpers
actions/         Server Actions per module (auth, workspace, project, task, team, settings)
types/           database.types.ts (generated) + DTOs
```

Rule: components receive DTOs as props; only services/actions touch Supabase.
Client Components are leaves (forms, board, charts, menus) — pages stay server-rendered.
