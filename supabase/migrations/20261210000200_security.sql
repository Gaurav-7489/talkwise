-- TalkWise security model
--
-- Principles:
--   * RLS is enabled on every application table.
--   * `anon` gets nothing. `authenticated` gets SELECT where policies allow it and
--     column-scoped writes only where a direct write is safe. Everything that changes
--     shared state (requests, sessions, calls, feedback, blocks, reports, admin work)
--     goes through SECURITY DEFINER functions that validate auth.uid().
--   * Helper predicates live in the unexposed `private` schema.

-- ---------------------------------------------------------------------------
-- Helper predicates (used by policies and functions)
-- ---------------------------------------------------------------------------
create or replace function private.is_admin(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user and role = 'admin' and account_status = 'active'
  );
$$;

create or replace function private.is_active_user(p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = p_user and account_status = 'active'
  );
$$;

create or replace function private.is_blocked_pair(p_a uuid, p_b uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = p_a and blocked_user_id = p_b)
       or (blocker_id = p_b and blocked_user_id = p_a)
  );
$$;

create or replace function private.is_conversation_member(p_conversation uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = p_conversation and user_id = p_user
  );
$$;

-- A user may post into a conversation when they are an active member and the
-- other member has not blocked them (and vice versa).
create or replace function private.can_message(p_conversation uuid, p_user uuid default auth.uid())
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_active_user(p_user)
    and private.is_conversation_member(p_conversation, p_user)
    and not exists (
      select 1
      from public.conversation_members other
      where other.conversation_id = p_conversation
        and other.user_id <> p_user
        and (
          private.is_blocked_pair(p_user, other.user_id)
          or not private.is_active_user(other.user_id)
        )
    )
    and exists (
      select 1 from public.conversation_members other
      where other.conversation_id = p_conversation and other.user_id <> p_user
    );
$$;

-- Topic string used by Realtime private channels: "conversation:<uuid>"
create or replace function private.realtime_conversation_allowed(p_topic text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  if p_topic is null or p_topic !~ '^conversation:[0-9a-f-]{36}$' then
    return false;
  end if;
  v_id := substring(p_topic from 14)::uuid;
  return private.is_active_user(auth.uid()) and private.is_conversation_member(v_id, auth.uid());
end;
$$;

grant usage on schema private to authenticated, service_role;
revoke all on all functions in schema private from public;
grant execute on function private.is_admin(uuid) to authenticated;
grant execute on function private.is_active_user(uuid) to authenticated;
grant execute on function private.is_blocked_pair(uuid, uuid) to authenticated;
grant execute on function private.is_conversation_member(uuid, uuid) to authenticated;
grant execute on function private.can_message(uuid, uuid) to authenticated;
grant execute on function private.realtime_conversation_allowed(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Table privileges: start from nothing, then grant precisely.
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from public, anon;

grant select on all tables in schema public to authenticated;
grant all on all tables in schema public to service_role;

-- profiles: last_seen_at is private; online status is exposed through
-- get_online_status()/is_online which respect the show_online_status setting.
revoke select on public.profiles from authenticated;
grant select (
  id, username, display_name, avatar_url, bio, role, availability, account_status,
  onboarding_completed, rating_avg, rating_count, helped_sessions_count, created_at, updated_at
) on public.profiles to authenticated;
grant all on all tables in schema private to service_role;

-- profiles: users may edit only their own presentational fields.
-- username, role, account_status, rating and counters are not writable by clients.
grant update (display_name, avatar_url, bio, availability, onboarding_completed) on public.profiles to authenticated;

-- user_preferences: own row only (row is created by trigger).
grant update (languages, notification_preferences, appearance, discoverable, show_online_status)
  on public.user_preferences to authenticated;

-- user_topics: users manage their own topic list.
grant insert (user_id, topic_id, relationship_type, skill_level), update (skill_level), delete
  on public.user_topics to authenticated;

-- messages: inserted directly so Realtime delivery is immediate; RLS validates.
grant insert (id, conversation_id, sender_id, content) on public.messages to authenticated;

-- notifications: recipients may only flip is_read.
grant update (is_read) on public.notifications to authenticated;
grant delete on public.notifications to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.topics enable row level security;
alter table public.user_topics enable row level security;
alter table public.match_requests enable row level security;
alter table public.matching_queue enable row level security;
alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;
alter table public.sessions enable row level security;
alter table public.calls enable row level security;
alter table public.feedback enable row level security;
alter table public.notifications enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.moderation_logs enable row level security;
alter table private.rate_limits enable row level security;

-- profiles ------------------------------------------------------------------
-- Basic profile data is visible to signed-in members; block filtering is applied
-- in discovery/matching/profile functions, which is where profiles are listed.
create policy "profiles: members can read"
  on public.profiles for select to authenticated
  using (true);

create policy "profiles: owner can update"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()) and private.is_active_user((select auth.uid())))
  with check (id = (select auth.uid()));

