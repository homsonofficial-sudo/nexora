-- NEXORA grants — run this in the Supabase SQL Editor (once).
-- Why: tables created via SQL don't automatically get Data API
-- privileges for signed-in users, so the app would hit
-- "permission denied" even with correct RLS policies.
-- This grants table privileges to authenticated users only;
-- Row Level Security still decides which rows each user can touch.
-- Anonymous visitors get nothing.

grant select, insert, update, delete on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.invitations,
  public.projects,
  public.tasks,
  public.task_comments,
  public.notifications,
  public.activity_logs
to authenticated;

revoke all on
  public.profiles,
  public.workspaces,
  public.workspace_members,
  public.invitations,
  public.projects,
  public.tasks,
  public.task_comments,
  public.notifications,
  public.activity_logs
from anon;

revoke execute on function public.is_workspace_member(uuid) from public, anon;
revoke execute on function public.workspace_role(uuid) from public, anon;
revoke execute on function public.can_write_workspace(uuid) from public, anon;
revoke execute on function public.is_workspace_admin(uuid) from public, anon;
revoke execute on function public.accept_invitation(text) from public, anon;

grant execute on function public.is_workspace_member(uuid) to authenticated;
grant execute on function public.workspace_role(uuid) to authenticated;
grant execute on function public.can_write_workspace(uuid) to authenticated;
grant execute on function public.is_workspace_admin(uuid) to authenticated;
grant execute on function public.accept_invitation(text) to authenticated;
