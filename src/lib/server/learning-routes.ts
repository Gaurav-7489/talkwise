import { z } from "zod";
import {
  idSchema,
  queueSchema,
  requestSchema,
  feedbackSchema,
  reportSchema,
} from "@/lib/validation";
import { checkDb, HttpError, json, readBody, type Db } from "./http";
import { peerNames } from "./profile-routes";
import { closeMediaRoom } from "./media";
export async function learningRoute(
  request: Request,
  path: string[],
  db: Db,
  uid: string,
) {
  const key = path.join("/");
  const method = request.method;
  if (key === "dashboard" && method === "GET") {
    const [sessions, requests, messages, helpers, profile] = await Promise.all([
      db
        .from("sessions")
        .select("id,status,topic,mode,started_at")
        .order("started_at", { ascending: false }),
      db
        .from("learning_requests")
        .select("*", { count: "exact" })
        .eq("status", "pending")
        .order("created_at", { ascending: false }),
      db
        .from("conversations")
        .select("id,session_id,created_at")
        .order("created_at", { ascending: false })
        .limit(4),
      db
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("onboarding_completed", true)
        .eq("available", true)
        .in("role_preference", ["helper", "both"])
        .neq("id", uid),
      db.from("profiles").select("preferred_topics").eq("id", uid).single(),
    ]);
    [sessions, requests, messages, helpers, profile].forEach((r) =>
      checkDb(r.error),
    );
    return json({
      sessions: sessions.data || [],
      pending: requests.data || [],
      conversationCount: messages.data?.length || 0,
      helperCount: helpers.count || 0,
      preferred_topics: profile.data?.preferred_topics || [],
    });
  }
  if (key === "requests" && method === "GET") {
    const { data, error } = await db
      .from("learning_requests")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    checkDb(error);
    const names = await peerNames(
      db,
      (data || []).flatMap((r) => [r.learner_id, r.helper_id]),
    );
    return json({ requests: data || [], people: names });
  }
  if (key === "requests" && method === "POST") {
    const v = await readBody(request, requestSchema);
    const { data, error } = await db.rpc("create_request", {
      p_helper: v.helper_id,
      p_topic_id: v.topic_id,
      p_topic: v.topic,
      p_description: v.description,
      p_mode: v.mode,
    });
    checkDb(error);
    return json({ id: data }, 201);
  }
  if (path[0] === "requests" && path.length === 2 && method === "POST") {
    const id = idSchema.parse(path[1]);
    const { action } = await readBody(
      request,
      z.object({ action: z.enum(["accept", "reject", "cancel"]) }),
    );
    const { data, error } = await db.rpc("respond_request", {
      p_id: id,
      p_action: action,
    });
    checkDb(error);
    return json({ session_id: data });
  }
  if (key === "queue" && method === "GET") {
    const { data, error } = await db
      .from("match_queue")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    checkDb(error);
    if (data?.status === "matched" && data.session_id) {
      const { data: session, error: sessionError } = await db
        .from("sessions")
        .select("status")
        .eq("id", data.session_id)
        .maybeSingle();
      checkDb(sessionError);
      // A historical match must not redirect a user away from a new matching attempt.
      if (!session || session.status !== "active") return json({ entry: null });
    }
    return json({
      entry:
        data &&
        data.status === "waiting" &&
        new Date(data.expires_at).getTime() <= Date.now()
          ? { ...data, status: "expired" }
          : data,
    });
  }
  if (key === "queue" && method === "POST") {
    const v = await readBody(request, queueSchema);
    const { data, error } = await db.rpc("join_queue", {
      p_topic: v.topic_id,
      p_intent: v.intent,
      p_mode: v.mode,
    });
    checkDb(error);
    return json({ entry: data });
  }
  if (key === "queue" && method === "DELETE") {
    const { error } = await db.rpc("cancel_queue", {});
    checkDb(error);
    return json({ ok: true });
  }
  if (key === "sessions" && method === "GET") {
    const { data, error } = await db
      .from("sessions")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(100);
    checkDb(error);
    const sessions = data || [];
    const people = await peerNames(
      db,
      sessions.map((s) => (s.learner_id === uid ? s.helper_id : s.learner_id)),
    );
    const { data: conversations, error: convError } = sessions.length
      ? await db
          .from("conversations")
          .select("*")
          .in(
            "session_id",
            sessions.map((s) => s.id),
          )
      : { data: [], error: null };
    checkDb(convError);
    return json({
      sessions: sessions.map((s) => ({
        ...s,
        peer: people[s.learner_id === uid ? s.helper_id : s.learner_id],
        conversation_id: conversations?.find((c) => c.session_id === s.id)?.id,
      })),
    });
  }
  if (path[0] === "sessions" && path.length === 2 && method === "GET") {
    const id = idSchema.parse(path[1]);
    const { data: session, error } = await db
      .from("sessions")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    checkDb(error);
    if (!session) throw new HttpError(404, "Session not found.");
    const { data: conversation, error: convError } = await db
      .from("conversations")
      .select("*")
      .eq("session_id", id)
      .single();
    checkDb(convError);
    const people = await peerNames(db, [session.learner_id, session.helper_id]);
    const { data: feedback, error: feedbackError } = await db
      .from("feedback")
      .select("*")
      .eq("session_id", id)
      .eq("user_id", uid)
      .maybeSingle();
    checkDb(feedbackError);
    return json({ session, conversation, people, feedback });
  }
  if (
    path[0] === "sessions" &&
    path[2] === "finish" &&
    path.length === 3 &&
    method === "POST"
  ) {
    const id = idSchema.parse(path[1]);
    const { error } = await db.rpc("finish_session", { p_session: id });
    checkDb(error);
    await closeMediaRoom(id);
    return json({ ok: true });
  }
  if (key === "feedback" && method === "POST") {
    const v = await readBody(request, feedbackSchema);
    const { error } = await db.rpc("submit_feedback", {
      p_session: v.session_id,
      p_rating: v.rating,
      p_comment: v.comment,
    });
    checkDb(error);
    return json({ ok: true });
  }
  if (key === "reports" && method === "POST") {
    const v = await readBody(request, reportSchema);
    const { error } = await db.rpc("submit_report", {
      p_session: v.session_id,
      p_reason: v.reason,
      p_details: v.details,
    });
    checkDb(error);
    return json({ ok: true });
  }
  if (key === "blocks" && method === "GET") {
    const { data, error } = await db
      .from("blocks")
      .select("*")
      .eq("blocker_id", uid)
      .order("created_at", { ascending: false });
    checkDb(error);
    return json({ blocks: data });
  }
  if (key === "blocks" && method === "POST") {
    const { user_id } = await readBody(
      request,
      z.object({ user_id: idSchema }),
    );
    const { data: rooms, error: roomsError } = await db
      .from("sessions")
      .select("id")
      .eq("status", "active")
      .or(`learner_id.eq.${user_id},helper_id.eq.${user_id}`);
    checkDb(roomsError);
    const { error } = await db.rpc("block_user", { p_user: user_id });
    checkDb(error);
    await Promise.all((rooms || []).map((r) => closeMediaRoom(r.id)));
    return json({ ok: true });
  }
  if (key === "blocks" && method === "DELETE") {
    const { user_id } = await readBody(
      request,
      z.object({ user_id: idSchema }),
    );
    const { error } = await db
      .from("blocks")
      .delete()
      .eq("blocker_id", uid)
      .eq("blocked_id", user_id);
    checkDb(error);
    return json({ ok: true });
  }
  if (key === "notifications" && method === "GET") {
    const { data, error } = await db
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    checkDb(error);
    return json({ notifications: data || [] });
  }
  if (key === "notifications" && method === "POST") {
    const { error } = await db
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", uid)
      .is("read_at", null);
    checkDb(error);
    return json({ ok: true });
  }
  throw new HttpError(404, "Action not found.");
}
