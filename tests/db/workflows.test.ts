import { afterAll, describe, expect, it } from "vitest";
import { admin, cleanup, createMember, makeSession, signIn, topicId } from "./helpers";

afterAll(cleanup);

const objective = "I want to understand recursion";

describe("learning requests", () => {
  it("cannot request oneself", async () => {
    const m = await createMember({ learn: ["python"], teach: [{ slug: "python" }], available: true });
    const { error } = await m.client.rpc("create_match_request", { p_helper_id: m.id, p_topic_id: await topicId("python"), p_learning_objective: objective });
    expect(error?.message).toBe("cannot_request_self");
  });

  it("rejects duplicate pending requests", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const args = { p_helper_id: helper.id, p_topic_id: await topicId("python"), p_learning_objective: objective };
    expect((await learner.client.rpc("create_match_request", args)).error).toBeNull();
    expect((await learner.client.rpc("create_match_request", args)).error?.message).toBe("duplicate_request");
  });

  it("rejects topics the helper does not teach and unavailable helpers for 'now'", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: false });
    const learner = await createMember({ learn: ["python", "physics"] });
    const wrongTopic = await learner.client.rpc("create_match_request", { p_helper_id: helper.id, p_topic_id: await topicId("physics"), p_learning_objective: objective });
    expect(wrongTopic.error?.message).toBe("helper_does_not_teach_topic");
    const now = await learner.client.rpc("create_match_request", { p_helper_id: helper.id, p_topic_id: await topicId("python"), p_learning_objective: objective });
    expect(now.error?.message).toBe("helper_unavailable");
    const later = await learner.client.rpc("create_match_request", {
      p_helper_id: helper.id,
      p_topic_id: await topicId("python"),
      p_learning_objective: objective,
      p_requested_time: new Date(Date.now() + 3 * 3600_000).toISOString(),
    });
    expect(later.error).toBeNull();
  });

  it("only the helper can answer, and concurrent answers resolve exactly once", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const { data: reqId } = await learner.client.rpc("create_match_request", { p_helper_id: helper.id, p_topic_id: await topicId("python"), p_learning_objective: objective });
    expect((await learner.client.rpc("respond_to_request", { p_request_id: reqId!, p_accept: true })).error?.message).toBe("request_not_found");

    // Two devices of the helper accept at the same moment, while the learner cancels.
    const second = await signIn(helper.username);
    const results = await Promise.all([
      helper.client.rpc("respond_to_request", { p_request_id: reqId!, p_accept: true }),
      second.rpc("respond_to_request", { p_request_id: reqId!, p_accept: true }),
      learner.client.rpc("cancel_request", { p_request_id: reqId! }),
    ]);
    expect(results.filter((r) => !r.error)).toHaveLength(1);
    const { count } = await admin().from("sessions").select("id", { count: "exact", head: true }).eq("request_id", reqId!);
    const { data: req } = await admin().from("match_requests").select("status").eq("id", reqId!).single();
    expect(count).toBe(req!.status === "accepted" ? 1 : 0);
  });

  it("expires requests whose time has passed", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const { data: reqId } = await learner.client.rpc("create_match_request", { p_helper_id: helper.id, p_topic_id: await topicId("python"), p_learning_objective: objective });
    await admin().from("match_requests").update({ expires_at: new Date(Date.now() - 1000).toISOString() }).eq("id", reqId!);
    const { error } = await helper.client.rpc("respond_to_request", { p_request_id: reqId!, p_accept: true });
    expect(error?.message).toBe("request_expired");
  });
});

