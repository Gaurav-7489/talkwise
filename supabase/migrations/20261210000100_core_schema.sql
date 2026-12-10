-- TalkWise core schema
-- Tables, constraints, indexes and generic triggers.
-- Security (grants + RLS) lives in the next migration; business logic in the one after.

create schema if not exists private;
revoke all on schema private from public;

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles: one row per auth user, created by trigger on auth.users
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  display_name text not null,
  avatar_url text,
  bio text not null default '',
  role text not null default 'user',
  availability text not null default 'unavailable',
  account_status text not null default 'active',
  onboarding_completed boolean not null default false,
  last_seen_at timestamptz,
  rating_avg numeric(3, 2),
  rating_count integer not null default 0,
  helped_sessions_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_username_format check (username ~ '^[a-z][a-z0-9_]{2,19}$'),
  constraint profiles_display_name_length check (char_length(btrim(display_name)) between 1 and 50),
  constraint profiles_bio_length check (char_length(bio) <= 500),
  constraint profiles_role_check check (role in ('user', 'admin')),
  constraint profiles_availability_check check (availability in ('available', 'unavailable')),
  constraint profiles_account_status_check check (account_status in ('active', 'suspended')),
  constraint profiles_rating_avg_range check (rating_avg is null or rating_avg between 1 and 5),
  constraint profiles_counts_non_negative check (rating_count >= 0 and helped_sessions_count >= 0)
);

-- Case-insensitive uniqueness (usernames are stored normalised to lower case,
-- the expression index guards against any non-normalised write path).
create unique index profiles_username_lower_key on public.profiles (lower(username));
create index profiles_discovery_idx on public.profiles (account_status, onboarding_completed, availability);
create index profiles_created_at_idx on public.profiles (created_at desc);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- user_preferences
-- ---------------------------------------------------------------------------
create table public.user_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references public.profiles (id) on delete cascade,
  languages text[] not null default '{}',
  notification_preferences jsonb not null default
    '{"requests": true, "messages": true, "sessions": true, "matches": true, "calls": true, "feedback": true}'::jsonb,
  appearance text not null default 'system',
  discoverable boolean not null default true,
  show_online_status boolean not null default true,
  updated_at timestamptz not null default now(),
  constraint user_preferences_appearance_check check (appearance in ('system', 'light', 'dark')),
  constraint user_preferences_languages_count check (cardinality(languages) <= 10),
  constraint user_preferences_notification_prefs_object check (jsonb_typeof(notification_preferences) = 'object')
);

create index user_preferences_languages_idx on public.user_preferences using gin (languages);

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- topics
-- ---------------------------------------------------------------------------
create table public.topics (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null,
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  constraint topics_name_length check (char_length(btrim(name)) between 2 and 60),
  constraint topics_slug_format check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  constraint topics_category_length check (char_length(btrim(category)) between 2 and 40),
  constraint topics_description_length check (char_length(description) <= 300)
);

create unique index topics_name_lower_key on public.topics (lower(name));
create index topics_category_idx on public.topics (category) where is_active;

-- ---------------------------------------------------------------------------
-- user_topics: what a user wants to learn / can teach
-- ---------------------------------------------------------------------------
create table public.user_topics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  relationship_type text not null,
  skill_level text not null default 'beginner',
  created_at timestamptz not null default now(),
  constraint user_topics_relationship_check check (relationship_type in ('learn', 'teach')),
  constraint user_topics_skill_level_check check (skill_level in ('beginner', 'intermediate', 'advanced')),
  constraint user_topics_unique unique (user_id, topic_id, relationship_type)
);

create index user_topics_topic_idx on public.user_topics (topic_id, relationship_type);

-- ---------------------------------------------------------------------------
-- match_requests: a learner asks a specific helper for a session
-- ---------------------------------------------------------------------------
create table public.match_requests (
  id uuid primary key default gen_random_uuid(),
  learner_id uuid not null references public.profiles (id) on delete cascade,
  helper_id uuid not null references public.profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete restrict,
  learning_objective text not null,
  communication_method text not null default 'chat',
  requested_time timestamptz,
  status text not null default 'pending',
  expires_at timestamptz not null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint match_requests_not_self check (learner_id <> helper_id),
  constraint match_requests_objective_length check (char_length(btrim(learning_objective)) between 5 and 500),
  constraint match_requests_method_check check (communication_method in ('chat', 'voice', 'video')),
  constraint match_requests_status_check check (status in ('pending', 'accepted', 'rejected', 'cancelled', 'expired'))
);

