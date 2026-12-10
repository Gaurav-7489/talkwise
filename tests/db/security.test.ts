import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { admin, anon, cleanup, createMember, makeSession, type Member } from "./helpers";

let learner: Member;
let helper: Member;
let outsider: Member;
let sessionId: string;
let conversationId: string;

beforeAll(async () => {
  helper = await createMember({ teach: [{ slug: "python" }], available: true, name: "Helper" });
  learner = await createMember({ learn: ["python"], name: "Learner" });
  outsider = await createMember({ learn: ["physics"], name: "Outsider" });
  sessionId = await makeSession(learner, helper, "python");
  const { data } = await learner.client.from("sessions").select("conversation_id").eq("id", sessionId).single();
  conversationId = data!.conversation_id!;
  await learner.client.from("messages").insert({ conversation_id: conversationId, sender_id: learner.id, content: "private hello" });
});
afterAll(cleanup);

describe("anonymous visitors", () => {
  it.each(["profiles", "user_preferences", "messages", "sessions", "match_requests", "notifications", "reports", "feedback", "calls"] as const)(
    "cannot read %s",
    async (table) => {
      const { data, error } = await anon().from(table).select("id").limit(1);
      // Either a permission error or zero rows; never data.
      expect(error !== null || (data ?? []).length === 0).toBe(true);
    },
  );
  it("cannot call member RPCs", async () => {
    const { error } = await anon().rpc("discover_helpers", {});
    expect(error).not.toBeNull();
  });
});

describe("row level security between members", () => {
  it("an outsider cannot read another pair's messages", async () => {
    const { data } = await outsider.client.from("messages").select("id").eq("conversation_id", conversationId);
    expect(data).toEqual([]);
  });
  it("members of the conversation can read its messages", async () => {
    const { data } = await helper.client.from("messages").select("content").eq("conversation_id", conversationId);
    expect(data?.map((m) => m.content)).toContain("private hello");
  });
  it("an outsider cannot post into another conversation", async () => {
    const { error } = await outsider.client.from("messages").insert({ conversation_id: conversationId, sender_id: outsider.id, content: "intrusion" });
    expect(error).not.toBeNull();
  });
  it("a member cannot impersonate another sender", async () => {
    const { error } = await learner.client.from("messages").insert({ conversation_id: conversationId, sender_id: helper.id, content: "spoof" });
    expect(error).not.toBeNull();
  });
  it("an outsider cannot read the session, request or call rows", async () => {
    expect((await outsider.client.from("sessions").select("id").eq("id", sessionId)).data).toEqual([]);
    expect((await outsider.client.from("match_requests").select("id").eq("learner_id", learner.id)).data).toEqual([]);
  });
  it("members only see their own preferences and notifications", async () => {
    expect((await outsider.client.from("user_preferences").select("user_id").eq("user_id", learner.id)).data).toEqual([]);
    expect((await outsider.client.from("notifications").select("id").eq("user_id", helper.id)).data).toEqual([]);
  });
  it("cannot read the private last_seen_at column", async () => {
    const { error } = await outsider.client.from("profiles").select("last_seen_at").eq("id", learner.id);
    expect(error).not.toBeNull();
  });
  it("cannot change another member's profile", async () => {
    await outsider.client.from("profiles").update({ display_name: "Hacked" }).eq("id", learner.id);
    const { data } = await admin().from("profiles").select("display_name").eq("id", learner.id).single();
    expect(data?.display_name).toBe("Learner");
  });
  it("cannot escalate their own role, status or rating", async () => {
    for (const patch of [{ role: "admin" }, { account_status: "active" }, { rating_avg: 5 }, { username: "renamed" }] as const) {
      const { error } = await outsider.client.from("profiles").update(patch as never).eq("id", outsider.id);
      expect(error, JSON.stringify(patch)).not.toBeNull();
    }
    const { data } = await admin().from("profiles").select("role").eq("id", outsider.id).single();
    expect(data?.role).toBe("user");
  });
  it("cannot write sessions, feedback or notifications directly", async () => {
    expect((await learner.client.from("sessions").update({ status: "completed" }).eq("id", sessionId)).error).not.toBeNull();
    expect(
      (
        await learner.client
          .from("feedback")
          .insert({ session_id: sessionId, reviewer_id: learner.id, reviewed_user_id: helper.id, rating: 5, helpfulness: 5, communication_quality: 5 })
      ).error,
    ).not.toBeNull();
    expect((await learner.client.from("notifications").insert({ user_id: helper.id, type: "account", title: "x" })).error).not.toBeNull();
  });
  it("non-admins cannot use admin functions", async () => {
    for (const [fn, args] of [
      ["admin_stats", {}],
      ["admin_list_users", {}],
      ["admin_set_account_status", { p_user_id: learner.id, p_status: "suspended", p_reason: "x" }],
    ] as const) {
      const { error } = await outsider.client.rpc(fn as "admin_stats", args as never);
      expect(error?.message, fn).toBe("forbidden");
    }
  });
  it("cannot invoke service-only rate limiter", async () => {
    const { error } = await outsider.client.rpc("hit_rate_limit", { p_key: "x", p_max: 1, p_window_seconds: 60 });
    expect(error).not.toBeNull();
  });
});

async function joinPrivate(client: Member["client"], topic: string): Promise<string> {
  const { data } = await client.auth.getSession();
  await client.realtime.setAuth(data.session!.access_token);
  return new Promise((resolve) => {
    const channel = client.channel(topic, { config: { private: true } });
    const timer = setTimeout(() => finish("TIMED_OUT"), 10_000);
    function finish(status: string) {
      clearTimeout(timer);
      void client.removeChannel(channel);
      resolve(status);
    }
    channel.subscribe((status) => {
      if (status === "SUBSCRIBED" || status === "CHANNEL_ERROR") finish(status);
    });
  });
}

describe("realtime private channel authorisation", () => {
  it("a conversation member can join the conversation channel", async () => {
    expect(await joinPrivate(learner.client, `conversation:${conversationId}`)).toBe("SUBSCRIBED");
  });
  it("an outsider is refused", async () => {
    expect(await joinPrivate(outsider.client, `conversation:${conversationId}`)).toBe("CHANNEL_ERROR");
  });
});