-- user_preferences ----------------------------------------------------------
create policy "preferences: owner can read"
  on public.user_preferences for select to authenticated
  using (user_id = (select auth.uid()));

create policy "preferences: owner can update"
  on public.user_preferences for update to authenticated
  using (user_id = (select auth.uid()) and private.is_active_user((select auth.uid())))
  with check (user_id = (select auth.uid()));

-- topics --------------------------------------------------------------------
create policy "topics: members read active, admins read all"
  on public.topics for select to authenticated
  using (is_active or private.is_admin((select auth.uid())));

-- user_topics ---------------------------------------------------------------
create policy "user_topics: members can read"
  on public.user_topics for select to authenticated
  using (true);

create policy "user_topics: owner can insert"
  on public.user_topics for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and private.is_active_user((select auth.uid()))
    and exists (select 1 from public.topics t where t.id = topic_id and t.is_active)
  );

create policy "user_topics: owner can update"
  on public.user_topics for update to authenticated
  using (user_id = (select auth.uid()) and private.is_active_user((select auth.uid())))
  with check (user_id = (select auth.uid()));

create policy "user_topics: owner can delete"
  on public.user_topics for delete to authenticated
  using (user_id = (select auth.uid()));

-- match_requests --------------------------------------------------------------
create policy "requests: participants can read"
  on public.match_requests for select to authenticated
  using (learner_id = (select auth.uid()) or helper_id = (select auth.uid()));

-- matching_queue --------------------------------------------------------------
create policy "queue: owner can read"
  on public.matching_queue for select to authenticated
  using (user_id = (select auth.uid()));

-- conversations ---------------------------------------------------------------
create policy "conversations: members can read"
  on public.conversations for select to authenticated
  using (private.is_conversation_member(id, (select auth.uid())));

create policy "conversation_members: members can read membership"
  on public.conversation_members for select to authenticated
  using (private.is_conversation_member(conversation_id, (select auth.uid())));

-- messages --------------------------------------------------------------------
create policy "messages: members can read"
  on public.messages for select to authenticated
  using (private.is_conversation_member(conversation_id, (select auth.uid())));

create policy "messages: members can send when allowed"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and private.can_message(conversation_id, (select auth.uid()))
  );

-- sessions --------------------------------------------------------------------
create policy "sessions: participants can read"
  on public.sessions for select to authenticated
  using (learner_id = (select auth.uid()) or helper_id = (select auth.uid()));

-- calls -----------------------------------------------------------------------
create policy "calls: participants can read"
  on public.calls for select to authenticated
  using (caller_id = (select auth.uid()) or callee_id = (select auth.uid()));

-- feedback --------------------------------------------------------------------
-- Reviewers see what they wrote; the reviewed user sees feedback about them.
create policy "feedback: reviewer or subject can read"
  on public.feedback for select to authenticated
  using (reviewer_id = (select auth.uid()) or reviewed_user_id = (select auth.uid()));

-- notifications ---------------------------------------------------------------
create policy "notifications: recipient can read"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications: recipient can mark read"
  on public.notifications for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications: recipient can delete"
  on public.notifications for delete to authenticated
  using (user_id = (select auth.uid()));

-- blocks ----------------------------------------------------------------------
create policy "blocks: blocker can read own blocks"
  on public.blocks for select to authenticated
  using (blocker_id = (select auth.uid()));

-- reports ---------------------------------------------------------------------
-- Reporters can see the status of reports they filed; the reported user cannot
-- see reports about them. Admins see everything.
create policy "reports: reporter or admin can read"
  on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or private.is_admin((select auth.uid())));

-- moderation_logs -------------------------------------------------------------
create policy "moderation_logs: admins can read"
  on public.moderation_logs for select to authenticated
  using (private.is_admin((select auth.uid())));

-- private.rate_limits: no policies -> only service_role (bypasses RLS).