-- At most one pending request per learner/helper/topic combination.
create unique index match_requests_one_pending_idx
  on public.match_requests (learner_id, helper_id, topic_id)
  where status = 'pending';
create index match_requests_helper_idx on public.match_requests (helper_id, status, created_at desc);
create index match_requests_learner_idx on public.match_requests (learner_id, status, created_at desc);
create index match_requests_pending_expiry_idx on public.match_requests (expires_at) where status = 'pending';

create trigger match_requests_set_updated_at
before update on public.match_requests
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- matching_queue: learners waiting for a compatible helper
-- ---------------------------------------------------------------------------
create table public.matching_queue (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  topic_id uuid not null references public.topics (id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  status text not null default 'waiting',
  matched_helper_id uuid references public.profiles (id) on delete set null,
  matched_at timestamptz,
  expires_at timestamptz not null default (now() + interval '7 days'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matching_queue_status_check check (status in ('waiting', 'matched', 'cancelled', 'expired')),
  constraint matching_queue_preferences_object check (jsonb_typeof(preferences) = 'object')
);

create unique index matching_queue_one_waiting_idx
  on public.matching_queue (user_id, topic_id)
  where status = 'waiting';
create index matching_queue_topic_waiting_idx on public.matching_queue (topic_id, created_at) where status = 'waiting';

create trigger matching_queue_set_updated_at
before update on public.matching_queue
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- conversations + members + messages
-- ---------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  session_id uuid, -- most recent session for this pair; FK added after sessions exists
  pair_key text not null unique, -- "<smaller uuid>:<larger uuid>" to keep one thread per pair
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.conversation_members (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint conversation_members_unique unique (conversation_id, user_id)
);

create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid references public.profiles (id) on delete set null,
  content text not null,
  created_at timestamptz not null default now(),
  constraint messages_content_length check (char_length(btrim(content)) between 1 and 4000)
);

create index messages_conversation_created_idx on public.messages (conversation_id, created_at desc, id desc);

-- ---------------------------------------------------------------------------
-- sessions
-- ---------------------------------------------------------------------------
create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique references public.match_requests (id) on delete set null,
  learner_id uuid references public.profiles (id) on delete set null,
  helper_id uuid references public.profiles (id) on delete set null,
  topic_id uuid not null references public.topics (id) on delete restrict,
  conversation_id uuid references public.conversations (id) on delete set null,
  learning_objective text not null default '',
  communication_method text not null default 'chat',
  scheduled_at timestamptz not null default now(),
  started_at timestamptz,
  ended_at timestamptz,
  status text not null default 'scheduled',
  notes text not null default '',
  room_id text not null unique default ('tw-' || replace(gen_random_uuid()::text, '-', '')),
  reminder_sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sessions_not_self check (learner_id is null or helper_id is null or learner_id <> helper_id),
  constraint sessions_status_check check (status in ('scheduled', 'active', 'completed', 'cancelled', 'no_show')),
  constraint sessions_method_check check (communication_method in ('chat', 'voice', 'video')),
  constraint sessions_notes_length check (char_length(notes) <= 5000),
  constraint sessions_times_ordered check (ended_at is null or started_at is null or ended_at >= started_at),
  constraint sessions_active_has_start check (status <> 'active' or started_at is not null),
  constraint sessions_completed_has_times check (status <> 'completed' or (started_at is not null and ended_at is not null))
);

create index sessions_learner_idx on public.sessions (learner_id, status, scheduled_at desc);
create index sessions_helper_idx on public.sessions (helper_id, status, scheduled_at desc);
create index sessions_status_scheduled_idx on public.sessions (status, scheduled_at);

create trigger sessions_set_updated_at
before update on public.sessions
for each row execute function private.set_updated_at();

alter table public.conversations
  add constraint conversations_session_id_fkey
  foreign key (session_id) references public.sessions (id) on delete set null;

-- ---------------------------------------------------------------------------
-- calls: voice/video call signalling state (media itself runs on LiveKit)
-- ---------------------------------------------------------------------------
create table public.calls (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  caller_id uuid references public.profiles (id) on delete set null,
  callee_id uuid references public.profiles (id) on delete set null,
  call_type text not null,
  status text not null default 'ringing',
  answered_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint calls_type_check check (call_type in ('voice', 'video')),
  constraint calls_status_check check (status in ('ringing', 'accepted', 'rejected', 'missed', 'ended', 'cancelled'))
);