describe("sessions and feedback", () => {
  it("runs the full lifecycle with one feedback per participant", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const sid = await makeSession(learner, helper, "python");

    const early = await learner.client.rpc("submit_feedback", { p_session_id: sid, p_rating: 5, p_helpfulness: 5, p_communication_quality: 5 });
    expect(early.error?.message).toBe("session_not_completed");
    expect((await learner.client.rpc("complete_session", { p_session_id: sid })).error?.message).toBe("session_not_active");

    expect((await learner.client.rpc("start_session", { p_session_id: sid })).error).toBeNull();
    expect((await helper.client.rpc("complete_session", { p_session_id: sid })).error).toBeNull();

    const fb = { p_session_id: sid, p_rating: 4, p_helpfulness: 5, p_communication_quality: 3, p_comment: "Clear explanations" };
    expect((await learner.client.rpc("submit_feedback", fb)).error).toBeNull();
    expect((await learner.client.rpc("submit_feedback", fb)).error?.message).toBe("duplicate_feedback");
    expect((await helper.client.rpc("submit_feedback", { ...fb, p_rating: 2 })).error).toBeNull();
    expect((await learner.client.rpc("submit_feedback", { ...fb, p_rating: 9 })).error).not.toBeNull();

    const { data: hp } = await admin().from("profiles").select("rating_avg, rating_count, helped_sessions_count").eq("id", helper.id).single();
    expect(Number(hp!.rating_avg)).toBe(4);
    expect(hp!.rating_count).toBe(1);
    expect(hp!.helped_sessions_count).toBe(1);
    // Feedback the learner received as a learner does not count towards a helper rating.
    const { data: lp } = await admin().from("profiles").select("rating_count").eq("id", learner.id).single();
    expect(lp!.rating_count).toBe(0);

    const { data: progress } = await learner.client.rpc("my_progress");
    expect((progress as { learned_sessions: number }).learned_sessions).toBe(1);
  });

  it("an outsider cannot act on someone else's session", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const outsider = await createMember({ learn: ["python"] });
    const sid = await makeSession(learner, helper, "python");
    for (const fn of ["start_session", "cancel_session", "complete_session"] as const) {
      expect((await outsider.client.rpc(fn, { p_session_id: sid })).error?.message, fn).toBe("session_not_found");
    }
    expect((await outsider.client.rpc("start_call", { p_session_id: sid, p_call_type: "voice" })).error?.message).toBe("session_not_found");
  });

  it("allows one live call per session and only the callee can answer", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const sid = await makeSession(learner, helper, "python");
    const { data: callId, error } = await learner.client.rpc("start_call", { p_session_id: sid, p_call_type: "video" });
    expect(error).toBeNull();
    expect((await helper.client.rpc("start_call", { p_session_id: sid, p_call_type: "voice" })).error?.message).toBe("call_in_progress");
    expect((await learner.client.rpc("respond_to_call", { p_call_id: callId!, p_accept: true })).error?.message).toBe("call_not_found");
    expect((await helper.client.rpc("respond_to_call", { p_call_id: callId!, p_accept: true })).error).toBeNull();
    const { data: s } = await admin().from("sessions").select("status").eq("id", sid).single();
    expect(s!.status).toBe("active");
    expect((await helper.client.rpc("complete_session", { p_session_id: sid })).error).toBeNull();
    const { data: c } = await admin().from("calls").select("status").eq("id", callId!).single();
    expect(c!.status).toBe("ended");
  });
});

describe("blocking", () => {
  it("cancels shared activity and prevents further contact", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const sid = await makeSession(learner, helper, "python");
    const { data: s } = await learner.client.from("sessions").select("conversation_id").eq("id", sid).single();

    expect((await helper.client.rpc("block_user", { p_user_id: learner.id })).error).toBeNull();

    const { data: after } = await admin().from("sessions").select("status").eq("id", sid).single();
    expect(after!.status).toBe("cancelled");
    const msg = await learner.client.from("messages").insert({ conversation_id: s!.conversation_id!, sender_id: learner.id, content: "hello?" });
    expect(msg.error).not.toBeNull();
    const req = await learner.client.rpc("create_match_request", { p_helper_id: helper.id, p_topic_id: await topicId("python"), p_learning_objective: objective });
    expect(req.error?.message).toBe("blocked");
    const { data: found } = await learner.client.rpc("discover_helpers", { p_topic_id: await topicId("python"), p_limit: 100 });
    expect((found ?? []).some((h) => h.id === helper.id)).toBe(false);
    const { data: prof } = await learner.client.rpc("get_profile", { p_username: helper.username });
    expect(prof).toBeNull();

    expect((await helper.client.rpc("block_user", { p_user_id: helper.id })).error?.message).toBe("cannot_block_self");
    expect((await helper.client.rpc("unblock_user", { p_user_id: learner.id })).error).toBeNull();
  });
});

