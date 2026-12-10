-- TalkWise business logic
--
-- Every state-changing operation that touches more than one user's data runs
-- here as a SECURITY DEFINER function with an empty search_path. Each function:
--   1. resolves the caller with auth.uid() (never trusts a passed-in user id),
--   2. checks account status, participation and block rules,
--   3. performs the change atomically (row locks where races matter),
--   4. writes notifications.
-- Errors are raised with short machine-readable messages that the app maps to
-- user-facing text (see src/lib/errors.ts).

-- ---------------------------------------------------------------------------
-- Internal helpers
-- ---------------------------------------------------------------------------
create or replace function private.require_active_user()
returns uuid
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
  if not private.is_active_user(v_uid) then
    raise exception 'account_suspended' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function private.require_admin()
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
begin
  if not private.is_admin(v_uid) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return v_uid;
end;
$$;

create or replace function private.skill_rank(p_level text)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case p_level when 'beginner' then 1 when 'intermediate' then 2 when 'advanced' then 3 else 0 end;
$$;

create or replace function private.is_online(p_user uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select p.last_seen_at > now() - interval '2 minutes'
           and coalesce(up.show_online_status, true)
    from public.profiles p
    left join public.user_preferences up on up.user_id = p.id
    where p.id = p_user
  ), false);
$$;

-- Inserts a notification unless the recipient switched that category off.
create or replace function private.notify(
  p_user uuid,
  p_type text,
  p_title text,
  p_content text default '',
  p_reference uuid default null,
  p_link text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_category text;
  v_enabled boolean;
begin
  if p_user is null then
    return;
  end if;

  v_category := case
    when p_type like 'request_%' then 'requests'
    when p_type like 'session_%' then 'sessions'
    when p_type = 'new_message' then 'messages'
    when p_type in ('incoming_call', 'missed_call') then 'calls'
    when p_type = 'match_available' then 'matches'
    when p_type like 'feedback_%' then 'feedback'
    else null
  end;

  if v_category is not null then
    select coalesce((notification_preferences ->> v_category)::boolean, true)
      into v_enabled
      from public.user_preferences
     where user_id = p_user;
    -- Incoming calls are always delivered: the call UI depends on them.
    if v_enabled is false and p_type <> 'incoming_call' then
      return;
    end if;
  end if;

  insert into public.notifications (user_id, type, title, content, reference_id, link)
  values (p_user, p_type, left(p_title, 140), left(coalesce(p_content, ''), 500), p_reference, p_link);
end;
$$;

create or replace function private.display_name_of(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select display_name from public.profiles where id = p_user), 'A TalkWise member');
$$;

create or replace function private.topic_name_of(p_topic uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select name from public.topics where id = p_topic), 'a topic');
$$;

