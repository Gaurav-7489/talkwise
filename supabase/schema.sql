-- TalkWise: apply once to a new, dedicated Supabase project.
-- User data is private by default; all state transitions are atomic RPCs.
begin;
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create table public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '' check (char_length(full_name)<=80),
 bio text not null default '' check (char_length(bio)<=500),
 avatar_path text check (avatar_path is null or avatar_path like id::text || '/%'),
 interests text[] not null default '{}' check (cardinality(interests)<=8),
 preferred_topics text[] not null default '{}' check (cardinality(preferred_topics)<=12),
 modes text[] not null default '{text}' check (cardinality(modes) between 1 and 3 and modes <@ array['text','voice','video']),
 role_preference text not null default 'learner' check (role_preference in ('learner','helper','both')),
 available boolean not null default true, onboarding_completed boolean not null default false,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table public.topics (
 id text primary key, name text not null unique, description text not null,
 category text not null, created_at timestamptz not null default now()
);
insert into public.topics (id,name,description,category) values
 ('javascript','JavaScript','Functions, async code, and the browser.','Development'),
 ('python','Python','From your first program to data analysis.','Development'),
 ('web-development','Web development','HTML, CSS, React, and building for the web.','Development'),
 ('databases','Databases & SQL','Queries, relationships, and database design.','Computer science'),
 ('data-structures','Data structures & algorithms','Understand the thinking behind efficient code.','Computer science'),
 ('mathematics','Mathematics','Work through a difficult idea, one step at a time.','Foundations'),
 ('artificial-intelligence','Artificial intelligence','Models, machine learning, and practical applications.','Computer science'),
 ('computer-networks','Computer networks','How computers connect and communicate.','Computer science'),
 ('design','Design & creativity','Visual thinking, UI, and creative tools.','Creative'),
 ('communication','Communication','Presentations, writing, and speaking with confidence.','Life skills');
create table public.user_skills (
 profile_id uuid not null references public.profiles(id) on delete cascade,
 topic_id text not null references public.topics(id), created_at timestamptz not null default now(),
 primary key(profile_id,topic_id)
);
create index skills_topic_idx on public.user_skills(topic_id,profile_id);
create table public.sessions (
 id uuid primary key default gen_random_uuid(),
 learner_id uuid not null references public.profiles(id), helper_id uuid not null references public.profiles(id),
 topic_id text not null references public.topics(id), topic text not null check(char_length(topic) between 3 and 120),
 mode text not null check(mode in ('text','voice','video')),
 status text not null default 'active' check(status in ('active','completed')),
 started_at timestamptz not null default now(), ended_at timestamptz,
 closed_by uuid references public.profiles(id), created_at timestamptz not null default now(),
 check(learner_id<>helper_id), check((status='active' and ended_at is null) or (status='completed' and ended_at is not null)),
 check(closed_by is null or closed_by in (learner_id,helper_id))
);
create index sessions_learner_idx on public.sessions(learner_id,started_at desc);
create index sessions_helper_idx on public.sessions(helper_id,started_at desc);
create table public.learning_requests (
 id uuid primary key default gen_random_uuid(),
 learner_id uuid not null references public.profiles(id), helper_id uuid not null references public.profiles(id),
 topic_id text not null references public.topics(id), topic text not null check(char_length(topic) between 3 and 120),
 description text not null check(char_length(description) between 10 and 1500),
 mode text not null check(mode in ('text','voice','video')),
 status text not null default 'pending' check(status in ('pending','accepted','rejected','cancelled')),
 session_id uuid unique references public.sessions(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check(learner_id<>helper_id), check((status='accepted')=(session_id is not null))
);
create index requests_helper_idx on public.learning_requests(helper_id,status,created_at desc);
create index requests_learner_idx on public.learning_requests(learner_id,status,created_at desc);
create unique index requests_pending_unique on public.learning_requests(learner_id,helper_id,topic_id,mode) where status='pending';
create table public.conversations (
 id uuid primary key default gen_random_uuid(), session_id uuid not null unique references public.sessions(id) on delete cascade,
 created_at timestamptz not null default now()
);
create table public.messages (
 id uuid primary key default gen_random_uuid(), conversation_id uuid not null references public.conversations(id) on delete cascade,
 sender_id uuid not null references public.profiles(id), body text not null check(char_length(btrim(body)) between 1 and 4000),
 created_at timestamptz not null default now()
);
create index messages_conversation_time_idx on public.messages(conversation_id,created_at desc,id);
create index messages_sender_time_idx on public.messages(sender_id,created_at desc);
create table public.match_queue (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 topic_id text not null references public.topics(id), intent text not null check(intent in ('learner','helper')),
 mode text not null check(mode in ('text','voice','video')),
 status text not null default 'waiting' check(status in ('waiting','matched','cancelled','expired')),
 session_id uuid references public.sessions(id), expires_at timestamptz not null default now()+interval '20 minutes',
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check((status='matched')=(session_id is not null))
);
create unique index queue_one_waiting_per_user on public.match_queue(user_id) where status='waiting';
create index queue_match_idx on public.match_queue(topic_id,mode,intent,created_at) where status='waiting';
create table public.feedback (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.sessions(id),
 user_id uuid not null references public.profiles(id), rating integer not null check(rating between 1 and 5),
 comment text not null default '' check(char_length(comment)<=1000), created_at timestamptz not null default now(),
 unique(session_id,user_id)
);
create table public.blocks (
 blocker_id uuid not null references public.profiles(id), blocked_id uuid not null references public.profiles(id),
 created_at timestamptz not null default now(), primary key(blocker_id,blocked_id), check(blocker_id<>blocked_id)
);
create index blocks_reverse_idx on public.blocks(blocked_id,blocker_id);
create table public.reports (
 id uuid primary key default gen_random_uuid(), session_id uuid not null references public.sessions(id),
 reporter_id uuid not null references public.profiles(id), reported_id uuid not null references public.profiles(id),
 reason text not null check(reason in ('harassment','spam','inappropriate_content','other')),
 details text not null check(char_length(details) between 10 and 2000),
 created_at timestamptz not null default now(), check(reporter_id<>reported_id)
);
create index reports_reporter_idx on public.reports(reporter_id,created_at desc);
create table public.notifications (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id),
 title text not null, body text not null, href text not null check(href like '/app%'),
 read_at timestamptz, created_at timestamptz not null default now()
);
create index notifications_user_time_idx on public.notifications(user_id,created_at desc);

