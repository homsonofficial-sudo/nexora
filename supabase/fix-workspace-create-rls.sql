-- Fix: workspace creation failed on INSERT ... RETURNING because the
-- SELECT policy only allowed members, and the owner membership row is
-- created by a trigger in the same statement (not visible to the
-- policy check). Owners can now always see their own workspace.
drop policy if exists workspaces_select on public.workspaces;
create policy workspaces_select on public.workspaces for select to authenticated
  using (owner_id = auth.uid() or public.is_workspace_member(id));
