-- ============================================================
-- NEXORA — FULL DATABASE SQL (run this in Supabase SQL Editor)
-- ------------------------------------------------------------
-- HOW TO USE:
--   1. Create a project at supabase.com
--   2. Open SQL Editor -> New query
--   3. Paste this ENTIRE file and click Run (run it ONCE,
--      on a fresh project — re-running will error because
--      the tables already exist, which is expected/safe)
--   4. Then copy your Project URL + anon public key from
--      Settings -> API into .env.local (see .env.example)
--      so the app can connect. Never share the service_role key.
--
-- Creates: 9 tables, enums, indexes, triggers, helper
-- functions, invitation acceptance RPC, and Row Level
-- Security policies on every private table.
-- Source of truth in the repo:
--   supabase/migrations/20261227000000_init.sql
-- ============================================================

-- NEXORA initial schema: tables, constraints, indexes, triggers, RLS.
-- Tenancy boundary = workspace. Every private table has RLS enabled.

create extension if not exists pgcrypto;

-- ---------- Enums ----------
create type public.workspace_role    as enum ('owner', 'admin', 'member', 'viewer');
create type public.invitation_status as enum ('pending', 'accepted', 'revoked', 'expired');
create type public.project_status    as enum ('planned', 'active', 'on_hold', 'completed', 'archived');
create type public.task_status       as enum ('todo', 'in_progress', 'in_review', 'done');
create type public.task_priority     as enum ('low', 'medium', 'high', 'urgent');

-- ---------- Tables ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_url text,
  timezone text not null default 'Asia/Kolkata',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  notify_task_assigned boolean not null default true,
  notify_task_comment  boolean not null default true,
  notify_invitation    boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 3 and 48),
  description text check (char_length(description) <= 500),
  logo_url text,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.workspace_members (
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.workspace_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  email text not null check (email = lower(email)),
  role public.workspace_role not null default 'member' check (role <> 'owner'),
  token_hash text not null unique, -- sha256 hex of the raw token; raw token never stored
  status public.invitation_status not null default 'pending',
  invited_by uuid references public.profiles (id) on delete set null,
  expires_at timestamptz not null default (now() + interval '7 days'),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index invitations_one_pending_per_email
  on public.invitations (workspace_id, email) where status = 'pending';

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 120),
  description text check (char_length(description) <= 2000),
  status public.project_status not null default 'active',
  color text not null default '#635BEB' check (color ~ '^#[0-9A-Fa-f]{6}$'),
  lead_id uuid references public.profiles (id) on delete set null,
  created_by uuid references public.profiles (id) on delete set null,
  start_date date,
  due_date date,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (due_date is null or start_date is null or due_date >= start_date),
  unique (id, workspace_id) -- enables composite FK from tasks
);

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  workspace_id uuid not null,
  title text not null check (char_length(trim(title)) between 1 and 200),
  description text check (char_length(description) <= 5000),
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  assignee_id uuid, -- composite FK below: must be a member of this workspace
  created_by uuid references public.profiles (id) on delete set null,
  position numeric not null default 1000 check (position >= 0),
  due_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (project_id, workspace_id)
    references public.projects (id, workspace_id) on delete cascade,
  foreign key (workspace_id, assignee_id)
    references public.workspace_members (workspace_id, user_id) on delete set null (assignee_id),
  unique (id, workspace_id) -- enables composite FK from task_comments
);

