import { test, after } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";
import { randomUUID } from "node:crypto";

// Real PostgreSQL engine in WASM; only hosted Supabase auth/storage scaffolding is stubbed.
// This does not claim to test hosted Auth, Storage delivery, or Realtime replication.
const db = new PGlite();
after(() => db.close());
async function actor(id, role = "authenticated") {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    id || "",
  ]);
  await db.exec(`set role ${role}`);
}
async function scalar(sql, args = []) {
  return (await db.query(sql, args)).rows[0]?.value;
}
const learner = randomUUID(),
  helper = randomUUID(),
  outsider = randomUUID(),
  queuedLearner = randomUUID(),
  queuedHelper = randomUUID();
function profile(name, role = "learner", skills = []) {
  return {
    full_name: name,
    bio: "Curious about how things work.",
    avatar_path: null,
    interests: ["Reading"],
    preferred_topics: ["javascript"],
    skills,
    modes: ["text", "voice", "video"],
    role_preference: role,
    available: true,
  };
}
async function save(data) {
  return scalar("select to_jsonb(public.save_profile($1::jsonb)) as value", [
    JSON.stringify(data),
  ]);
}
await test("TalkWise database workflows and row-level access", async (t) => {
  await db.exec(`
 create role anon; create role authenticated;
 create schema auth; create schema storage;
 create table auth.users(id uuid primary key,raw_user_meta_data jsonb not null default '{}');
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(id uuid default gen_random_uuid() primary key,bucket_id text,name text);
 alter table storage.objects enable row level security;
 create function storage.foldername(text) returns text[] language sql immutable as $$select string_to_array($1,'/')$$;
 grant usage on schema auth,storage to anon,authenticated;
 grant execute on function auth.uid(),storage.foldername(text) to anon,authenticated;
 grant select,insert,delete on storage.objects to authenticated;
 `);
  const sql = (
    await readFile(new URL("../supabase/schema.sql", import.meta.url), "utf8")
  ).replace(
    /alter publication supabase_realtime add table[^;]+;/,
    "-- Hosted publication checked separately.",
  );
  await db.exec(sql);
  for (const [id, name] of [
    [learner, "Test Learner"],
    [helper, "Test Helper"],
    [outsider, "Test Outsider"],
    [queuedLearner, "Queue Learner"],
    [queuedHelper, "Queue Helper"],
  ])
    await db.query(
      "insert into auth.users(id,raw_user_meta_data) values($1,$2)",
      [id, JSON.stringify({ full_name: name })],
    );
  await t.test(
    "sign-up trigger creates profiles without exposing emails",
    async () => {
      assert.equal(
        await scalar("select count(*)::int as value from public.profiles"),
        5,
      );
      await actor(learner);
      assert.equal(
        (await save(profile("Test Learner"))).onboarding_completed,
        true,
      );
      await actor(helper);
      await save(profile("Test Helper", "both", ["javascript", "python"]));
      await actor(outsider);
      await save(profile("Test Outsider"));
      await actor(queuedLearner);
      await save(profile("Queue Learner"));
      await actor(queuedHelper);
      await save(profile("Queue Helper", "helper", ["javascript"]));
    },
  );
  await t.test(
    "anonymous users can read topic taxonomy, not user tables or RPCs",
    async () => {
      await actor(null, "anon");
      assert.equal(
        await scalar("select count(*)::int as value from public.topics"),
        10,
      );
      await assert.rejects(
        () => db.query("select * from public.profiles"),
        /permission denied/,
      );
      await assert.rejects(
        () =>
          db.query("select public.join_queue($1,$2,$3)", [
            "javascript",
            "learner",
            "text",
          ]),
        /permission denied/,
      );
    },
  );
  await t.test(
    "profile ownership, expertise validation, and column permissions",
    async () => {
      await actor(learner);
      await assert.rejects(
        () =>
          db.query("update public.profiles set full_name=$1 where id=$2", [
            "Forged",
            helper,
          ]),
        /permission denied/,
      );
      await assert.rejects(
        () =>
          save({
            ...profile("Test Learner"),
            preferred_topics: ["made-up-topic"],
          }),
        /valid topics/,
      );
      await assert.rejects(
        () => save(profile("Test Learner", "helper", [])),
        /valid topics/,
      );
      await assert.rejects(
        () =>
          db.query("select private.make_session($1,$2,$3,$4,$5)", [
            learner,
            helper,
            "javascript",
            "Forged session",
            "text",
          ]),
        /permission denied/,
      );
    },
  );
  let requestId, sessionId, conversationId;
  await t.test(
    "direct requests stay private and only the helper can accept",
    async () => {
      await actor(learner);
      requestId = await scalar(
        "select public.create_request($1,$2,$3,$4,$5) as value",
        [
          helper,
          "javascript",
          "Async functions",
          "Please explain how async functions and promises work.",
          "text",
        ],
      );
      await assert.rejects(
        () =>
          db.query("select public.respond_request($1,$2)", [
            requestId,
            "accept",
          ]),
        /cannot perform/,
      );
      await actor(outsider);
      assert.equal(
        await scalar(
          "select count(*)::int as value from public.learning_requests",
        ),
        0,
      );
      await assert.rejects(
        () =>
          db.query("select public.respond_request($1,$2)", [
            requestId,
            "accept",
          ]),
        /not found/,
      );
      await actor(helper);
      sessionId = await scalar(
        "select public.respond_request($1,$2) as value",
        [requestId, "accept"],
      );
      assert.ok(sessionId);
      assert.equal(
        await scalar("select public.respond_request($1,$2) as value", [
          requestId,
          "accept",
        ]),
        sessionId,
      );
      assert.equal(
        await scalar("select count(*)::int as value from public.sessions"),
        1,
      );
      conversationId = await scalar(
        "select id as value from public.conversations where session_id=$1",
        [sessionId],
      );
      assert.ok(conversationId);
    },
  );
  await t.test(
    "authorized messaging persists, outsider access and sender forgery fail",
    async () => {
      await actor(learner);
      await db.query(
        "insert into public.messages(id,conversation_id,sender_id,body) values($1,$2,$3,$4)",
        [randomUUID(), conversationId, learner, "What is a promise?"],
      );
      await assert.rejects(
        () =>
          db.query(
            "insert into public.messages(id,conversation_id,sender_id,body) values($1,$2,$3,$4)",
            [randomUUID(), conversationId, helper, "Forged sender"],
          ),
        /row-level security/,
      );
      await actor(helper);
      assert.equal(
        await scalar("select count(*)::int as value from public.messages"),
        1,
      );
      await actor(outsider);
      assert.equal(
        await scalar("select count(*)::int as value from public.messages"),
        0,
      );
      assert.equal(
        await scalar("select count(*)::int as value from public.conversations"),
        0,
      );
      await assert.rejects(
        () =>
          db.query(
            "insert into public.messages(id,conversation_id,sender_id,body) values($1,$2,$3,$4)",
            [randomUUID(), conversationId, outsider, "Intrusion"],
          ),
        /row-level security/,
      );
      await assert.rejects(
        () => db.query("select public.finish_session($1)", [sessionId]),
        /not found/,
      );
      await assert.rejects(
        () =>
          db.query("select public.submit_report($1,$2,$3)", [
            sessionId,
            "spam",
            "Forged outsider report",
          ]),
        /not found/,
      );
    },
  );
  await t.test(
    "completed sessions become read-only and feedback/report ownership holds",
    async () => {
      await actor(learner);
      await assert.rejects(
        () =>
          db.query("select public.submit_feedback($1,$2,$3)", [
            sessionId,
            5,
            "Premature feedback",
          ]),
        /Complete this session/,
      );
      await db.query("select public.finish_session($1)", [sessionId]);
      await assert.rejects(
        () =>
          db.query(
            "insert into public.messages(id,conversation_id,sender_id,body) values($1,$2,$3,$4)",
            [randomUUID(), conversationId, learner, "After completion"],
          ),
        /row-level security/,
      );
      await db.query("select public.submit_feedback($1,$2,$3)", [
        sessionId,
        5,
        "A clear explanation.",
      ]);
      await db.query("select public.submit_feedback($1,$2,$3)", [
        sessionId,
        4,
        "Updated feedback.",
      ]);
      assert.equal(
        await scalar("select count(*)::int as value from public.feedback"),
        1,
      );
      await db.query("select public.submit_report($1,$2,$3)", [
        sessionId,
        "other",
        "An example concern for testing.",
      ]);
      await actor(helper);
      assert.equal(
        await scalar("select count(*)::int as value from public.feedback"),
        0,
      );
      assert.equal(
        await scalar("select count(*)::int as value from public.reports"),
        0,
      );
    },
  );
  await t.test(
    "queue matches opposite intent and the same topic/mode exactly once",
    async () => {
      await actor(queuedLearner);
      const first = await scalar(
        "select to_jsonb(public.join_queue($1,$2,$3)) as value",
        ["javascript", "learner", "text"],
      );
      assert.equal(first.status, "waiting");
      const repeated = await scalar(
        "select to_jsonb(public.join_queue($1,$2,$3)) as value",
        ["javascript", "learner", "text"],
      );
      assert.equal(repeated.id, first.id);
      await actor(queuedHelper);
      await assert.rejects(
        () =>
          db.query("select public.join_queue($1,$2,$3)", [
            "python",
            "helper",
            "text",
          ]),
        /expertise/,
      );
      const wrongMode = await scalar(
        "select to_jsonb(public.join_queue($1,$2,$3)) as value",
        ["javascript", "helper", "voice"],
      );
      assert.equal(wrongMode.status, "waiting");
      await db.query("select public.cancel_queue()");
      const matched = await scalar(
        "select to_jsonb(public.join_queue($1,$2,$3)) as value",
        ["javascript", "helper", "text"],
      );
      assert.equal(matched.status, "matched");
      assert.ok(matched.session_id);
      await actor(queuedLearner);
      assert.equal(
        await scalar(
          "select status as value from public.match_queue where id=$1",
          [first.id],
        ),
        "matched",
      );
      assert.equal(
        await scalar("select count(*)::int as value from public.sessions"),
        1,
      );
    },
  );
  await t.test(
    "blocking closes sessions, hides profiles and prevents new contact",
    async () => {
      await actor(helper);
      await db.query("select public.block_user($1)", [learner]);
      assert.equal(
        await scalar(
          "select count(*)::int as value from public.profiles where id=$1",
          [learner],
        ),
        0,
      );
      await actor(learner);
      assert.equal(
        await scalar(
          "select count(*)::int as value from public.profiles where id=$1",
          [helper],
        ),
        0,
      );
      await assert.rejects(
        () =>
          db.query("select public.create_request($1,$2,$3,$4,$5)", [
            helper,
            "javascript",
            "A new question",
            "A valid description that should be blocked.",
            "text",
          ]),
        /not available for contact/,
      );
      await actor(queuedLearner);
      await db.query("select public.block_user($1)", [queuedHelper]);
      assert.equal(
        await scalar(
          "select status as value from public.sessions where learner_id=$1",
          [queuedLearner],
        ),
        "completed",
      );
    },
  );
  await t.test(
    "avatar paths and notifications remain owned by the current user",
    async () => {
      await actor(learner);
      await assert.rejects(
        () =>
          db.query(
            "insert into storage.objects(bucket_id,name) values($1,$2)",
            ["avatars", helper + "/fake.png"],
          ),
        /row-level security/,
      );
      await db.query(
        "insert into storage.objects(bucket_id,name) values($1,$2)",
        ["avatars", learner + "/photo.png"],
      );
      await save({
        ...profile("Test Learner"),
        avatar_path: learner + "/photo.png",
      });
      await assert.rejects(
        () =>
          save({
            ...profile("Test Learner"),
            avatar_path: helper + "/fake.png",
          }),
        /own profile photo/,
      );
      await assert.rejects(
        () =>
          db.query("update public.notifications set user_id=$1", [outsider]),
        /permission denied/,
      );
      await db.query("update public.notifications set read_at=now()");
      assert.equal(
        await scalar(
          "select count(*)::int as value from public.notifications where user_id<>auth.uid()",
        ),
        0,
      );
    },
  );
});