-- These small private helpers prevent recursive RLS without exposing privileged RPCs.
create function private.is_member(p_session uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.sessions s where s.id=p_session and auth.uid() in(s.learner_id,s.helper_id));
$$;
create function private.can_contact(p_other uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and p_other<>auth.uid() and not exists(
 select 1 from public.blocks b where (b.blocker_id=auth.uid() and b.blocked_id=p_other) or (b.blocker_id=p_other and b.blocked_id=auth.uid()));
$$;
create function private.can_message(p_conversation uuid) returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null and exists(select 1 from public.conversations c join public.sessions s on s.id=c.session_id
 where c.id=p_conversation and s.status='active' and auth.uid() in(s.learner_id,s.helper_id)
 and private.can_contact(case when s.learner_id=auth.uid() then s.helper_id else s.learner_id end));
$$;
create function private.new_user() returns trigger language plpgsql security definer set search_path='' as $$
 begin
 insert into public.profiles(id,full_name,role_preference) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),80),case when new.raw_user_meta_data->>'role_preference'='helper' then 'helper' else 'learner' end);
 return new;
 end;
$$;
create trigger on_talkwise_signup after insert on auth.users for each row execute function private.new_user();

create function private.make_session(p_learner uuid,p_helper uuid,p_topic_id text,p_topic text,p_mode text) returns uuid
 language plpgsql security definer set search_path='' as $$
 declare sid uuid;
 begin
 if auth.uid() is null or auth.uid() not in(p_learner,p_helper) then raise exception 'Sign in to start a session.'; end if;
 insert into public.sessions(learner_id,helper_id,topic_id,topic,mode) values(p_learner,p_helper,p_topic_id,p_topic,p_mode) returning id into sid;
 insert into public.conversations(session_id) values(sid);
 insert into public.notifications(user_id,title,body,href) values
 (p_learner,'Your learning room is ready',p_topic,'/app/rooms/'||sid),(p_helper,'Your learning room is ready',p_topic,'/app/rooms/'||sid);
 return sid;
 end;