create table public.task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  workspace_id uuid not null,
  author_id uuid references public.profiles (id) on delete set null,
  body text not null check (char_length(trim(body)) between 1 and 5000),
  edited_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (task_id, workspace_id)
    references public.tasks (id, workspace_id) on delete cascade
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  workspace_id uuid references public.workspaces (id) on delete cascade,
  type text not null check (type in ('task_assigned', 'task_comment', 'invitation', 'role_changed', 'task_due')),
  title text not null,
  body text,
  entity_type text,
  entity_id uuid,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null, -- e.g. 'task.created', 'member.invited'
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Indexes (follow the app's queries) ----------
create index workspace_members_user_idx      on public.workspace_members (user_id);
create index invitations_email_status_idx    on public.invitations (email, status);
create index projects_workspace_status_idx   on public.projects (workspace_id, status);
create index tasks_board_idx                 on public.tasks (workspace_id, status, position);
create index tasks_project_idx               on public.tasks (project_id, status, position);
create index tasks_assignee_due_idx          on public.tasks (assignee_id, due_at) where status <> 'done';
create index tasks_workspace_due_idx         on public.tasks (workspace_id, due_at) where status <> 'done';
create index task_comments_task_idx          on public.task_comments (task_id, created_at);
create index notifications_unread_idx        on public.notifications (user_id, created_at desc) where not is_read;
create index activity_workspace_time_idx     on public.activity_logs (workspace_id, created_at desc);

-- ---------- Helper functions (SECURITY DEFINER avoids RLS recursion) ----------
create or replace function public.is_workspace_member(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.workspace_members
    where workspace_id = ws and user_id = auth.uid()
  );
$$;

create or replace function public.workspace_role(ws uuid)
returns public.workspace_role language sql stable security definer set search_path = public as $$
  select role from public.workspace_members
  where workspace_id = ws and user_id = auth.uid();
$$;

create or replace function public.can_write_workspace(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.workspace_role(ws) in ('owner', 'admin', 'member'), false);
$$;

create or replace function public.is_workspace_admin(ws uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(public.workspace_role(ws) in ('owner', 'admin'), false);
$$;

-- ---------- Triggers ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;

create trigger profiles_updated_at   before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();
create trigger projects_updated_at   before update on public.projects
  for each row execute function public.set_updated_at();
create trigger tasks_updated_at      before update on public.tasks
  for each row execute function public.set_updated_at();
create trigger comments_updated_at   before update on public.task_comments
  for each row execute function public.set_updated_at();

-- Profile row is created with the auth user, atomically.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Workspace creator becomes its owner member, atomically.
create or replace function public.handle_new_workspace()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.workspace_members (workspace_id, user_id, role)
  values (new.id, new.owner_id, 'owner')
  on conflict do nothing;
  return new;
end;
$$;
create trigger on_workspace_created
  after insert on public.workspaces
  for each row execute function public.handle_new_workspace();

-- completed_at always agrees with status.
create or replace function public.sync_task_completed_at()
returns trigger language plpgsql as $$
begin
  if new.status = 'done' and (old is null or old.status <> 'done') then
    new.completed_at = now();
  elsif new.status <> 'done' then
    new.completed_at = null;
  end if;
  return new;
end;
$$;
create trigger tasks_sync_completed
  before insert or update of status on public.tasks
  for each row execute function public.sync_task_completed_at();

-- A workspace must always keep at least one owner.
create or replace function public.protect_last_owner()
returns trigger language plpgsql security definer set search_path = public as $$
declare owner_count int;
begin
  if old.role = 'owner' and (tg_op = 'DELETE' or new.role <> 'owner') then
    select count(*) into owner_count from public.workspace_members
    where workspace_id = old.workspace_id and role = 'owner';
    if owner_count <= 1 then
      raise exception 'A workspace must keep at least one owner';
    end if;
  end if;
  return coalesce(new, old);
end;
$$;
create trigger workspace_members_protect_owner
  before update or delete on public.workspace_members
  for each row execute function public.protect_last_owner();

-- Accept an invitation: validates hash, expiry, status and email match.
create or replace function public.accept_invitation(raw_token text)
returns uuid language plpgsql security definer set search_path = public as $$
declare inv public.invitations%rowtype; uid uuid := auth.uid(); uemail text;
begin
  if uid is null then raise exception 'Not authenticated'; end if;
  select lower(email) into uemail from public.profiles where id = uid;
  select * into inv from public.invitations
  where token_hash = encode(sha256(convert_to(raw_token, 'UTF8')), 'hex')
    and status = 'pending' and expires_at > now()
  for update;
  if not found then raise exception 'Invitation is invalid or expired'; end if;
  if inv.email <> uemail then raise exception 'Invitation was issued to a different email'; end if;
  insert into public.workspace_members (workspace_id, user_id, role)
  values (inv.workspace_id, uid, inv.role)
  on conflict (workspace_id, user_id) do nothing;
  update public.invitations
  set status = 'accepted', accepted_at = now() where id = inv.id;
  return inv.workspace_id;
end;
$$;

-- ---------- Row Level Security ----------
alter table public.profiles          enable row level security;
alter table public.workspaces        enable row level security;
alter table public.workspace_members enable row level security;
alter table public.invitations       enable row level security;
alter table public.projects          enable row level security;
alter table public.tasks             enable row level security;
alter table public.task_comments     enable row level security;
alter table public.notifications     enable row level security;
alter table public.activity_logs     enable row level security;

-- profiles: self, plus people who share a workspace with you (for avatars/names)
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or exists (
    select 1 from public.workspace_members mine
    join public.workspace_members theirs using (workspace_id)
    where mine.user_id = auth.uid() and theirs.user_id = profiles.id));
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- workspaces
create policy workspaces_select on public.workspaces for select to authenticated
  using (owner_id = auth.uid() or public.is_workspace_member(id));
create policy workspaces_insert on public.workspaces for insert to authenticated
  with check (owner_id = auth.uid());
create policy workspaces_update on public.workspaces for update to authenticated
  using (public.is_workspace_admin(id)) with check (public.is_workspace_admin(id));
create policy workspaces_delete on public.workspaces for delete to authenticated
  using (public.workspace_role(id) = 'owner');

-- workspace_members
create policy members_select on public.workspace_members for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy members_insert on public.workspace_members for insert to authenticated
  with check (public.is_workspace_admin(workspace_id));
create policy members_update on public.workspace_members for update to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));
create policy members_delete on public.workspace_members for delete to authenticated
  using (public.is_workspace_admin(workspace_id) or user_id = auth.uid());

