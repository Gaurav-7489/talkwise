-- Realtime: database change streams (RLS-filtered per subscriber) ------------
do $$
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    create publication supabase_realtime;
  end if;
end;
$$;

alter publication supabase_realtime add table
  public.messages,
  public.notifications,
  public.calls,
  public.conversation_members,
  public.match_requests,
  public.sessions,
  public.matching_queue;

-- Realtime: private broadcast/presence channels "conversation:<uuid>" used for
-- typing indicators and presence. Only active conversation members may join.

drop policy if exists "talkwise: members can receive conversation channel" on realtime.messages;
create policy "talkwise: members can receive conversation channel"
  on realtime.messages for select to authenticated
  using (private.realtime_conversation_allowed((select realtime.topic())));

drop policy if exists "talkwise: members can send on conversation channel" on realtime.messages;
create policy "talkwise: members can send on conversation channel"
  on realtime.messages for insert to authenticated
  with check (private.realtime_conversation_allowed((select realtime.topic())));

-- Storage: public avatar bucket, writes restricted to the owner's folder -------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "avatars: owner can upload" on storage.objects;
create policy "avatars: owner can upload"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.is_active_user((select auth.uid()))
  );

drop policy if exists "avatars: owner can update" on storage.objects;
create policy "avatars: owner can update"
  on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: owner can delete" on storage.objects;
create policy "avatars: owner can delete"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "avatars: owner can list" on storage.objects;
create policy "avatars: owner can list"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Scheduled maintenance (pg_cron). Skipped quietly where pg_cron is unavailable;
-- the app also runs maintenance opportunistically.
do $$
begin
  create extension if not exists pg_cron;
  perform cron.schedule('talkwise-maintenance', '* * * * *', 'select private.run_maintenance()');
exception
  when others then
    raise notice 'pg_cron not available, skipping schedule: %', sqlerrm;
end;
$$;
