-- NEXORA install verification — read-only, safe to run anytime.
-- Paste into Supabase SQL Editor and Run. Expected results:
--   tables 9 · rls_enabled 9 · policies 32 · triggers 11 · functions 12

select 'tables' as check_name, count(*)::text as result, '9' as expected
from pg_tables
where schemaname = 'public'
  and tablename in ('profiles','workspaces','workspace_members','invitations',
                    'projects','tasks','task_comments','notifications','activity_logs')

union all
select 'rls_enabled', count(*)::text, '9'
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  and c.relname in ('profiles','workspaces','workspace_members','invitations',
                    'projects','tasks','task_comments','notifications','activity_logs')

union all
select 'policies', count(*)::text, '32'
from pg_policies
where schemaname = 'public'

union all
select 'triggers', count(*)::text, '11'
from pg_trigger t
join pg_class c on c.oid = t.tgrelid
join pg_namespace n on n.oid = c.relnamespace
where not t.tgisinternal
  and ((n.nspname = 'public') or (n.nspname = 'auth' and c.relname = 'users'))

union all
select 'functions', count(*)::text, '12'
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('is_workspace_member','workspace_role','can_write_workspace',
                    'is_workspace_admin','set_updated_at','handle_new_user',
                    'handle_new_workspace','sync_task_completed_at',
                    'protect_last_owner','accept_invitation',
                    'notify_task_assigned','notify_task_comment');