-- invitations: admins manage; invitee can see invites addressed to them.
-- Acceptance happens only through accept_invitation(), never a direct update.
create policy invitations_select on public.invitations for select to authenticated
  using (public.is_workspace_admin(workspace_id)
         or email = (select lower(email) from public.profiles where id = auth.uid()));
create policy invitations_insert on public.invitations for insert to authenticated
  with check (public.is_workspace_admin(workspace_id) and invited_by = auth.uid());
create policy invitations_update on public.invitations for update to authenticated
  using (public.is_workspace_admin(workspace_id))
  with check (public.is_workspace_admin(workspace_id));
create policy invitations_delete on public.invitations for delete to authenticated
  using (public.is_workspace_admin(workspace_id));

-- projects
create policy projects_select on public.projects for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy projects_insert on public.projects for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and created_by = auth.uid());
create policy projects_update on public.projects for update to authenticated
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));
create policy projects_delete on public.projects for delete to authenticated
  using (public.is_workspace_admin(workspace_id) or created_by = auth.uid());

-- tasks
create policy tasks_select on public.tasks for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and created_by = auth.uid());
create policy tasks_update on public.tasks for update to authenticated
  using (public.can_write_workspace(workspace_id))
  with check (public.can_write_workspace(workspace_id));
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.is_workspace_admin(workspace_id) or created_by = auth.uid());

-- task_comments
create policy comments_select on public.task_comments for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy comments_insert on public.task_comments for insert to authenticated
  with check (public.can_write_workspace(workspace_id) and author_id = auth.uid());
create policy comments_update on public.task_comments for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
create policy comments_delete on public.task_comments for delete to authenticated
  using (author_id = auth.uid() or public.is_workspace_admin(workspace_id));

-- notifications: own inbox only; inserts are server/trigger-side (no policy)
create policy notifications_select on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_delete on public.notifications for delete to authenticated
  using (user_id = auth.uid());

-- activity_logs: members read; a member may append only their own actions.
-- No update/delete policies: the log is append-only for clients.
create policy activity_select on public.activity_logs for select to authenticated
  using (public.is_workspace_member(workspace_id));
create policy activity_insert on public.activity_logs for insert to authenticated
  with check (public.is_workspace_member(workspace_id) and actor_id = auth.uid());

-- ---------- Notification triggers (clients cannot insert notifications) ----------
create or replace function public.notify_task_assigned()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.assignee_id is not null
     and new.assignee_id is distinct from coalesce(old.assignee_id, '00000000-0000-0000-0000-000000000000'::uuid)
     and new.assignee_id <> coalesce(auth.uid(), '00000000-0000-0000-0000-000000000000'::uuid)
     and exists (select 1 from public.profiles
                 where id = new.assignee_id and notify_task_assigned) then
    insert into public.notifications (user_id, workspace_id, type, title, entity_type, entity_id)
    values (new.assignee_id, new.workspace_id, 'task_assigned',
            'You were assigned: ' || new.title, 'task', new.id);
  end if;
  return new;
end;
$$;
create trigger tasks_notify_assigned
  after insert or update of assignee_id on public.tasks
  for each row execute function public.notify_task_assigned();

create or replace function public.notify_task_comment()
returns trigger language plpgsql security definer set search_path = public as $$
declare t public.tasks%rowtype; recipient uuid;
begin
  select * into t from public.tasks where id = new.task_id;
  for recipient in select distinct r from unnest(array[t.assignee_id, t.created_by]) as r loop
    if recipient is not null and recipient <> coalesce(new.author_id, '00000000-0000-0000-0000-000000000000'::uuid)
       and exists (select 1 from public.profiles where id = recipient and notify_task_comment) then
      insert into public.notifications (user_id, workspace_id, type, title, entity_type, entity_id)
      values (recipient, new.workspace_id, 'task_comment',
              'New comment on: ' || t.title, 'task', t.id);
    end if;
  end loop;
  return new;
end;
$$;
create trigger comments_notify
  after insert on public.task_comments
  for each row execute function public.notify_task_comment();

-- Table privileges for signed-in users (RLS still restricts rows).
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