describe("suspended members", () => {
  it("are blocked from every action and hidden from discovery", async () => {
    const helper = await createMember({ teach: [{ slug: "python" }], available: true });
    const learner = await createMember({ learn: ["python"] });
    const sid = await makeSession(learner, helper, "python");
    await admin().from("profiles").update({ account_status: "suspended" }).eq("id", helper.id);

    expect((await helper.client.rpc("start_session", { p_session_id: sid })).error?.message).toBe("account_suspended");
    const { data: s } = await helper.client.from("sessions").select("conversation_id").eq("id", sid).single();
    expect((await helper.client.from("messages").insert({ conversation_id: s!.conversation_id!, sender_id: helper.id, content: "hi" })).error).not.toBeNull();
    await helper.client.from("profiles").update({ bio: "changed" }).eq("id", helper.id);
    expect((await admin().from("profiles").select("bio").eq("id", helper.id).single()).data!.bio).not.toBe("changed");
    const { data: found } = await learner.client.rpc("discover_helpers", { p_topic_id: await topicId("python"), p_limit: 100 });
    expect((found ?? []).some((h) => h.id === helper.id)).toBe(false);
    expect((await learner.client.rpc("start_session", { p_session_id: sid })).error?.message).toBe("session_not_startable");
  });
});

describe("admin moderation", () => {
  it("suspends with a logged reason and cannot target itself", async () => {
    const mod = await createMember({ learn: ["python"] });
    await admin().from("profiles").update({ role: "admin" }).eq("id", mod.id);
    const target = await createMember({ learn: ["python"] });
    expect((await mod.client.rpc("admin_set_account_status", { p_user_id: mod.id, p_status: "suspended", p_reason: "self" })).error?.message).toBe(
      "cannot_moderate_self",
    );
    expect((await mod.client.rpc("admin_set_account_status", { p_user_id: target.id, p_status: "suspended", p_reason: "Spam" })).error).toBeNull();
    const { data: logs } = await mod.client.rpc("admin_list_moderation_logs", {});
    expect(logs?.some((l) => l.action === "suspend_user" && l.reason === "Spam")).toBe(true);

    const { data: reportId } = await target.client.rpc("submit_report", { p_reported_user_id: mod.id, p_reason: "spam" });
    // The suspended target cannot file reports.
    expect(reportId).toBeNull();
    const reporter = await createMember({ learn: ["python"] });
    const { data: rid } = await reporter.client.rpc("submit_report", { p_reported_user_id: mod.id, p_reason: "spam" });
    expect((await mod.client.rpc("admin_update_report", { p_report_id: rid!, p_status: "dismissed" })).error?.message).toBe("cannot_moderate_self");
  });
});

describe("smart matching and queue", () => {
  it("ranks a matching helper and notifies queued learners when a helper becomes available", async () => {
    const topic = "statistics";
    const learner = await createMember({ learn: [topic] });
    const { data: queueId, error } = await learner.client.rpc("join_matching_queue", { p_topic_id: await topicId(topic) });
    expect(error).toBeNull();
    const helper = await createMember({ teach: [{ slug: topic, level: "intermediate" }], available: false });
    await helper.client.from("profiles").update({ availability: "available" }).eq("id", helper.id);

    const { data: q } = await admin().from("matching_queue").select("status, matched_helper_id").eq("id", queueId!).single();
    expect(q!.status).toBe("matched");
    expect(q!.matched_helper_id).toBe(helper.id);
    const { data: n } = await learner.client.from("notifications").select("type").eq("type", "match_available");
    expect(n?.length).toBeGreaterThan(0);

    const { data: matches } = await learner.client.rpc("find_matches", { p_topic_id: await topicId(topic) });
    const m = matches?.find((x) => x.helper_id === helper.id);
    expect(m).toBeTruthy();
    expect(Number(m!.score)).toBeGreaterThan(0);
    expect(Number(m!.score)).toBeLessThanOrEqual(100);
  });
});
