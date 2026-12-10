import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { usernameToSyntheticEmail } from "@/lib/auth/username";

export type Client = SupabaseClient<Database>;
export type Member = { id: string; username: string; client: Client };

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL!;
const opts = { auth: { persistSession: false, autoRefreshToken: false } };

export const admin = (): Client => createClient<Database>(url(), process.env.SUPABASE_SERVICE_ROLE_KEY!, opts);
export const anon = (): Client => createClient<Database>(url(), process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, opts);

const created: string[] = [];
export const PASSWORD = "testPass123";

export async function topicId(slug: string): Promise<string> {
  const { data, error } = await admin().from("topics").select("id").eq("slug", slug).single();
  if (error) throw error;
  return data.id;
}

/** Creates an onboarded member and returns a client signed in as them. */
export async function createMember(opts: {
  learn?: string[];
  teach?: { slug: string; level?: "beginner" | "intermediate" | "advanced" }[];
  available?: boolean;
  name?: string;
}): Promise<Member> {
  const username = `t_${randomBytes(5).toString("hex")}`;
  const svc = admin();
  const { data, error } = await svc.auth.admin.createUser({
    email: usernameToSyntheticEmail(username),
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { username },
  });
  if (error || !data.user) throw error ?? new Error("createUser failed");
  created.push(data.user.id);
  const client = await signIn(username);
  const id = data.user.id;

  await client.from("profiles").update({ display_name: opts.name ?? username }).eq("id", id);
  const rows = [
    ...(await Promise.all((opts.learn ?? []).map(async (s) => ({ user_id: id, topic_id: await topicId(s), relationship_type: "learn", skill_level: "beginner" })))),
    ...(await Promise.all(
      (opts.teach ?? []).map(async (t) => ({ user_id: id, topic_id: await topicId(t.slug), relationship_type: "teach", skill_level: t.level ?? "advanced" })),
    )),
  ];
  if (rows.length) {
    const { error: e } = await client.from("user_topics").insert(rows);
    if (e) throw e;
    const { error: e2 } = await client.rpc("complete_onboarding");
    if (e2) throw e2;
  }
  await client.from("user_preferences").update({ languages: ["English"] }).eq("user_id", id);
  if (opts.available) await client.from("profiles").update({ availability: "available" }).eq("id", id);
  return { id, username, client };
}

export async function signIn(username: string, password = PASSWORD): Promise<Client> {
  const client = anon();
  const { error } = await client.auth.signInWithPassword({ email: usernameToSyntheticEmail(username), password });
  if (error) throw error;
  return client;
}

/** Learner requests help from helper "now", helper accepts; returns the session id. */
export async function makeSession(learner: Member, helper: Member, topicSlug: string): Promise<string> {
  const { data: reqId, error } = await learner.client.rpc("create_match_request", {
    p_helper_id: helper.id,
    p_topic_id: await topicId(topicSlug),
    p_learning_objective: "Integration test objective",
  });
  if (error) throw error;
  const { data: sessionId, error: e2 } = await helper.client.rpc("respond_to_request", { p_request_id: reqId!, p_accept: true });
  if (e2) throw e2;
  return sessionId as string;
}

export async function cleanup() {
  const svc = admin();
  for (const id of created.splice(0)) await svc.auth.admin.deleteUser(id);
}