$$;
create function private.save_profile(p_data jsonb) returns public.profiles language plpgsql security definer set search_path='' as $$
 declare uid uuid:=auth.uid(); result public.profiles; v_skills text[]; v_preferred text[]; v_modes text[]; v_interests text[];
 begin
 if uid is null then raise exception 'Sign in to update your profile.'; end if;
 if length(btrim(p_data->>'full_name')) not between 2 and 80 or length(coalesce(p_data->>'bio',''))>500
 or coalesce(p_data->>'role_preference','') not in('learner','helper','both') then raise exception 'Check your profile details.'; end if;
 v_skills:=array(select distinct jsonb_array_elements_text(p_data->'skills'));
 v_preferred:=array(select distinct jsonb_array_elements_text(p_data->'preferred_topics'));
 v_modes:=array(select distinct jsonb_array_elements_text(p_data->'modes'));
 v_interests:=array(select jsonb_array_elements_text(p_data->'interests'));
 if cardinality(v_skills)>12 or cardinality(v_preferred) not between 1 and 12 or cardinality(v_modes) not between 1 and 3
 or not(v_modes <@ array['text','voice','video']) or cardinality(v_interests)>8
 or exists(select 1 from unnest(v_interests) x where length(x) not between 1 and 40)
 or exists(select 1 from unnest(v_skills||v_preferred) x where not exists(select 1 from public.topics t where t.id=x))
 or (p_data->>'role_preference'<>'learner' and cardinality(v_skills)=0)
 then raise exception 'Choose valid topics, expertise, and communication preferences.'; end if;
 if p_data->>'avatar_path' is not null and (p_data->>'avatar_path' not like uid::text||'/%'
 or not exists(select 1 from storage.objects where bucket_id='avatars' and name=p_data->>'avatar_path'))
 then raise exception 'Upload your own profile photo first.'; end if;
 update public.profiles set full_name=btrim(p_data->>'full_name'),bio=coalesce(p_data->>'bio',''),avatar_path=p_data->>'avatar_path',
 interests=v_interests,preferred_topics=v_preferred,modes=v_modes,role_preference=p_data->>'role_preference',available=coalesce((p_data->>'available')::boolean,true),
 onboarding_completed=true,updated_at=now() where id=uid returning * into result;
 if result.id is null then raise exception 'Profile not found. Please contact the project owner.'; end if;
 delete from public.user_skills where profile_id=uid;
 insert into public.user_skills(profile_id,topic_id) select uid,unnest(v_skills);
 update public.match_queue set status='cancelled',updated_at=now() where user_id=uid and status='waiting';
 return result;
 end;
$$;
create function private.create_request(p_helper uuid,p_topic_id text,p_topic text,p_description text,p_mode text) returns uuid
 language plpgsql security definer set search_path='' as $$
 declare rid uuid; uid uuid:=auth.uid();
 begin
 if uid is null or not exists(select 1 from public.profiles where id=uid and onboarding_completed) then raise exception 'Complete your profile first.'; end if;
 if not private.can_contact(p_helper) then raise exception 'This participant is not available for contact.'; end if;
 if length(btrim(p_topic)) not between 3 and 120 or length(btrim(p_description)) not between 10 and 1500 then raise exception 'Describe the topic and what you need help with.'; end if;
 if not exists(select 1 from public.profiles p join public.user_skills k on k.profile_id=p.id
 where p.id=p_helper and k.topic_id=p_topic_id and p.onboarding_completed and p.available and p.role_preference in('helper','both') and p_mode=any(p.modes))
 then raise exception 'This helper is not available for this topic or mode.'; end if;
 perform 1 from public.profiles where id=uid for update;
 if (select count(*) from public.learning_requests where learner_id=uid and status='pending')>=10 then raise exception 'You already have ten pending requests. Cancel one before sending another.'; end if;
 insert into public.learning_requests(learner_id,helper_id,topic_id,topic,description,mode)
 values(uid,p_helper,p_topic_id,btrim(p_topic),btrim(p_description),p_mode) returning id into rid;
 insert into public.notifications(user_id,title,body,href) values(p_helper,'A new learning request',p_topic,'/app/requests');
 return rid;
 end;
