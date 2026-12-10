-- Single-conversation lookup used by the chat page and the session page.
create or replace function public.get_conversation(p_conversation_id uuid)
returns table (
  conversation_id uuid,
  other_user_id uuid,
  other_username text,
  other_display_name text,
  other_avatar_url text,
  other_is_online boolean,
  other_last_read_at timestamptz,
  session_id uuid,
  session_status text,
  topic_name text,
  can_message boolean,
  blocked boolean,
  other_active boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not private.is_conversation_member(p_conversation_id, v_uid) then
    raise exception 'conversation_not_found' using errcode = 'P0002';
  end if;
  return query
  select c.id,
         o.user_id,
         p.username,
         p.display_name,
         p.avatar_url,
         case when o.user_id is null then false else private.is_online(o.user_id) end,
         o.last_read_at,
         s.id,
         s.status,
         t.name,
         private.can_message(c.id, v_uid),
         case when o.user_id is null then false else private.is_blocked_pair(v_uid, o.user_id) end,
         case when o.user_id is null then false else private.is_active_user(o.user_id) end
  from public.conversations c
  left join public.conversation_members o on o.conversation_id = c.id and o.user_id <> v_uid
  left join public.profiles p on p.id = o.user_id
  left join public.sessions s on s.id = c.session_id
  left join public.topics t on t.id = s.topic_id
  where c.id = p_conversation_id;
end;
$$;

-- Members the caller has blocked (for the settings page).
create or replace function public.list_blocked_users()
returns table (user_id uuid, username text, display_name text, avatar_url text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select b.blocked_user_id, p.username, p.display_name, p.avatar_url, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_user_id
  where b.blocker_id = auth.uid()
  order by b.created_at desc;
$$;

revoke all on function public.get_conversation(uuid) from public, anon;
revoke all on function public.list_blocked_users() from public, anon;
grant execute on function public.get_conversation(uuid) to authenticated;
grant execute on function public.list_blocked_users() to authenticated;
