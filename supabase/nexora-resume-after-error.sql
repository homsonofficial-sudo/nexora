-- NEXORA resume snippet.
-- Run ONLY this if re-running the full file says tables/types already
-- exist (meaning the first attempt partially committed before the error).
-- It creates just the part that failed: the comment-notification
-- trigger function, its trigger, and the invitation grant.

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

drop trigger if exists comments_notify on public.task_comments;
create trigger comments_notify
  after insert on public.task_comments
  for each row execute function public.notify_task_comment();

grant execute on function public.accept_invitation(text) to authenticated;