$$;
create function private.respond_request(p_id uuid,p_action text) returns uuid language plpgsql security definer set search_path='' as $$
 declare r public.learning_requests; sid uuid; uid uuid:=auth.uid();
 begin
 if uid is null then raise exception 'Sign in to manage requests.'; end if;
 select * into r from public.learning_requests where id=p_id and uid in(learner_id,helper_id) for update;
 if r.id is null then raise exception 'Request not found.'; end if;
 if p_action in('accept','reject') and r.helper_id<>uid or p_action='cancel' and r.learner_id<>uid
 or p_action not in('accept','reject','cancel') then raise exception 'You cannot perform this request action.'; end if;
 if r.status='accepted' and p_action='accept' then return r.session_id; end if;
 if r.status<>'pending' then raise exception 'This request has already been resolved.'; end if;
 if p_action='accept' then
 if not private.can_contact(r.learner_id) then raise exception 'This participant is not available for contact.'; end if;
 sid:=private.make_session(r.learner_id,r.helper_id,r.topic_id,r.topic,r.mode);
 end if;
 update public.learning_requests set status=case p_action when 'accept' then 'accepted' when 'reject' then 'rejected' else 'cancelled' end,
 session_id=sid,updated_at=now() where id=p_id;
 insert into public.notifications(user_id,title,body,href) values(case when uid=r.helper_id then r.learner_id else r.helper_id end,
 'Learning request '||case p_action when 'accept' then 'accepted' when 'reject' then 'declined' else 'cancelled' end,r.topic,'/app/requests');
 return sid;
 end;
$$;
create function private.join_queue(p_topic text,p_intent text,p_mode text) returns public.match_queue language plpgsql security definer set search_path='' as $$
 declare uid uuid:=auth.uid(); other public.match_queue; mine public.match_queue; sid uuid; title text;
 begin
 if uid is null or p_intent not in('learner','helper') or p_mode not in('text','voice','video') then raise exception 'Choose a valid topic, intent, and mode.'; end if;
 if not exists(select 1 from public.profiles where id=uid and onboarding_completed and available and p_mode=any(modes))
 then raise exception 'Complete your profile and enable availability and this communication mode in Settings.'; end if;
 select name into title from public.topics where id=p_topic;
 if title is null then raise exception 'Choose a topic from the list.'; end if;
 if p_intent='helper' and not exists(select 1 from public.user_skills k join public.profiles p on p.id=k.profile_id
 where k.profile_id=uid and k.topic_id=p_topic and p.role_preference in('helper','both')) then raise exception 'Add this topic to your helper expertise in Settings first.'; end if;
 perform pg_advisory_xact_lock(hashtext(p_topic||':'||p_mode));
 perform 1 from public.profiles where id=uid for update;
 update public.match_queue set status='expired',updated_at=now() where user_id=uid and status='waiting' and expires_at<=now();
 select * into mine from public.match_queue where user_id=uid and status='waiting' for update;
 if mine.id is not null and mine.topic_id=p_topic and mine.intent=p_intent and mine.mode=p_mode then return mine; end if;
 update public.match_queue set status='cancelled',updated_at=now() where user_id=uid and status='waiting';
 insert into public.match_queue(user_id,topic_id,intent,mode) values(uid,p_topic,p_intent,p_mode) returning * into mine;
 select q.* into other from public.match_queue q join public.profiles p on p.id=q.user_id
 where q.user_id<>uid and q.status='waiting' and q.topic_id=p_topic and q.mode=p_mode and q.intent<>p_intent
 and q.expires_at>now() and p.onboarding_completed and p.available and p_mode=any(p.modes) and private.can_contact(q.user_id)
 and (q.intent='learner' or (p.role_preference in('helper','both') and exists(select 1 from public.user_skills k where k.profile_id=p.id and k.topic_id=p_topic)))
 order by q.created_at limit 1 for update of q skip locked;
 if other.id is not null then
 sid:=private.make_session(case when p_intent='learner' then uid else other.user_id end,
 case when p_intent='helper' then uid else other.user_id end,p_topic,title,p_mode);
 update public.match_queue set status='matched',session_id=sid,updated_at=now() where id in(mine.id,other.id);
 select * into mine from public.match_queue where id=mine.id;
 end if;
 return mine;
 end;