-- ---------------------------------------------------------------------------
-- New auth user -> profile + preferences
-- ---------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_username text := lower(btrim(coalesce(new.raw_user_meta_data ->> 'username', '')));
begin
  if v_username !~ '^[a-z][a-z0-9_]{2,19}$' then
    raise exception 'invalid_username' using errcode = '22023';
  end if;

  insert into public.profiles (id, username, display_name)
  values (new.id, v_username, v_username);

  insert into public.user_preferences (user_id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Rate limiting (fixed window) for the auth adapter. service_role only.
-- ---------------------------------------------------------------------------
create or replace function public.hit_rate_limit(p_key text, p_max integer, p_window_seconds integer)
returns boolean -- true = allowed, false = limited
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_hits integer;
begin
  insert into private.rate_limits as rl (key, window_start, hits)
  values (p_key, now(), 1)
  on conflict (key) do update
    set hits = case
                 when rl.window_start < now() - make_interval(secs => p_window_seconds) then 1
                 else rl.hits + 1
               end,
        window_start = case
                 when rl.window_start < now() - make_interval(secs => p_window_seconds) then now()
                 else rl.window_start
               end
  returning hits into v_hits;

  -- Opportunistic cleanup of stale keys.
  if random() < 0.01 then
    delete from private.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_hits <= p_max;
end;
$$;

create or replace function public.reset_rate_limit(p_key text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from private.rate_limits where key = p_key;
$$;

-- ---------------------------------------------------------------------------
-- Maintenance: expiry, reminders and stale calls. Idempotent and cheap; run by
-- pg_cron when available and opportunistically from the app.
-- ---------------------------------------------------------------------------
create or replace function private.run_maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  -- Expire pending learning requests.
  for r in
    update public.match_requests
       set status = 'expired'
     where status = 'pending' and expires_at <= now()
    returning id, learner_id, topic_id
  loop
    perform private.notify(r.learner_id, 'request_expired', 'Learning request expired',
      'Your request for ' || private.topic_name_of(r.topic_id) || ' expired without a response.',
      r.id, '/requests?tab=sent');
  end loop;

  -- Expire queue entries.
  update public.matching_queue set status = 'expired'
   where status in ('waiting', 'matched') and expires_at <= now();

  -- Unanswered calls become missed after 45 seconds.
  for r in
    update public.calls
       set status = 'missed', ended_at = now()
     where status = 'ringing' and created_at <= now() - interval '45 seconds'
    returning id, session_id, caller_id, callee_id, call_type
  loop
    perform private.notify(r.callee_id, 'missed_call', 'Missed ' || r.call_type || ' call',
      private.display_name_of(r.caller_id) || ' tried to call you.', r.session_id, '/sessions/' || r.session_id);
  end loop;

  -- Accepted calls that were never ended (e.g. both browsers crashed).
  update public.calls set status = 'ended', ended_at = now()
   where status = 'accepted' and answered_at <= now() - interval '6 hours';

  -- Upcoming-session reminders (30 minutes ahead).
  for r in
    update public.sessions
       set reminder_sent_at = now()
     where status = 'scheduled'
       and reminder_sent_at is null
       and scheduled_at > now()
       and scheduled_at <= now() + interval '30 minutes'
    returning id, learner_id, helper_id, topic_id, scheduled_at
  loop
    perform private.notify(r.learner_id, 'session_upcoming', 'Session starting soon',
      private.topic_name_of(r.topic_id) || ' starts at ' || to_char(r.scheduled_at at time zone 'UTC', 'HH24:MI') || ' UTC.',
      r.id, '/sessions/' || r.id);
    perform private.notify(r.helper_id, 'session_upcoming', 'Session starting soon',
      private.topic_name_of(r.topic_id) || ' starts at ' || to_char(r.scheduled_at at time zone 'UTC', 'HH24:MI') || ' UTC.',
      r.id, '/sessions/' || r.id);
  end loop;

  -- Scheduled sessions nobody started within 12 hours become no-shows.
  update public.sessions set status = 'no_show'
   where status = 'scheduled' and scheduled_at <= now() - interval '12 hours';
end;
$$;

create or replace function public.run_maintenance()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  perform private.run_maintenance();
end;
$$;

-- ---------------------------------------------------------------------------
-- Presence heartbeat
-- ---------------------------------------------------------------------------
create or replace function public.touch_last_seen()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return;
  end if;
  update public.profiles
     set last_seen_at = now()
   where id = v_uid
     and account_status = 'active'
     and (last_seen_at is null or last_seen_at < now() - interval '30 seconds');
end;
$$;

create or replace function public.get_online_status(p_user_ids uuid[])
returns table (user_id uuid, is_online boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select u.id, private.is_online(u.id)
  from unnest(coalesce(p_user_ids[1:200], '{}')) as u(id)
  where auth.uid() is not null;
$$;

-- ---------------------------------------------------------------------------
-- Matching queue processing: a helper became eligible -> notify waiting learners
-- (oldest first, at most three per event to spread demand fairly).
-- ---------------------------------------------------------------------------
create or replace function private.process_queue_for_helper(p_helper uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
  v_count integer := 0;
begin
  if not exists (
    select 1 from public.profiles p
    join public.user_preferences up on up.user_id = p.id
    where p.id = p_helper and p.account_status = 'active' and p.onboarding_completed
      and p.availability = 'available' and up.discoverable
  ) then
    return 0;
  end if;

  if exists (select 1 from public.sessions s where s.helper_id = p_helper and s.status = 'active') then
    return 0;
  end if;

  for r in
    select q.id, q.user_id, q.topic_id
    from public.matching_queue q
    join public.user_topics ut
      on ut.topic_id = q.topic_id and ut.user_id = p_helper and ut.relationship_type = 'teach'
    join public.profiles learner on learner.id = q.user_id and learner.account_status = 'active'
    where q.status = 'waiting'
      and q.expires_at > now()
      and q.user_id <> p_helper
      and not private.is_blocked_pair(q.user_id, p_helper)
      and (
        coalesce(q.preferences ->> 'language', '') = ''
        or exists (
          select 1 from public.user_preferences hp
          where hp.user_id = p_helper and (q.preferences ->> 'language') = any (hp.languages)
        )
      )
      and private.skill_rank(ut.skill_level) >= private.skill_rank(coalesce(q.preferences ->> 'skill_level', 'beginner'))
    order by q.created_at
    limit 3
    for update of q skip locked
  loop
    update public.matching_queue
       set status = 'matched', matched_helper_id = p_helper, matched_at = now()
     where id = r.id;
    perform private.notify(r.user_id, 'match_available', 'A helper is available',
      private.display_name_of(p_helper) || ' can help with ' || private.topic_name_of(r.topic_id) || ' now.',
      r.id, '/match?queue=' || r.id);
    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

create or replace function private.on_profile_eligibility_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.availability = 'available' and new.onboarding_completed and new.account_status = 'active'
     and (old.availability is distinct from new.availability
          or old.onboarding_completed is distinct from new.onboarding_completed
          or old.account_status is distinct from new.account_status) then
    perform private.process_queue_for_helper(new.id);
  end if;
  return new;
end;
$$;

create trigger profiles_queue_check
after update of availability, onboarding_completed, account_status on public.profiles
for each row execute function private.on_profile_eligibility_change();

create or replace function private.on_teach_topic_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.relationship_type = 'teach' then
    perform private.process_queue_for_helper(new.user_id);
  end if;
  return new;
end;
$$;

create trigger user_topics_queue_check
after insert or update of skill_level on public.user_topics
for each row execute function private.on_teach_topic_added();

-- ---------------------------------------------------------------------------
-- Discovery
-- ---------------------------------------------------------------------------
create or replace function public.discover_helpers(
  p_search text default null,
  p_category text default null,
  p_topic_id uuid default null,
  p_skill_level text default null,
  p_language text default null,
  p_available_only boolean default false,
  p_online_only boolean default false,
  p_min_rating numeric default null,
  p_sort text default 'relevance',
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  username text,
  display_name text,
  avatar_url text,
  bio text,
  availability text,
  is_online boolean,
  rating_avg numeric,
  rating_count integer,
  helped_sessions_count integer,
  languages text[],
  teach_topics jsonb,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  return query
  with candidates as (
    select p.id, p.username, p.display_name, p.avatar_url, p.bio, p.availability,
           private.is_online(p.id) as online,
           p.rating_avg, p.rating_count, p.helped_sessions_count, p.last_seen_at,
           coalesce(up.languages, '{}') as langs
    from public.profiles p
    join public.user_preferences up on up.user_id = p.id
    where p.id <> v_uid
      and p.account_status = 'active'
      and p.onboarding_completed
      and up.discoverable
      and not private.is_blocked_pair(v_uid, p.id)
      and exists (select 1 from public.user_topics t where t.user_id = p.id and t.relationship_type = 'teach')
  ),
  topic_match as (
    select c.*,
      (
        select jsonb_agg(jsonb_build_object(
                 'topic_id', t.id, 'name', t.name, 'slug', t.slug, 'category', t.category,
                 'skill_level', ut.skill_level) order by t.name)
        from public.user_topics ut
        join public.topics t on t.id = ut.topic_id and t.is_active
        where ut.user_id = c.id and ut.relationship_type = 'teach'
      ) as topics_json,
      exists (
        select 1
        from public.user_topics ut
        join public.topics t on t.id = ut.topic_id and t.is_active
        where ut.user_id = c.id and ut.relationship_type = 'teach'
          and (p_topic_id is null or t.id = p_topic_id)
          and (p_category is null or t.category = p_category)
          and (p_skill_level is null or private.skill_rank(ut.skill_level) >= private.skill_rank(p_skill_level))
          and (v_search is null
               or t.name ilike '%' || v_search || '%'
               or c.display_name ilike '%' || v_search || '%'
               or c.username ilike '%' || v_search || '%')
      ) as topic_ok
    from candidates c
  )
  select tm.id, tm.username, tm.display_name, tm.avatar_url, tm.bio, tm.availability, tm.online,
         tm.rating_avg, tm.rating_count, tm.helped_sessions_count, tm.langs,
         coalesce(tm.topics_json, '[]'::jsonb),
         count(*) over ()
  from topic_match tm
  where tm.topic_ok
    and (p_language is null or p_language = any (tm.langs))
    and (not p_available_only or tm.availability = 'available')
    and (not p_online_only or tm.online)
    and (p_min_rating is null or coalesce(tm.rating_avg, 0) >= p_min_rating)
  order by
    case when p_sort = 'rating' then coalesce(tm.rating_avg, 0) end desc nulls last,
    case when p_sort = 'sessions' then tm.helped_sessions_count end desc nulls last,
    (tm.availability = 'available') desc,
    tm.online desc,
    coalesce(tm.rating_avg, 0) desc,
    tm.helped_sessions_count desc,
    tm.last_seen_at desc nulls last,
    tm.id
  limit least(greatest(coalesce(p_limit, 24), 1), 50)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

-- ---------------------------------------------------------------------------
-- Smart matching: transparent rule-based score (max 100)
--   topic match is a hard requirement
--   availability          20  (hard requirement for immediate sessions)
--   skill compatibility   20  helper level above learner 20, equal 12, below 0
--   language              15  shares the learner's preferred language
--   rating                20  (avg/5)*20; new helpers get a neutral 12
--   recent activity       15  online 15, <24h 10, <7d 5
--   fair distribution    -10  -2 per pending incoming request, -1 per request in last 24h
-- ---------------------------------------------------------------------------
create or replace function public.find_matches(
  p_topic_id uuid,
  p_skill_level text default 'beginner',
  p_language text default null,
  p_method text default 'chat',
  p_immediate boolean default true,
  p_limit integer default 10
)
returns table (
  helper_id uuid,
  username text,
  display_name text,
  avatar_url text,
  bio text,
  skill_level text,
  availability text,
  is_online boolean,
  rating_avg numeric,
  rating_count integer,
  helped_sessions_count integer,
  languages text[],
  score integer,
  breakdown jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_lang text := nullif(btrim(coalesce(p_language, '')), '');
begin
  if p_method not in ('chat', 'voice', 'video') then
    raise exception 'invalid_method' using errcode = '22023';
  end if;

  return query
  with base as (
    select p.id, p.username, p.display_name, p.avatar_url, p.bio, p.availability,
           p.rating_avg, p.rating_count, p.helped_sessions_count, p.last_seen_at,
           ut.skill_level as lvl,
           coalesce(up.languages, '{}') as langs,
           private.is_online(p.id) as online,
           (select count(*) from public.match_requests mr where mr.helper_id = p.id and mr.status = 'pending') as pending_in,
           (select count(*) from public.match_requests mr where mr.helper_id = p.id and mr.created_at > now() - interval '24 hours') as recent_in
    from public.user_topics ut
    join public.profiles p on p.id = ut.user_id
    join public.user_preferences up on up.user_id = p.id
    join public.topics t on t.id = ut.topic_id and t.is_active
    where ut.topic_id = p_topic_id
      and ut.relationship_type = 'teach'
      and p.id <> v_uid
      and p.account_status = 'active'
      and p.onboarding_completed
      and up.discoverable
      and not private.is_blocked_pair(v_uid, p.id)
      and (not p_immediate or p.availability = 'available')
      and (not p_immediate or not exists (
        select 1 from public.sessions s
        where s.status = 'active' and (s.helper_id = p.id or s.learner_id = p.id)
      ))
  ),
  scored as (
    select b.*,
      case when b.availability = 'available' then 20 else 0 end as s_avail,
      case
        when private.skill_rank(b.lvl) > private.skill_rank(p_skill_level) then 20
        when private.skill_rank(b.lvl) = private.skill_rank(p_skill_level) then 12
        else 0
      end as s_skill,
      case when v_lang is not null and v_lang = any (b.langs) then 15 else 0 end as s_lang,
      case when b.rating_count = 0 or b.rating_avg is null then 12
           else round((b.rating_avg / 5.0) * 20)::int end as s_rating,
      case
        when b.online then 15
        when b.last_seen_at > now() - interval '24 hours' then 10
        when b.last_seen_at > now() - interval '7 days' then 5
        else 0
      end as s_activity,
      -least(10, (b.pending_in * 2 + b.recent_in)::int) as s_fair
    from base b
  )
  select s.id, s.username, s.display_name, s.avatar_url, s.bio, s.lvl, s.availability, s.online,
         s.rating_avg, s.rating_count, s.helped_sessions_count, s.langs,
         greatest(0, s.s_avail + s.s_skill + s.s_lang + s.s_rating + s.s_activity + s.s_fair)::int,
         jsonb_build_object(
           'availability', s.s_avail, 'skill', s.s_skill, 'language', s.s_lang,
           'rating', s.s_rating, 'activity', s.s_activity, 'fairness', s.s_fair)
  from scored s
  order by 13 desc, s.pending_in asc, s.id
  limit least(greatest(coalesce(p_limit, 10), 1), 25);
end;
$$;

create or replace function public.join_matching_queue(
  p_topic_id uuid,
  p_skill_level text default 'beginner',
  p_language text default null,
  p_method text default 'chat',
  p_timing text default 'immediate'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_id uuid;
  r record;
begin
  if not exists (select 1 from public.topics where id = p_topic_id and is_active) then
    raise exception 'topic_not_found' using errcode = 'P0002';
  end if;
  if p_skill_level not in ('beginner', 'intermediate', 'advanced')
     or p_method not in ('chat', 'voice', 'video')
     or p_timing not in ('immediate', 'scheduled') then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  select id into v_id from public.matching_queue
   where user_id = v_uid and topic_id = p_topic_id and status = 'waiting';
  if v_id is not null then
    return v_id;
  end if;

  insert into public.matching_queue (user_id, topic_id, preferences)
  values (v_uid, p_topic_id, jsonb_build_object(
    'skill_level', p_skill_level,
    'language', coalesce(nullif(btrim(coalesce(p_language, '')), ''), ''),
    'communication_method', p_method,
    'timing', p_timing))
  returning id into v_id;

  -- If someone eligible is already free, match straight away.
  for r in
    select ut.user_id from public.user_topics ut
    join public.profiles p on p.id = ut.user_id
    where ut.topic_id = p_topic_id and ut.relationship_type = 'teach'
      and p.availability = 'available' and p.id <> v_uid
    order by p.last_seen_at desc nulls last
    limit 20
  loop
    perform private.process_queue_for_helper(r.user_id);
    exit when (select status from public.matching_queue where id = v_id) = 'matched';
  end loop;

  return v_id;
end;
$$;

create or replace function public.leave_matching_queue(p_queue_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
begin
  update public.matching_queue set status = 'cancelled'
   where id = p_queue_id and user_id = v_uid and status in ('waiting', 'matched');
end;
$$;

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create or replace function public.get_profile(p_username text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_profile public.profiles;
  v_prefs public.user_preferences;
begin
  select * into v_profile from public.profiles where username = lower(btrim(p_username));
  if not found then
    return null;
  end if;

  -- Users who blocked the viewer are invisible to them.
  if exists (select 1 from public.blocks where blocker_id = v_profile.id and blocked_user_id = v_uid) then
    return null;
  end if;
  -- Suspended profiles are only visible to themselves and admins.
  if v_profile.account_status <> 'active' and v_profile.id <> v_uid and not private.is_admin(v_uid) then
    return null;
  end if;

  select * into v_prefs from public.user_preferences where user_id = v_profile.id;

  return jsonb_build_object(
    'id', v_profile.id,
    'username', v_profile.username,
    'display_name', v_profile.display_name,
    'avatar_url', v_profile.avatar_url,
    'bio', v_profile.bio,
    'role', v_profile.role,
    'availability', v_profile.availability,
    'account_status', v_profile.account_status,
    'onboarding_completed', v_profile.onboarding_completed,
    'is_online', private.is_online(v_profile.id),
    'rating_avg', v_profile.rating_avg,
    'rating_count', v_profile.rating_count,
    'helped_sessions_count', v_profile.helped_sessions_count,
    'learned_sessions_count', (select count(*) from public.sessions s where s.learner_id = v_profile.id and s.status = 'completed'),
    'languages', coalesce(v_prefs.languages, '{}'),
    'created_at', v_profile.created_at,
    'is_self', v_profile.id = v_uid,
    'blocked_by_me', exists (select 1 from public.blocks where blocker_id = v_uid and blocked_user_id = v_profile.id),
    'topics', coalesce((
      select jsonb_agg(jsonb_build_object(
        'topic_id', t.id, 'name', t.name, 'slug', t.slug, 'category', t.category,
        'relationship_type', ut.relationship_type, 'skill_level', ut.skill_level) order by t.name)
      from public.user_topics ut join public.topics t on t.id = ut.topic_id
      where ut.user_id = v_profile.id and t.is_active
    ), '[]'::jsonb),
    'recent_feedback', coalesce((
      select jsonb_agg(f order by f.created_at desc)
      from (
        select fb.rating, fb.comment, fb.created_at, t.name as topic_name
        from public.feedback fb
        join public.sessions s on s.id = fb.session_id
        join public.topics t on t.id = s.topic_id
        where fb.reviewed_user_id = v_profile.id and s.helper_id = v_profile.id and fb.comment <> ''
        order by fb.created_at desc
        limit 5
      ) f
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.complete_onboarding()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
begin
  if not exists (select 1 from public.user_topics where user_id = v_uid) then
    raise exception 'onboarding_topics_required' using errcode = '22023';
  end if;
  update public.profiles set onboarding_completed = true where id = v_uid;
end;
$$;

-- ---------------------------------------------------------------------------
-- Learning requests
-- ---------------------------------------------------------------------------
create or replace function public.create_match_request(
  p_helper_id uuid,
  p_topic_id uuid,
  p_learning_objective text,
  p_communication_method text default 'chat',
  p_requested_time timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_helper public.profiles;
  v_id uuid;
  v_expires timestamptz;
begin
  if p_helper_id = v_uid then
    raise exception 'cannot_request_self' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = v_uid and onboarding_completed) then
    raise exception 'onboarding_required' using errcode = '42501';
  end if;
  if p_communication_method not in ('chat', 'voice', 'video') then
    raise exception 'invalid_method' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_learning_objective, ''))) not between 5 and 500 then
    raise exception 'invalid_objective' using errcode = '22023';
  end if;
  if p_requested_time is not null
     and (p_requested_time < now() + interval '5 minutes' or p_requested_time > now() + interval '60 days') then
    raise exception 'invalid_requested_time' using errcode = '22023';
  end if;

  select * into v_helper from public.profiles where id = p_helper_id;
  if not found or v_helper.account_status <> 'active' or not v_helper.onboarding_completed then
    raise exception 'helper_not_found' using errcode = 'P0002';
  end if;
  if private.is_blocked_pair(v_uid, p_helper_id) then
    raise exception 'blocked' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.user_topics ut join public.topics t on t.id = ut.topic_id
    where ut.user_id = p_helper_id and ut.topic_id = p_topic_id and ut.relationship_type = 'teach' and t.is_active
  ) then
    raise exception 'helper_does_not_teach_topic' using errcode = '22023';
  end if;
  if p_requested_time is null and v_helper.availability <> 'available' then
    raise exception 'helper_unavailable' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.match_requests
    where learner_id = v_uid and helper_id = p_helper_id and topic_id = p_topic_id and status = 'pending'
  ) then
    raise exception 'duplicate_request' using errcode = '23505';
  end if;
  if (select count(*) from public.match_requests where learner_id = v_uid and status = 'pending') >= 10 then
    raise exception 'too_many_pending_requests' using errcode = '54000';
  end if;

  v_expires := case
    when p_requested_time is null then now() + interval '24 hours'
    else p_requested_time
  end;

  insert into public.match_requests (
    learner_id, helper_id, topic_id, learning_objective, communication_method, requested_time, expires_at)
  values (v_uid, p_helper_id, p_topic_id, btrim(p_learning_objective), p_communication_method, p_requested_time, v_expires)
  returning id into v_id;

  -- The learner found someone: close their open queue entry for this topic.
  update public.matching_queue
     set status = 'matched', matched_helper_id = p_helper_id, matched_at = coalesce(matched_at, now())
   where user_id = v_uid and topic_id = p_topic_id and status = 'waiting';

  perform private.notify(p_helper_id, 'request_received', 'New learning request',
    private.display_name_of(v_uid) || ' wants help with ' || private.topic_name_of(p_topic_id) || '.',
    v_id, '/requests?tab=received');

  return v_id;
exception
  when unique_violation then
    raise exception 'duplicate_request' using errcode = '23505';
end;
$$;

create or replace function private.get_or_create_conversation(p_a uuid, p_b uuid, p_session uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := least(p_a::text, p_b::text) || ':' || greatest(p_a::text, p_b::text);
  v_id uuid;
begin
  insert into public.conversations (pair_key, session_id)
  values (v_key, p_session)
  on conflict (pair_key) do update set session_id = excluded.session_id
  returning id into v_id;

  insert into public.conversation_members (conversation_id, user_id)
  values (v_id, p_a), (v_id, p_b)
  on conflict (conversation_id, user_id) do nothing;

  return v_id;
end;
$$;

create or replace function public.respond_to_request(p_request_id uuid, p_accept boolean)
returns uuid -- session id when accepted
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_req public.match_requests;
  v_session uuid;
  v_conversation uuid;
  v_when timestamptz;
  r record;
begin
  -- Row lock serialises concurrent accept/reject/cancel on the same request.
  select * into v_req from public.match_requests where id = p_request_id for update;
  if not found or v_req.helper_id <> v_uid then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = '55000';
  end if;
  if v_req.expires_at <= now() then
    update public.match_requests set status = 'expired' where id = v_req.id;
    raise exception 'request_expired' using errcode = '55000';
  end if;

  if not p_accept then
    update public.match_requests set status = 'rejected', responded_at = now() where id = v_req.id;
    perform private.notify(v_req.learner_id, 'request_rejected', 'Request declined',
      private.display_name_of(v_uid) || ' could not take your ' || private.topic_name_of(v_req.topic_id) || ' request.',
      v_req.id, '/requests?tab=sent');
    return null;
  end if;

  if not private.is_active_user(v_req.learner_id) or private.is_blocked_pair(v_req.learner_id, v_uid) then
    update public.match_requests set status = 'cancelled', responded_at = now() where id = v_req.id;
    raise exception 'request_no_longer_valid' using errcode = '55000';
  end if;

  v_when := coalesce(v_req.requested_time, now());

  if v_req.requested_time is null then
    if exists (
      select 1 from public.sessions s
      where s.status = 'active' and (s.helper_id in (v_uid, v_req.learner_id) or s.learner_id in (v_uid, v_req.learner_id))
    ) then
      raise exception 'participant_busy' using errcode = '55000';
    end if;
  else
    if exists (
      select 1 from public.sessions s
      where s.status in ('scheduled', 'active')
        and (s.helper_id in (v_uid, v_req.learner_id) or s.learner_id in (v_uid, v_req.learner_id))
        and s.scheduled_at > v_when - interval '59 minutes'
        and s.scheduled_at < v_when + interval '59 minutes'
    ) then
      raise exception 'schedule_conflict' using errcode = '55000';
    end if;
  end if;

  insert into public.sessions (
    request_id, learner_id, helper_id, topic_id, learning_objective, communication_method, scheduled_at)
  values (
    v_req.id, v_req.learner_id, v_uid, v_req.topic_id, v_req.learning_objective, v_req.communication_method, v_when)
  returning id into v_session;

  v_conversation := private.get_or_create_conversation(v_req.learner_id, v_uid, v_session);
  update public.sessions set conversation_id = v_conversation where id = v_session;

  update public.match_requests set status = 'accepted', responded_at = now() where id = v_req.id;

  perform private.notify(v_req.learner_id, 'request_accepted', 'Request accepted',
    private.display_name_of(v_uid) || ' accepted your ' || private.topic_name_of(v_req.topic_id) || ' request.',
    v_session, '/sessions/' || v_session);

  -- The learner's other pending requests for the same topic are no longer needed.
  for r in
    update public.match_requests
       set status = 'cancelled', responded_at = now()
     where learner_id = v_req.learner_id and topic_id = v_req.topic_id and status = 'pending' and id <> v_req.id
    returning id, helper_id
  loop
    perform private.notify(r.helper_id, 'request_cancelled', 'Request withdrawn',
      private.display_name_of(v_req.learner_id) || ' found a helper for ' || private.topic_name_of(v_req.topic_id) || '.',
      r.id, '/requests?tab=received');
  end loop;

  return v_session;
end;
$$;

create or replace function public.cancel_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_req public.match_requests;
begin
  select * into v_req from public.match_requests where id = p_request_id for update;
  if not found or v_req.learner_id <> v_uid then
    raise exception 'request_not_found' using errcode = 'P0002';
  end if;
  if v_req.status <> 'pending' then
    raise exception 'request_not_pending' using errcode = '55000';
  end if;
  update public.match_requests set status = 'cancelled', responded_at = now() where id = v_req.id;
  perform private.notify(v_req.helper_id, 'request_cancelled', 'Request cancelled',
    private.display_name_of(v_uid) || ' cancelled their ' || private.topic_name_of(v_req.topic_id) || ' request.',
    v_req.id, '/requests?tab=received');
end;
$$;

-- ---------------------------------------------------------------------------
-- Session lifecycle
-- ---------------------------------------------------------------------------
create or replace function private.lock_participant_session(p_session uuid, p_uid uuid)
returns public.sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_s public.sessions;
begin
  select * into v_s from public.sessions where id = p_session for update;
  if not found or (v_s.learner_id is distinct from p_uid and v_s.helper_id is distinct from p_uid) then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  return v_s;
end;
$$;

create or replace function private.other_participant(p_s public.sessions, p_uid uuid)
returns uuid
language sql
immutable
set search_path = ''
as $$
  select case when p_s.learner_id = p_uid then p_s.helper_id else p_s.learner_id end;
$$;

create or replace function public.start_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
  v_other uuid := private.other_participant(v_s, v_uid);
begin
  if v_s.status = 'active' then
    return;
  end if;
  if v_s.status <> 'scheduled' then
    raise exception 'session_not_startable' using errcode = '55000';
  end if;
  if v_other is null or not private.is_active_user(v_other) or private.is_blocked_pair(v_uid, v_other) then
    raise exception 'session_not_startable' using errcode = '55000';
  end if;
  if v_s.scheduled_at > now() + interval '15 minutes' then
    raise exception 'session_too_early' using errcode = '55000';
  end if;
  if exists (
    select 1 from public.sessions s
    where s.status = 'active' and s.id <> v_s.id
      and (s.helper_id in (v_s.helper_id, v_s.learner_id) or s.learner_id in (v_s.helper_id, v_s.learner_id))
  ) then
    raise exception 'participant_busy' using errcode = '55000';
  end if;

  update public.sessions set status = 'active', started_at = now() where id = v_s.id;
  perform private.notify(v_other, 'session_started', 'Session started',
    private.display_name_of(v_uid) || ' started your ' || private.topic_name_of(v_s.topic_id) || ' session.',
    v_s.id, '/sessions/' || v_s.id);
end;
$$;

create or replace function private.end_live_calls(p_session uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.calls
     set status = case when status = 'ringing' then 'cancelled' else 'ended' end,
         ended_at = now()
   where session_id = p_session and status in ('ringing', 'accepted');
$$;

create or replace function public.complete_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
begin
  if v_s.status = 'completed' then
    return;
  end if;
  if v_s.status <> 'active' then
    raise exception 'session_not_active' using errcode = '55000';
  end if;

  update public.sessions set status = 'completed', ended_at = now() where id = v_s.id;
  perform private.end_live_calls(v_s.id);

  if v_s.helper_id is not null then
    update public.profiles
       set helped_sessions_count = (
         select count(*) from public.sessions where helper_id = v_s.helper_id and status = 'completed')
     where id = v_s.helper_id;
  end if;

  perform private.notify(v_s.learner_id, 'feedback_reminder', 'Session completed - leave feedback',
    'How was your ' || private.topic_name_of(v_s.topic_id) || ' session with ' || private.display_name_of(v_s.helper_id) || '?',
    v_s.id, '/sessions/' || v_s.id || '?feedback=1');
  perform private.notify(v_s.helper_id, 'feedback_reminder', 'Session completed - leave feedback',
    'How was your ' || private.topic_name_of(v_s.topic_id) || ' session with ' || private.display_name_of(v_s.learner_id) || '?',
    v_s.id, '/sessions/' || v_s.id || '?feedback=1');

  -- The helper is free again; check the waiting queue.
  if v_s.helper_id is not null then
    perform private.process_queue_for_helper(v_s.helper_id);
  end if;
end;
$$;

create or replace function public.cancel_session(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
begin
  if v_s.status <> 'scheduled' then
    raise exception 'session_not_cancellable' using errcode = '55000';
  end if;
  update public.sessions set status = 'cancelled' where id = v_s.id;
  perform private.end_live_calls(v_s.id);
  perform private.notify(private.other_participant(v_s, v_uid), 'session_cancelled', 'Session cancelled',
    private.display_name_of(v_uid) || ' cancelled the ' || private.topic_name_of(v_s.topic_id) || ' session.',
    v_s.id, '/sessions/' || v_s.id);
end;
$$;

create or replace function public.mark_session_no_show(p_session_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
begin
  if v_s.status <> 'scheduled' then
    raise exception 'session_not_cancellable' using errcode = '55000';
  end if;
  if v_s.scheduled_at > now() - interval '10 minutes' then
    raise exception 'session_too_early' using errcode = '55000';
  end if;
  update public.sessions set status = 'no_show' where id = v_s.id;
  perform private.notify(private.other_participant(v_s, v_uid), 'session_cancelled', 'Session marked as no-show',
    'The ' || private.topic_name_of(v_s.topic_id) || ' session did not take place.',
    v_s.id, '/sessions/' || v_s.id);
end;
$$;

create or replace function public.update_session_notes(p_session_id uuid, p_notes text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
begin
  if v_s.status in ('cancelled', 'no_show') then
    raise exception 'session_closed' using errcode = '55000';
  end if;
  if char_length(coalesce(p_notes, '')) > 5000 then
    raise exception 'notes_too_long' using errcode = '22023';
  end if;
  update public.sessions set notes = coalesce(p_notes, '') where id = v_s.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Feedback
-- ---------------------------------------------------------------------------
create or replace function public.submit_feedback(
  p_session_id uuid,
  p_rating integer,
  p_helpfulness integer,
  p_communication_quality integer,
  p_comment text default ''
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions;
  v_reviewed uuid;
  v_id uuid;
begin
  select * into v_s from public.sessions where id = p_session_id;
  if not found or (v_s.learner_id is distinct from v_uid and v_s.helper_id is distinct from v_uid) then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  if v_s.status <> 'completed' then
    raise exception 'session_not_completed' using errcode = '55000';
  end if;
  v_reviewed := private.other_participant(v_s, v_uid);
  if v_reviewed is null or v_reviewed = v_uid then
    raise exception 'invalid_feedback_target' using errcode = '22023';
  end if;
  if p_rating not between 1 and 5 or p_helpfulness not between 1 and 5 or p_communication_quality not between 1 and 5 then
    raise exception 'invalid_rating' using errcode = '22023';
  end if;
  if char_length(coalesce(p_comment, '')) > 1000 then
    raise exception 'comment_too_long' using errcode = '22023';
  end if;

  insert into public.feedback (session_id, reviewer_id, reviewed_user_id, rating, helpfulness, communication_quality, comment)
  values (v_s.id, v_uid, v_reviewed, p_rating, p_helpfulness, p_communication_quality, btrim(coalesce(p_comment, '')))
  returning id into v_id;

  -- Profile rating = average of ratings received as a helper.
  update public.profiles p
     set rating_avg = agg.avg_rating, rating_count = agg.cnt
    from (
      select round(avg(f.rating)::numeric, 2) as avg_rating, count(*)::int as cnt
      from public.feedback f
      join public.sessions s on s.id = f.session_id
      where f.reviewed_user_id = v_reviewed and s.helper_id = v_reviewed
    ) agg
   where p.id = v_reviewed;

  perform private.notify(v_reviewed, 'feedback_received', 'New feedback received',
    private.display_name_of(v_uid) || ' left feedback on your ' || private.topic_name_of(v_s.topic_id) || ' session.',
    v_s.id, '/sessions/' || v_s.id);

  return v_id;
exception
  when unique_violation then
    raise exception 'duplicate_feedback' using errcode = '23505';
end;
$$;

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create or replace function private.on_message_inserted()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  update public.conversation_members set last_read_at = new.created_at
   where conversation_id = new.conversation_id and user_id = new.sender_id;

  for r in
    select cm.user_id from public.conversation_members cm
    where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id
  loop
    -- One unread "new message" notification per conversation at a time.
    if not exists (
      select 1 from public.notifications n
      where n.user_id = r.user_id and n.type = 'new_message'
        and n.reference_id = new.conversation_id and not n.is_read
    ) then
      perform private.notify(r.user_id, 'new_message', 'New message from ' || private.display_name_of(new.sender_id),
        left(new.content, 120), new.conversation_id, '/messages/' || new.conversation_id);
    end if;
  end loop;
  return new;
end;
$$;

create trigger messages_after_insert
after insert on public.messages
for each row execute function private.on_message_inserted();

create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not private.is_conversation_member(p_conversation_id, v_uid) then
    raise exception 'conversation_not_found' using errcode = 'P0002';
  end if;
  update public.conversation_members set last_read_at = now()
   where conversation_id = p_conversation_id and user_id = v_uid;
  update public.notifications set is_read = true
   where user_id = v_uid and type = 'new_message' and reference_id = p_conversation_id and not is_read;
end;
$$;

create or replace function public.list_conversations(p_search text default null)
returns table (
  conversation_id uuid,
  other_user_id uuid,
  other_username text,
  other_display_name text,
  other_avatar_url text,
  other_is_online boolean,
  last_message text,
  last_message_sender_id uuid,
  last_message_at timestamptz,
  unread_count bigint,
  other_last_read_at timestamptz,
  session_id uuid,
  session_status text,
  topic_name text,
  can_message boolean
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return query
  select c.id,
         o.user_id,
         p.username,
         p.display_name,
         p.avatar_url,
         private.is_online(o.user_id),
         lm.content,
         lm.sender_id,
         coalesce(c.last_message_at, c.created_at),
         (select count(*) from public.messages m
           where m.conversation_id = c.id and m.created_at > me.last_read_at
             and m.sender_id is distinct from v_uid),
         o.last_read_at,
         s.id,
         s.status,
         t.name,
         private.can_message(c.id, v_uid)
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  left join public.conversation_members o on o.conversation_id = c.id and o.user_id <> v_uid
  left join public.profiles p on p.id = o.user_id
  left join public.sessions s on s.id = c.session_id
  left join public.topics t on t.id = s.topic_id
  left join lateral (
    select m.content, m.sender_id from public.messages m
    where m.conversation_id = c.id order by m.created_at desc, m.id desc limit 1
  ) lm on true
  where me.user_id = v_uid
    and (v_search is null
         or p.display_name ilike '%' || v_search || '%'
         or p.username ilike '%' || v_search || '%'
         or t.name ilike '%' || v_search || '%')
  order by coalesce(c.last_message_at, c.created_at) desc;
end;
$$;

-- ---------------------------------------------------------------------------
-- Calls (signalling only; media runs on LiveKit)
-- ---------------------------------------------------------------------------
create or replace function public.start_call(p_session_id uuid, p_call_type text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_s public.sessions := private.lock_participant_session(p_session_id, v_uid);
  v_other uuid := private.other_participant(v_s, v_uid);
  v_id uuid;
begin
  if p_call_type not in ('voice', 'video') then
    raise exception 'invalid_call_type' using errcode = '22023';
  end if;
  if v_other is null or not private.is_active_user(v_other) or private.is_blocked_pair(v_uid, v_other) then
    raise exception 'call_not_allowed' using errcode = '42501';
  end if;
  if v_s.status = 'scheduled' then
    perform public.start_session(v_s.id);
  elsif v_s.status <> 'active' then
    raise exception 'session_not_active' using errcode = '55000';
  end if;

  perform private.run_maintenance();

  insert into public.calls (session_id, caller_id, callee_id, call_type)
  values (v_s.id, v_uid, v_other, p_call_type)
  returning id into v_id;

  perform private.notify(v_other, 'incoming_call', 'Incoming ' || p_call_type || ' call',
    private.display_name_of(v_uid) || ' is calling you.', v_id, '/sessions/' || v_s.id || '?call=' || v_id);
  return v_id;
exception
  when unique_violation then
    raise exception 'call_in_progress' using errcode = '55000';
end;
$$;

create or replace function public.respond_to_call(p_call_id uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_call public.calls;
begin
  select * into v_call from public.calls where id = p_call_id for update;
  if not found or v_call.callee_id <> v_uid then
    raise exception 'call_not_found' using errcode = 'P0002';
  end if;
  if v_call.status <> 'ringing' then
    raise exception 'call_not_ringing' using errcode = '55000';
  end if;
  if v_call.created_at <= now() - interval '45 seconds' then
    update public.calls set status = 'missed', ended_at = now() where id = v_call.id;
    raise exception 'call_not_ringing' using errcode = '55000';
  end if;
  if p_accept and private.is_blocked_pair(v_call.caller_id, v_uid) then
    raise exception 'call_not_allowed' using errcode = '42501';
  end if;
  if p_accept then
    update public.calls set status = 'accepted', answered_at = now() where id = v_call.id;
  else
    update public.calls set status = 'rejected', ended_at = now() where id = v_call.id;
  end if;
  update public.notifications set is_read = true
   where user_id = v_uid and type = 'incoming_call' and reference_id = v_call.id;
end;
$$;

create or replace function public.end_call(p_call_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_call public.calls;
begin
  select * into v_call from public.calls where id = p_call_id for update;
  if not found or (v_call.caller_id is distinct from v_uid and v_call.callee_id is distinct from v_uid) then
    raise exception 'call_not_found' using errcode = 'P0002';
  end if;
  if v_call.status = 'ringing' then
    update public.calls set status = 'cancelled', ended_at = now() where id = v_call.id;
    update public.notifications set is_read = true
     where user_id = v_call.callee_id and type = 'incoming_call' and reference_id = v_call.id;
  elsif v_call.status = 'accepted' then
    update public.calls set status = 'ended', ended_at = now() where id = v_call.id;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Blocking
-- ---------------------------------------------------------------------------
create or replace function private.close_pair_activity(p_a uuid, p_b uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r record;
begin
  update public.match_requests set status = 'cancelled', responded_at = now()
   where status = 'pending'
     and ((learner_id = p_a and helper_id = p_b) or (learner_id = p_b and helper_id = p_a));

  for r in
    select id from public.sessions
    where status in ('scheduled', 'active')
      and ((learner_id = p_a and helper_id = p_b) or (learner_id = p_b and helper_id = p_a))
    for update
  loop
    perform private.end_live_calls(r.id);
    update public.sessions
       set status = 'cancelled',
           ended_at = case when started_at is not null then now() else ended_at end
     where id = r.id;
  end loop;

  update public.matching_queue set status = 'waiting', matched_helper_id = null, matched_at = null
   where status = 'matched'
     and ((user_id = p_a and matched_helper_id = p_b) or (user_id = p_b and matched_helper_id = p_a));
end;
$$;

create or replace function public.block_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
begin
  if p_user_id = v_uid then
    raise exception 'cannot_block_self' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  insert into public.blocks (blocker_id, blocked_user_id) values (v_uid, p_user_id)
  on conflict (blocker_id, blocked_user_id) do nothing;
  perform private.close_pair_activity(v_uid, p_user_id);
end;
$$;

create or replace function public.unblock_user(p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
begin
  delete from public.blocks where blocker_id = v_uid and blocked_user_id = p_user_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
create or replace function public.submit_report(
  p_reported_user_id uuid,
  p_reason text,
  p_description text default '',
  p_session_id uuid default null,
  p_conversation_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := private.require_active_user();
  v_id uuid;
begin
  if p_reported_user_id = v_uid then
    raise exception 'cannot_report_self' using errcode = '22023';
  end if;
  if not exists (select 1 from public.profiles where id = p_reported_user_id) then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  if p_reason not in ('harassment', 'spam', 'inappropriate_behavior', 'misleading_profile', 'other') then
    raise exception 'invalid_reason' using errcode = '22023';
  end if;
  if char_length(coalesce(p_description, '')) > 2000 then
    raise exception 'description_too_long' using errcode = '22023';
  end if;
  if p_session_id is not null and not exists (
    select 1 from public.sessions s where s.id = p_session_id
      and ((s.learner_id = v_uid and s.helper_id = p_reported_user_id)
        or (s.helper_id = v_uid and s.learner_id = p_reported_user_id))
  ) then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;
  if p_conversation_id is not null and not (
    private.is_conversation_member(p_conversation_id, v_uid)
    and private.is_conversation_member(p_conversation_id, p_reported_user_id)
  ) then
    raise exception 'conversation_not_found' using errcode = 'P0002';
  end if;
  if (select count(*) from public.reports where reporter_id = v_uid and created_at > now() - interval '24 hours') >= 10 then
    raise exception 'too_many_reports' using errcode = '54000';
  end if;

  insert into public.reports (reporter_id, reported_user_id, reason, description, session_id, conversation_id)
  values (v_uid, p_reported_user_id, p_reason, btrim(coalesce(p_description, '')), p_session_id, p_conversation_id)
  returning id into v_id;
  return v_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- Progress + dashboard statistics (caller's own data only)
-- ---------------------------------------------------------------------------
create or replace function public.my_progress()
returns jsonb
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
  return (
    with done as (
      select s.*, extract(epoch from (s.ended_at - s.started_at))::bigint as secs,
             (s.learner_id = v_uid) as as_learner
      from public.sessions s
      where s.status = 'completed' and (s.learner_id = v_uid or s.helper_id = v_uid)
    )
    select jsonb_build_object(
      'completed_sessions', (select count(*) from done),
      'learned_sessions', (select count(*) from done where as_learner),
      'helped_sessions', (select count(*) from done where not as_learner),
      'learning_seconds', coalesce((select sum(secs) from done where as_learner), 0),
      'helping_seconds', coalesce((select sum(secs) from done where not as_learner), 0),
      'topics_explored', (select count(distinct topic_id) from done where as_learner),
      'upcoming_sessions', (
        select count(*) from public.sessions s
        where s.status in ('scheduled', 'active') and (s.learner_id = v_uid or s.helper_id = v_uid)),
      'pending_received', (select count(*) from public.match_requests where helper_id = v_uid and status = 'pending'),
      'pending_sent', (select count(*) from public.match_requests where learner_id = v_uid and status = 'pending'),
      'weekly', (
        select jsonb_agg(jsonb_build_object(
                 'week_start', w.week_start,
                 'sessions', coalesce(x.sessions, 0),
                 'minutes', coalesce(x.minutes, 0)) order by w.week_start)
        from generate_series(date_trunc('week', now()) - interval '7 weeks', date_trunc('week', now()), interval '1 week') as w(week_start)
        left join (
          select date_trunc('week', d.ended_at) as wk, count(*) as sessions, round(sum(d.secs) / 60.0)::int as minutes
          from done d group by 1
        ) x on x.wk = w.week_start
      ),
      'by_topic', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'topic_id', t.id, 'name', t.name, 'slug', t.slug,
                 'learned', agg.learned, 'helped', agg.helped,
                 'minutes', agg.minutes, 'last_at', agg.last_at) order by agg.last_at desc)
        from (
          select d.topic_id,
                 count(*) filter (where d.as_learner) as learned,
                 count(*) filter (where not d.as_learner) as helped,
                 round(sum(d.secs) / 60.0)::int as minutes,
                 max(d.ended_at) as last_at
          from done d group by d.topic_id
        ) agg join public.topics t on t.id = agg.topic_id
      ), '[]'::jsonb)
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Account deletion preparation (auth user removal happens server-side).
-- ---------------------------------------------------------------------------
create or replace function public.prepare_account_deletion()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  r record;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  for r in
    update public.match_requests set status = 'cancelled', responded_at = now()
     where status = 'pending' and (learner_id = v_uid or helper_id = v_uid)
    returning id, case when learner_id = v_uid then helper_id else learner_id end as other_id
  loop
    perform private.notify(r.other_id, 'request_cancelled', 'Request cancelled',
      'A learning request was cancelled because the account was deleted.', r.id, '/requests');
  end loop;
  for r in
    select id, case when learner_id = v_uid then helper_id else learner_id end as other_id
    from public.sessions
    where status in ('scheduled', 'active') and (learner_id = v_uid or helper_id = v_uid)
    for update
  loop
    perform private.end_live_calls(r.id);
    update public.sessions
       set status = 'cancelled', ended_at = case when started_at is not null then now() else ended_at end
     where id = r.id;
    perform private.notify(r.other_id, 'session_cancelled', 'Session cancelled',
      'A session was cancelled because the other member deleted their account.', r.id, '/sessions/' || r.id);
  end loop;
  update public.matching_queue set status = 'cancelled' where user_id = v_uid and status in ('waiting', 'matched');
end;
$$;

-- ---------------------------------------------------------------------------
-- Administration
-- ---------------------------------------------------------------------------
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'total_users', (select count(*) from public.profiles),
    'active_users_7d', (select count(*) from public.profiles where last_seen_at > now() - interval '7 days'),
    'suspended_users', (select count(*) from public.profiles where account_status = 'suspended'),
    'completed_sessions', (select count(*) from public.sessions where status = 'completed'),
    'active_sessions', (select count(*) from public.sessions where status = 'active'),
    'scheduled_sessions', (select count(*) from public.sessions where status = 'scheduled'),
    'pending_reports', (select count(*) from public.reports where status in ('open', 'reviewing')),
    'total_topics', (select count(*) from public.topics where is_active),
    'total_requests', (select count(*) from public.match_requests),
    'total_messages', (select count(*) from public.messages),
    'daily', (
      select jsonb_agg(jsonb_build_object(
               'day', d.day,
               'sessions', (select count(*) from public.sessions s where s.status = 'completed' and date_trunc('day', s.ended_at) = d.day),
               'registrations', (select count(*) from public.profiles p where date_trunc('day', p.created_at) = d.day)
             ) order by d.day)
      from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') as d(day)
    ),
    'recent_registrations', coalesce((
      select jsonb_agg(x) from (
        select id, username, display_name, created_at, account_status
        from public.profiles order by created_at desc limit 8
      ) x
    ), '[]'::jsonb),
    'top_topics', coalesce((
      select jsonb_agg(x) from (
        select t.name, count(*) as sessions
        from public.sessions s join public.topics t on t.id = s.topic_id
        where s.status = 'completed'
        group by t.name order by count(*) desc limit 6
      ) x
    ), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_list_users(
  p_search text default null,
  p_status text default null,
  p_limit integer default 25,
  p_offset integer default 0
)
returns table (
  id uuid,
  username text,
  display_name text,
  role text,
  account_status text,
  onboarding_completed boolean,
  created_at timestamptz,
  last_seen_at timestamptz,
  completed_sessions bigint,
  reports_against bigint,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_search text := nullif(btrim(coalesce(p_search, '')), '');
begin
  perform private.require_admin();
  return query
  select p.id, p.username, p.display_name, p.role, p.account_status, p.onboarding_completed,
         p.created_at, p.last_seen_at,
         (select count(*) from public.sessions s where s.status = 'completed' and (s.learner_id = p.id or s.helper_id = p.id)),
         (select count(*) from public.reports r where r.reported_user_id = p.id),
         count(*) over ()
  from public.profiles p
  where (v_search is null or p.username ilike '%' || v_search || '%' or p.display_name ilike '%' || v_search || '%')
    and (p_status is null or p.account_status = p_status)
  order by p.created_at desc
  limit least(greatest(coalesce(p_limit, 25), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create or replace function public.admin_set_account_status(p_user_id uuid, p_status text, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_current text;
  r record;
begin
  if p_status not in ('active', 'suspended') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  if p_user_id = v_admin then
    raise exception 'cannot_moderate_self' using errcode = '22023';
  end if;
  if char_length(btrim(coalesce(p_reason, ''))) < 3 then
    raise exception 'reason_required' using errcode = '22023';
  end if;
  select account_status into v_current from public.profiles where id = p_user_id for update;
  if not found then
    raise exception 'user_not_found' using errcode = 'P0002';
  end if;
  if v_current = p_status then
    return;
  end if;

  update public.profiles
     set account_status = p_status,
         availability = case when p_status = 'suspended' then 'unavailable' else availability end
   where id = p_user_id;

  if p_status = 'suspended' then
    for r in
      update public.match_requests set status = 'cancelled', responded_at = now()
       where status = 'pending' and (learner_id = p_user_id or helper_id = p_user_id)
      returning id, case when learner_id = p_user_id then helper_id else learner_id end as other_id
    loop
      perform private.notify(r.other_id, 'request_cancelled', 'Request cancelled',
        'A learning request was cancelled because the other account is unavailable.', r.id, '/requests');
    end loop;
    for r in
      select id, case when learner_id = p_user_id then helper_id else learner_id end as other_id
      from public.sessions
      where status in ('scheduled', 'active') and (learner_id = p_user_id or helper_id = p_user_id)
      for update
    loop
      perform private.end_live_calls(r.id);
      update public.sessions
         set status = 'cancelled', ended_at = case when started_at is not null then now() else ended_at end
       where id = r.id;
      perform private.notify(r.other_id, 'session_cancelled', 'Session cancelled',
        'This session was cancelled because the other account is unavailable.', r.id, '/sessions/' || r.id);
    end loop;
    update public.matching_queue set status = 'cancelled' where user_id = p_user_id and status in ('waiting', 'matched');
  end if;

  insert into public.moderation_logs (admin_id, target_user_id, action, reason)
  values (v_admin, p_user_id, case when p_status = 'suspended' then 'suspend_user' else 'reactivate_user' end, btrim(p_reason));
end;
$$;

create or replace function public.admin_update_report(p_report_id uuid, p_status text, p_note text default '')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_report public.reports;
begin
  if p_status not in ('reviewing', 'resolved', 'dismissed') then
    raise exception 'invalid_status' using errcode = '22023';
  end if;
  select * into v_report from public.reports where id = p_report_id for update;
  if not found then
    raise exception 'report_not_found' using errcode = 'P0002';
  end if;
  -- Administrators cannot handle reports about themselves (or that they filed).
  if v_report.reported_user_id = v_admin or v_report.reporter_id = v_admin then
    raise exception 'cannot_moderate_self' using errcode = '42501';
  end if;
  update public.reports
     set status = p_status,
         resolution_note = left(btrim(coalesce(p_note, '')), 2000),
         reviewed_by = v_admin,
         reviewed_at = now()
   where id = p_report_id;
  insert into public.moderation_logs (admin_id, target_user_id, action, reason, metadata)
  values (v_admin, v_report.reported_user_id,
          case p_status when 'resolved' then 'resolve_report' when 'dismissed' then 'dismiss_report' else 'review_report' end,
          left(btrim(coalesce(p_note, '')), 2000), jsonb_build_object('report_id', p_report_id));
end;
$$;

create or replace function public.admin_list_reports(p_status text default null, p_limit integer default 50, p_offset integer default 0)
returns table (
  id uuid,
  reason text,
  description text,
  status text,
  resolution_note text,
  created_at timestamptz,
  reviewed_at timestamptz,
  session_id uuid,
  conversation_id uuid,
  reporter_id uuid,
  reporter_username text,
  reported_user_id uuid,
  reported_username text,
  reported_display_name text,
  reported_account_status text,
  reviewed_by_username text,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select r.id, r.reason, r.description, r.status, r.resolution_note, r.created_at, r.reviewed_at,
         r.session_id, r.conversation_id,
         r.reporter_id, rp.username, r.reported_user_id, tp.username, tp.display_name, tp.account_status,
         ap.username, count(*) over ()
  from public.reports r
  left join public.profiles rp on rp.id = r.reporter_id
  left join public.profiles tp on tp.id = r.reported_user_id
  left join public.profiles ap on ap.id = r.reviewed_by
  where p_status is null or r.status = p_status
  order by (r.status in ('open', 'reviewing')) desc, r.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create or replace function public.admin_list_moderation_logs(p_limit integer default 50, p_offset integer default 0)
returns table (
  id uuid,
  action text,
  reason text,
  metadata jsonb,
  created_at timestamptz,
  admin_username text,
  target_username text,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform private.require_admin();
  return query
  select l.id, l.action, l.reason, l.metadata, l.created_at, a.username, t.username, count(*) over ()
  from public.moderation_logs l
  left join public.profiles a on a.id = l.admin_id
  left join public.profiles t on t.id = l.target_user_id
  order by l.created_at desc
  limit least(greatest(coalesce(p_limit, 50), 1), 100)
  offset greatest(coalesce(p_offset, 0), 0);
end;
$$;

create or replace function public.admin_save_topic(
  p_id uuid,
  p_name text,
  p_category text,
  p_description text default '',
  p_is_active boolean default true
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_admin uuid := private.require_admin();
  v_slug text := trim(both '-' from regexp_replace(lower(btrim(p_name)), '[^a-z0-9]+', '-', 'g'));
  v_old public.topics;
  v_id uuid;
begin
  if char_length(btrim(coalesce(p_name, ''))) not between 2 and 60
     or char_length(btrim(coalesce(p_category, ''))) not between 2 and 40 then
    raise exception 'invalid_input' using errcode = '22023';
  end if;
  if v_slug = '' then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  if p_id is null then
    insert into public.topics (name, slug, category, description, is_active)
    values (btrim(p_name), v_slug, btrim(p_category), btrim(coalesce(p_description, '')), coalesce(p_is_active, true))
    returning id into v_id;
    insert into public.moderation_logs (admin_id, action, reason, metadata)
    values (v_admin, 'create_topic', '', jsonb_build_object('topic_id', v_id, 'name', btrim(p_name)));
  else
    select * into v_old from public.topics where id = p_id for update;
    if not found then
      raise exception 'topic_not_found' using errcode = 'P0002';
    end if;
    update public.topics
       set name = btrim(p_name), slug = v_slug, category = btrim(p_category),
           description = btrim(coalesce(p_description, '')), is_active = coalesce(p_is_active, true)
     where id = p_id
    returning id into v_id;
    insert into public.moderation_logs (admin_id, action, reason, metadata)
    values (v_admin,
            case
              when v_old.is_active and not coalesce(p_is_active, true) then 'deactivate_topic'
              when not v_old.is_active and coalesce(p_is_active, true) then 'activate_topic'
              else 'update_topic'
            end,
            '', jsonb_build_object('topic_id', v_id, 'name', btrim(p_name)));
  end if;
  return v_id;
exception
  when unique_violation then
    raise exception 'topic_exists' using errcode = '23505';
end;
$$;

-- ---------------------------------------------------------------------------
-- Function privileges: revoke from everyone, then grant what each role needs.
-- ---------------------------------------------------------------------------
revoke all on all functions in schema public from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;

grant execute on function private.is_admin(uuid) to authenticated;
grant execute on function private.is_active_user(uuid) to authenticated;
grant execute on function private.is_blocked_pair(uuid, uuid) to authenticated;
grant execute on function private.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function private.can_message(uuid, uuid) to authenticated;
grant execute on function private.realtime_conversation_allowed(text) to authenticated;

grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.reset_rate_limit(text) to service_role;

grant execute on function
  public.run_maintenance(),
  public.touch_last_seen(),
  public.get_online_status(uuid[]),
  public.discover_helpers(text, text, uuid, text, text, boolean, boolean, numeric, text, integer, integer),
  public.find_matches(uuid, text, text, text, boolean, integer),
  public.join_matching_queue(uuid, text, text, text, text),
  public.leave_matching_queue(uuid),
  public.get_profile(text),
  public.complete_onboarding(),
  public.create_match_request(uuid, uuid, text, text, timestamptz),
  public.respond_to_request(uuid, boolean),
  public.cancel_request(uuid),
  public.start_session(uuid),
  public.complete_session(uuid),
  public.cancel_session(uuid),
  public.mark_session_no_show(uuid),
  public.update_session_notes(uuid, text),
  public.submit_feedback(uuid, integer, integer, integer, text),
  public.mark_conversation_read(uuid),
  public.list_conversations(text),
  public.start_call(uuid, text),
  public.respond_to_call(uuid, boolean),
  public.end_call(uuid),
  public.block_user(uuid),
  public.unblock_user(uuid),
  public.submit_report(uuid, text, text, uuid, uuid),
  public.my_progress(),
  public.prepare_account_deletion(),
  public.admin_stats(),
  public.admin_list_users(text, text, integer, integer),
  public.admin_set_account_status(uuid, text, text),
  public.admin_update_report(uuid, text, text),
  public.admin_list_reports(text, integer, integer),
  public.admin_list_moderation_logs(integer, integer),
  public.admin_save_topic(uuid, text, text, text, boolean)
to authenticated;

-- ---------------------------------------------------------------------------
-- Lightweight unread counters for the navigation badges.
-- ---------------------------------------------------------------------------
create or replace function public.unread_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    return jsonb_build_object('messages', 0, 'notifications', 0, 'requests', 0);
  end if;
  return jsonb_build_object(
    'messages', (
      select count(*) from public.conversation_members me
      join public.messages m on m.conversation_id = me.conversation_id
      where me.user_id = v_uid and m.created_at > me.last_read_at and m.sender_id is distinct from v_uid),
    'notifications', (select count(*) from public.notifications where user_id = v_uid and not is_read),
    'requests', (select count(*) from public.match_requests where helper_id = v_uid and status = 'pending' and expires_at > now())
  );
end;
$$;

revoke all on function public.unread_counts() from public, anon;
grant execute on function public.unread_counts() to authenticated;

-- ---------------------------------------------------------------------------
-- Topic catalogue with genuine helper/learner counts (active members only).
-- ---------------------------------------------------------------------------
create or replace function public.topic_overview()
returns table (
  id uuid,
  name text,
  slug text,
  category text,
  description text,
  helpers bigint,
  learners bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  return query
  select t.id, t.name, t.slug, t.category, t.description,
         count(*) filter (where ut.relationship_type = 'teach' and p.id is not null),
         count(*) filter (where ut.relationship_type = 'learn' and p.id is not null)
  from public.topics t
  left join public.user_topics ut on ut.topic_id = t.id
  left join public.profiles p on p.id = ut.user_id and p.account_status = 'active' and p.onboarding_completed
  where t.is_active
  group by t.id
  order by t.category, t.name;
end;
$$;

revoke all on function public.topic_overview() from public, anon;
grant execute on function public.topic_overview() to authenticated;