-- Only one live (ringing or accepted) call per session at a time.
create unique index calls_one_live_per_session_idx on public.calls (session_id) where status in ('ringing', 'accepted');
create index calls_callee_idx on public.calls (callee_id, status);

create trigger calls_set_updated_at
before update on public.calls
for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- feedback
-- ---------------------------------------------------------------------------
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  reviewer_id uuid references public.profiles (id) on delete set null,
  reviewed_user_id uuid references public.profiles (id) on delete set null,
  rating smallint not null,
  helpfulness smallint not null,
  communication_quality smallint not null,
  comment text not null default '',
  created_at timestamptz not null default now(),
  constraint feedback_rating_range check (rating between 1 and 5),
  constraint feedback_helpfulness_range check (helpfulness between 1 and 5),
  constraint feedback_communication_range check (communication_quality between 1 and 5),
  constraint feedback_comment_length check (char_length(comment) <= 1000),
  constraint feedback_not_self check (reviewer_id is null or reviewed_user_id is null or reviewer_id <> reviewed_user_id),
  constraint feedback_one_per_reviewer unique (session_id, reviewer_id)
);

create index feedback_reviewed_idx on public.feedback (reviewed_user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null,
  title text not null,
  content text not null default '',
  reference_id uuid,
  link text,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint notifications_type_check check (type in (
    'request_received', 'request_accepted', 'request_rejected', 'request_cancelled', 'request_expired',
    'session_cancelled', 'session_upcoming', 'session_started', 'session_completed',
    'new_message', 'incoming_call', 'missed_call', 'match_available', 'feedback_reminder',
    'feedback_received', 'account'
  )),
  constraint notifications_link_relative check (link is null or link ~ '^/[^/]')
);

create index notifications_user_created_idx on public.notifications (user_id, created_at desc);
create index notifications_user_unread_idx on public.notifications (user_id) where not is_read;

-- ---------------------------------------------------------------------------
-- blocks
-- ---------------------------------------------------------------------------
create table public.blocks (
  id uuid primary key default gen_random_uuid(),
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint blocks_not_self check (blocker_id <> blocked_user_id),
  constraint blocks_unique unique (blocker_id, blocked_user_id)
);

create index blocks_blocked_idx on public.blocks (blocked_user_id);

-- ---------------------------------------------------------------------------
-- reports + moderation logs
-- ---------------------------------------------------------------------------
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles (id) on delete set null,
  reported_user_id uuid references public.profiles (id) on delete set null,
  reason text not null,
  description text not null default '',
  session_id uuid references public.sessions (id) on delete set null,
  conversation_id uuid references public.conversations (id) on delete set null,
  status text not null default 'open',
  resolution_note text not null default '',
  reviewed_by uuid references public.profiles (id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reports_reason_check check (reason in ('harassment', 'spam', 'inappropriate_behavior', 'misleading_profile', 'other')),
  constraint reports_status_check check (status in ('open', 'reviewing', 'resolved', 'dismissed')),
  constraint reports_description_length check (char_length(description) <= 2000),
  constraint reports_resolution_length check (char_length(resolution_note) <= 2000),
  constraint reports_not_self check (reporter_id is null or reported_user_id is null or reporter_id <> reported_user_id)
);

create index reports_status_idx on public.reports (status, created_at desc);
create index reports_reported_idx on public.reports (reported_user_id);
create index reports_reporter_idx on public.reports (reporter_id);

create trigger reports_set_updated_at
before update on public.reports
for each row execute function private.set_updated_at();

create table public.moderation_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid references public.profiles (id) on delete set null,
  target_user_id uuid references public.profiles (id) on delete set null,
  action text not null,
  reason text not null default '',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint moderation_logs_action_check check (action in (
    'suspend_user', 'reactivate_user', 'resolve_report', 'dismiss_report', 'review_report',
    'create_topic', 'update_topic', 'deactivate_topic', 'activate_topic'
  ))
);

create index moderation_logs_created_idx on public.moderation_logs (created_at desc);
create index moderation_logs_target_idx on public.moderation_logs (target_user_id);

-- ---------------------------------------------------------------------------
-- private.rate_limits: fixed-window counters for auth abuse protection.
-- Only reachable through private.hit_rate_limit (service role).
-- ---------------------------------------------------------------------------
create table private.rate_limits (
  key text primary key,
  window_start timestamptz not null,
  hits integer not null
);