$$;
create function private.cancel_queue() returns void language plpgsql security definer set search_path='' as $$
 begin
 if auth.uid() is null then raise exception 'Sign in first.'; end if;
 update public.match_queue set status='cancelled',updated_at=now() where user_id=auth.uid() and status='waiting';
 end;
$$;
create function private.finish_session(p_session uuid) returns void language plpgsql security definer set search_path='' as $$
 begin
 if not private.is_member(p_session) then raise exception 'Session not found.'; end if;
 update public.sessions set status='completed',ended_at=now(),closed_by=auth.uid() where id=p_session and status='active';
 end;
$$;
create function private.block_user(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
 declare uid uuid:=auth.uid();
 begin
 if uid is null or p_user=uid or not exists(select 1 from public.profiles where id=p_user) then raise exception 'Choose a valid participant.'; end if;
 insert into public.blocks(blocker_id,blocked_id) values(uid,p_user) on conflict do nothing;
 update public.sessions set status='completed',ended_at=now(),closed_by=uid
 where status='active' and ((learner_id=uid and helper_id=p_user) or (learner_id=p_user and helper_id=uid));
 update public.learning_requests set status='cancelled',updated_at=now()
 where status='pending' and ((learner_id=uid and helper_id=p_user) or (learner_id=p_user and helper_id=uid));
 end;
$$;
create function private.submit_feedback(p_session uuid,p_rating integer,p_comment text) returns void language plpgsql security definer set search_path='' as $$
 begin
 if not private.is_member(p_session) or not exists(select 1 from public.sessions where id=p_session and status='completed')
 then raise exception 'Complete this session before leaving feedback.'; end if;
 if p_rating not between 1 and 5 or length(coalesce(p_comment,''))>1000 then raise exception 'Choose a rating from one to five.'; end if;
 insert into public.feedback(session_id,user_id,rating,comment) values(p_session,auth.uid(),p_rating,coalesce(p_comment,''))
 on conflict(session_id,user_id) do update set rating=excluded.rating,comment=excluded.comment;
 end;
$$;
create function private.submit_report(p_session uuid,p_reason text,p_details text) returns void language plpgsql security definer set search_path='' as $$
 declare other uuid;
 begin
 if not private.is_member(p_session) then raise exception 'Session not found.'; end if;
 if p_reason not in('harassment','spam','inappropriate_content','other') or length(btrim(p_details)) not between 10 and 2000
 then raise exception 'Choose a reason and describe what happened.'; end if;
 select case when learner_id=auth.uid() then helper_id else learner_id end into other from public.sessions where id=p_session;
 insert into public.reports(session_id,reporter_id,reported_id,reason,details) values(p_session,auth.uid(),other,p_reason,btrim(p_details));
 end;
$$;

-- The exposed RPCs are SECURITY INVOKER. Private implementations check auth.uid().
create function public.save_profile(p_data jsonb) returns public.profiles language sql security invoker set search_path='' as $$select private.save_profile(p_data);$$;
create function public.create_request(p_helper uuid,p_topic_id text,p_topic text,p_description text,p_mode text) returns uuid language sql security invoker set search_path='' as $$select private.create_request(p_helper,p_topic_id,p_topic,p_description,p_mode);$$;
create function public.respond_request(p_id uuid,p_action text) returns uuid language sql security invoker set search_path='' as $$select private.respond_request(p_id,p_action);$$;
create function public.join_queue(p_topic text,p_intent text,p_mode text) returns public.match_queue language sql security invoker set search_path='' as $$select private.join_queue(p_topic,p_intent,p_mode);$$;
create function public.cancel_queue() returns void language sql security invoker set search_path='' as $$select private.cancel_queue();$$;
create function public.finish_session(p_session uuid) returns void language sql security invoker set search_path='' as $$select private.finish_session(p_session);$$;
create function public.block_user(p_user uuid) returns void language sql security invoker set search_path='' as $$select private.block_user(p_user);$$;
create function public.submit_feedback(p_session uuid,p_rating integer,p_comment text) returns void language sql security invoker set search_path='' as $$select private.submit_feedback(p_session,p_rating,p_comment);$$;
create function public.submit_report(p_session uuid,p_reason text,p_details text) returns void language sql security invoker set search_path='' as $$select private.submit_report(p_session,p_reason,p_details);$$;

revoke all on all tables in schema public from anon,authenticated;
revoke execute on all functions in schema private from public,anon,authenticated;
grant execute on function private.is_member(uuid),private.can_contact(uuid),private.can_message(uuid),
 private.save_profile(jsonb),private.create_request(uuid,text,text,text,text),private.respond_request(uuid,text),
 private.join_queue(text,text,text),private.cancel_queue(),private.finish_session(uuid),private.block_user(uuid),
 private.submit_feedback(uuid,integer,text),private.submit_report(uuid,text,text) to authenticated;
revoke execute on function public.save_profile(jsonb),public.create_request(uuid,text,text,text,text),public.respond_request(uuid,text),
 public.join_queue(text,text,text),public.cancel_queue(),public.finish_session(uuid),public.block_user(uuid),
 public.submit_feedback(uuid,integer,text),public.submit_report(uuid,text,text) from public,anon;
grant execute on function public.save_profile(jsonb),public.create_request(uuid,text,text,text,text),public.respond_request(uuid,text),
 public.join_queue(text,text,text),public.cancel_queue(),public.finish_session(uuid),public.block_user(uuid),
 public.submit_feedback(uuid,integer,text),public.submit_report(uuid,text,text) to authenticated;
grant select on public.topics to anon,authenticated;
grant select on public.profiles,public.user_skills,public.learning_requests,public.sessions,public.conversations,public.messages,
 public.match_queue,public.feedback,public.blocks,public.reports,public.notifications to authenticated;
grant insert(id,conversation_id,sender_id,body) on public.messages to authenticated;
grant update(read_at) on public.notifications to authenticated;
grant delete on public.blocks to authenticated;

alter table public.profiles enable row level security;
alter table public.topics enable row level security;
alter table public.user_skills enable row level security;
alter table public.sessions enable row level security;
alter table public.learning_requests enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.match_queue enable row level security;
alter table public.feedback enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.notifications enable row level security;
create policy topics_read on public.topics for select to anon,authenticated using(true);
create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()) or (onboarding_completed and private.can_contact(id)));
create policy skills_read on public.user_skills for select to authenticated using(profile_id=(select auth.uid()) or private.can_contact(profile_id));
create policy sessions_read on public.sessions for select to authenticated using((select auth.uid()) in(learner_id,helper_id));
create policy requests_read on public.learning_requests for select to authenticated using((select auth.uid()) in(learner_id,helper_id));
create policy conversation_read on public.conversations for select to authenticated using(private.is_member(session_id));
create policy message_read on public.messages for select to authenticated using(exists(select 1 from public.conversations c where c.id=conversation_id and private.is_member(c.session_id)));
create policy message_insert on public.messages for insert to authenticated with check(sender_id=(select auth.uid()) and private.can_message(conversation_id));
create policy queue_read on public.match_queue for select to authenticated using(user_id=(select auth.uid()));
create policy feedback_read on public.feedback for select to authenticated using(user_id=(select auth.uid()));
create policy blocks_read on public.blocks for select to authenticated using(blocker_id=(select auth.uid()));
create policy blocks_delete on public.blocks for delete to authenticated using(blocker_id=(select auth.uid()));
create policy reports_read on public.reports for select to authenticated using(reporter_id=(select auth.uid()));
create policy notification_read on public.notifications for select to authenticated using(user_id=(select auth.uid()));
create policy notification_update on public.notifications for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('avatars','avatars',false,3145728,array['image/jpeg','image/png','image/webp']);
create policy avatar_read on storage.objects for select to authenticated using(bucket_id='avatars' and (
 (storage.foldername(name))[1]=(select auth.uid())::text or exists(select 1 from public.profiles p where p.avatar_path=name and p.onboarding_completed)));
create policy avatar_insert on storage.objects for insert to authenticated with check(bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);
create policy avatar_delete on storage.objects for delete to authenticated using(bucket_id='avatars' and (storage.foldername(name))[1]=(select auth.uid())::text);

alter publication supabase_realtime add table public.messages,public.learning_requests,public.sessions,public.match_queue,public.notifications;
commit;
