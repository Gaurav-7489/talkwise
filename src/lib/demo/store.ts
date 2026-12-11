"use client";

import { useSyncExternalStore } from "react";
import { toast } from "sonner";
import { createSeed, DEMO_VERSION } from "./seed";
import { pickReply, typingDelay } from "./replies";
import type {
  AppNotification,
  CallKind,
  CallState,
  CommunicationMethod,
  Conversation,
  DemoState,
  Feedback,
  LearningRequest,
  LearningSession,
  Me,
  Message,
  NotificationType,
  Report,
  Settings,
  SkillLevel,
  Topic,
} from "./types";

const STORAGE_KEY = "talkwise-demo";

/* ------------------------------------------------------------------ */
/* Store core                                                          */
/* ------------------------------------------------------------------ */

type Ephemeral = {
  typing: Record<string, boolean>;
  call: CallState | null;
  activeConversation: string | null;
};

let state: DemoState | null = null;
let ephemeral: Ephemeral = { typing: {}, call: null, activeConversation: null };
const listeners = new Set<() => void>();
let navigate: ((href: string) => void) | null = null;
let persistQueued = false;

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/;

/**
 * Sample dates are generated relative to the first visit. When saved data is a
 * day or more old, move every timestamp forward by whole days so "today",
 * "upcoming" and the weekly charts stay current, while keeping the user's
 * changes and the times of day.
 */
export function refreshDates(saved: DemoState, now: number = Date.now()): DemoState {
  const seeded = Date.parse(saved.seededAt);
  if (!Number.isFinite(seeded)) return saved;
  const days = Math.floor((now - seeded) / DAY_MS);
  if (days < 1) return saved;
  const shift = days * DAY_MS;
  const walk = (v: unknown): unknown => {
    if (typeof v === "string") return ISO_RE.test(v) ? new Date(Date.parse(v) + shift).toISOString() : v;
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    return v;
  };
  return walk(saved) as DemoState;
}

function load(): DemoState {
  if (typeof window === "undefined") return createSeed(0);
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoState;
      if (parsed?.version === DEMO_VERSION) {
        const fresh = refreshDates(parsed);
        if (fresh !== parsed) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
        return fresh;
      }
    }
  } catch {
    // Corrupt or unavailable storage: start from a fresh seed.
  }
  const fresh = createSeed();
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
  } catch {
    // Private mode or full storage: the demo still works for this visit.
  }
  return fresh;
}

export function getState(): DemoState {
  if (!state) state = load();
  return state;
}

function emit() {
  for (const l of listeners) l();
}

function persist() {
  if (persistQueued || typeof window === "undefined") return;
  persistQueued = true;
  queueMicrotask(() => {
    persistQueued = false;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors; state stays in memory.
    }
  });
}

/** Apply a change to a copy of the state, then persist and notify subscribers. */
function mutate(fn: (draft: DemoState) => void) {
  const next = structuredClone(getState());
  fn(next);
  state = next;
  persist();
  emit();
}

function setEphemeral(patch: Partial<Ephemeral>) {
  ephemeral = { ...ephemeral, ...patch };
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    state = null;
    emit();
  });
}

export function useDemo(): DemoState {
  return useSyncExternalStore(subscribe, getState, getState);
}

const serverEphemeral: Ephemeral = { typing: {}, call: null, activeConversation: null };
export function useEphemeral(): Ephemeral {
  return useSyncExternalStore(subscribe, () => ephemeral, () => serverEphemeral);
}

export function setNavigator(fn: ((href: string) => void) | null) {
  navigate = fn;
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */

export function uid(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

const now = () => new Date().toISOString();

function personName(s: DemoState, id: string) {
  return s.people.find((p) => p.id === id)?.name ?? "A member";
}
function topicName(s: DemoState, id: string) {
  return s.topics.find((t) => t.id === id)?.name ?? "a topic";
}

function addNotification(s: DemoState, n: Omit<AppNotification, "id" | "at" | "read">) {
  s.notifications.unshift({ ...n, id: uid("n"), at: now(), read: false });
}

function notifyToast(title: string, body: string, link?: string) {
  toast(title, {
    description: body,
    action: link && navigate ? { label: "Open", onClick: () => navigate?.(link) } : undefined,
  });
}

function ensureConversation(s: DemoState, partnerId: string): Conversation {
  let c = s.conversations.find((x) => x.partnerId === partnerId);
  if (!c) {
    c = { id: uid("c"), partnerId, messages: [], unread: 0 };
    s.conversations.unshift(c);
  }
  return c;
}

function sim(ms: number, fn: () => void) {
  if (typeof window === "undefined") return;
  window.setTimeout(fn, ms);
}

/* ------------------------------------------------------------------ */
/* Messaging                                                           */
/* ------------------------------------------------------------------ */

export function openConversation(partnerId: string): string {
  let id = "";
  mutate((s) => {
    id = ensureConversation(s, partnerId).id;
  });
  return id;
}

export function setActiveConversation(id: string | null) {
  if (ephemeral.activeConversation === id) return;
  setEphemeral({ activeConversation: id });
  if (id) markConversationRead(id);
}

export function markConversationRead(id: string) {
  const c = getState().conversations.find((x) => x.id === id);
  if (!c || c.unread === 0) return;
  mutate((s) => {
    const conv = s.conversations.find((x) => x.id === id)!;
    conv.unread = 0;
    for (const n of s.notifications) if (n.type === "message" && n.link === `/messages/${id}`) n.read = true;
  });
}

export function togglePinned(id: string) {
  mutate((s) => {
    const c = s.conversations.find((x) => x.id === id);
    if (c) c.pinned = !c.pinned;
  });
}

function setMessageStatus(conversationId: string, messageId: string, status: Message["status"]) {
  mutate((s) => {
    const m = s.conversations.find((c) => c.id === conversationId)?.messages.find((x) => x.id === messageId);
    if (m) m.status = status;
  });
}

function receiveMessage(conversationId: string, body: string, kind: Message["kind"] = "text") {
  mutate((s) => {
    const c = s.conversations.find((x) => x.id === conversationId);
    if (!c) return;
    for (const m of c.messages) if (m.from === "me") m.status = "seen";
    c.messages.push({ id: uid("m"), from: c.partnerId, body, at: now(), kind });
    if (ephemeral.activeConversation !== conversationId) {
      c.unread += 1;
      if (s.settings.notifyMessages) {
        const name = personName(s, c.partnerId);
        addNotification(s, { type: "message", title: `New message from ${name}`, body, link: `/messages/${conversationId}` });
        notifyToast(`${name}`, body, `/messages/${conversationId}`);
      }
    }
  });
}

export function sendMessage(conversationId: string, body: string) {
  const text = body.trim().slice(0, 4000);
  if (!text) return;
  const id = uid("m");
  mutate((s) => {
    const c = s.conversations.find((x) => x.id === conversationId);
    c?.messages.push({ id, from: "me", body: text, at: now(), status: "sending" });
  });
  sim(250, () => setMessageStatus(conversationId, id, "sent"));
  sim(900, () => setMessageStatus(conversationId, id, "delivered"));

  if (!getState().settings.simulateReplies) return;
  const conv = getState().conversations.find((x) => x.id === conversationId);
  if (!conv || getState().blocked.includes(conv.partnerId)) return;
  const reply = pickReply(text);
  const start = 1400 + Math.random() * 800;
  sim(start, () => {
    setMessageStatus(conversationId, id, "seen");
    setEphemeral({ typing: { ...ephemeral.typing, [conversationId]: true } });
  });
  sim(start + typingDelay(reply), () => {
    setEphemeral({ typing: { ...ephemeral.typing, [conversationId]: false } });
    receiveMessage(conversationId, reply);
  });
}

/* ------------------------------------------------------------------ */
/* Requests and sessions                                               */
/* ------------------------------------------------------------------ */

export type NewRequest = {
  partnerId: string;
  topicId: string;
  level: SkillLevel;
  method: CommunicationMethod;
  proposedAt: string;
  durationMins: number;
  message: string;
};

function createSessionFromRequest(s: DemoState, r: LearningRequest): LearningSession {
  const session: LearningSession = {
    id: uid("s"),
    partnerId: r.partnerId,
    topicId: r.topicId,
    role: r.direction === "outgoing" ? "learning" : "helping",
    method: r.method,
    scheduledAt: r.proposedAt,
    durationMins: r.durationMins,
    status: "scheduled",
    notes: "",
    agenda: r.message ? [r.message.length > 80 ? r.message.slice(0, 77) + "…" : r.message] : [],
  };
  s.sessions.push(session);
  r.status = "accepted";
  r.sessionId = session.id;
  const c = ensureConversation(s, r.partnerId);
  c.messages.push({
    id: uid("m"),
    from: "system",
    kind: "system",
    at: now(),
    body: `Session booked: ${topicName(s, r.topicId)} · ${new Date(r.proposedAt).toLocaleString(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`,
  });
  return session;
}

export function sendRequest(input: NewRequest): string {
  const id = uid("r");
  mutate((s) => {
    s.requests.unshift({ ...input, id, direction: "outgoing", status: "pending", createdAt: now() });
  });
  if (getState().settings.simulateReplies) {
    sim(4500 + Math.random() * 2000, () => {
      const r = getState().requests.find((x) => x.id === id);
      if (!r || r.status !== "pending") return;
      let sessionId = "";
      mutate((s) => {
        const req = s.requests.find((x) => x.id === id)!;
        const session = createSessionFromRequest(s, req);
        sessionId = session.id;
        const name = personName(s, req.partnerId);
        addNotification(s, {
          type: "request_accepted",
          title: `${name} accepted your request`,
          body: `${topicName(s, req.topicId)} · ${req.method}`,
          link: `/sessions/${session.id}`,
        });
      });
      const s = getState();
      if (s.settings.notifyRequests) notifyToast(`${personName(s, input.partnerId)} accepted your request`, `${topicName(s, input.topicId)} session booked (simulated reply)`, `/sessions/${sessionId}`);
    });
  }
  return id;
}

export function cancelRequest(id: string) {
  mutate((s) => {
    const r = s.requests.find((x) => x.id === id);
    if (r && r.status === "pending") r.status = "cancelled";
  });
}

export function acceptRequest(id: string): string | null {
  let sessionId: string | null = null;
  mutate((s) => {
    const r = s.requests.find((x) => x.id === id);
    if (!r || r.status !== "pending") return;
    sessionId = createSessionFromRequest(s, r).id;
    for (const n of s.notifications) if (n.type === "request_received" && n.link === "/requests") n.read = true;
  });
  return sessionId;
}

export function declineRequest(id: string) {
  mutate((s) => {
    const r = s.requests.find((x) => x.id === id);
    if (r && r.status === "pending") r.status = "declined";
  });
}

/** Demo control: a random member who learns something you teach sends you a request. */
export function simulateIncomingRequest() {
  const s = getState();
  if (!s.settings.allowRequests) {
    toast("New requests are paused", { description: "Turn on “Accept new requests” in Settings → Privacy." });
    return;
  }
  const myTeach = s.me.teaches.map((t) => t.topicId);
  const candidates = s.people.filter(
    (p) => p.status === "active" && !s.blocked.includes(p.id) && p.learns.some((l) => myTeach.includes(l.topicId)),
  );
  const person = candidates[Math.floor(Math.random() * candidates.length)];
  if (!person) {
    toast("No one is looking for your topics yet", { description: "Add teaching topics on your profile first." });
    return;
  }
  const learn = person.learns.find((l) => myTeach.includes(l.topicId))!;
  const when = new Date(Date.now() + (1 + Math.floor(Math.random() * 4)) * 86_400_000);
  when.setHours(17 + Math.floor(Math.random() * 4), 0, 0, 0);
  mutate((st) => {
    st.requests.unshift({
      id: uid("r"),
      direction: "incoming",
      partnerId: person.id,
      topicId: learn.topicId,
      level: learn.level,
      method: person.methods[person.methods.length - 1]!,
      message: `Hi ${st.me.name.split(" ")[0]}! Could you help me with ${topicName(st, learn.topicId)}? I'm at ${learn.level} level.`,
      proposedAt: when.toISOString(),
      durationMins: 45,
      status: "pending",
      createdAt: now(),
    });
    addNotification(st, {
      type: "request_received",
      title: `${person.name} sent you a request`,
      body: `${topicName(st, learn.topicId)} · simulated`,
      link: "/requests",
    });
  });
  if (getState().settings.notifyRequests) notifyToast(`${person.name} sent you a request`, `${topicName(getState(), learn.topicId)} (simulated)`, "/requests");
}

export function startSession(id: string) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (x && x.status === "scheduled") {
      x.status = "active";
      x.startedAt = now();
    }
  });
}

/** Finishes a session. The demo counts at least the planned length so stats visibly move. */
export function completeSession(id: string) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (!x || (x.status !== "active" && x.status !== "scheduled")) return;
    const end = new Date();
    const started = x.startedAt ? new Date(x.startedAt) : end;
    const realMins = Math.round((end.getTime() - started.getTime()) / 60000);
    const mins = Math.max(realMins, x.durationMins);
    x.status = "completed";
    x.startedAt = x.startedAt ?? new Date(end.getTime() - mins * 60000).toISOString();
    x.endedAt = new Date(new Date(x.startedAt).getTime() + mins * 60000).toISOString();
    const week = s.history[s.history.length - 1];
    if (week) {
      if (x.role === "learning") week.learningMins += mins;
      else week.helpingMins += mins;
      week.sessions += 1;
    }
    addNotification(s, {
      type: "session_completed",
      title: "Session completed",
      body: `${topicName(s, x.topicId)} with ${personName(s, x.partnerId)} · ${mins} min`,
      link: `/sessions/${id}`,
    });
  });
  // The partner leaves feedback a little later.
  sim(5000, () => {
    const x = getState().sessions.find((v) => v.id === id);
    if (!x || x.feedbackReceived) return;
    const rating = Math.random() > 0.3 ? 5 : 4;
    const comment =
      x.role === "learning"
        ? "Great questions today. You're improving quickly!"
        : "Thank you so much, that was exactly what I needed.";
    mutate((s) => {
      const v = s.sessions.find((q) => q.id === id)!;
      v.feedbackReceived = { rating, tags: x.role === "learning" ? ["Well prepared"] : ["Clear explanations", "Patient"], comment, at: now() };
      addNotification(s, {
        type: "feedback",
        title: `${personName(s, v.partnerId)} left you ${rating}-star feedback`,
        body: `“${comment}”`,
        link: `/sessions/${id}`,
      });
    });
    notifyToast(`${personName(getState(), x.partnerId)} left you feedback`, `${rating} stars (simulated)`, `/sessions/${id}`);
  });
}

export function cancelSession(id: string) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (x && (x.status === "scheduled" || x.status === "active")) x.status = "cancelled";
  });
}

export function rescheduleSession(id: string, iso: string) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (x && x.status === "scheduled") x.scheduledAt = iso;
  });
}

export function updateSessionNotes(id: string, notes: string) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (x) x.notes = notes.slice(0, 5000);
  });
}

export function submitFeedback(id: string, feedback: Omit<Feedback, "at">) {
  mutate((s) => {
    const x = s.sessions.find((v) => v.id === id);
    if (x) x.feedbackGiven = { ...feedback, at: now() };
  });
}

/* ------------------------------------------------------------------ */
/* Notifications                                                       */
/* ------------------------------------------------------------------ */

export function markNotificationRead(id: string) {
  mutate((s) => {
    const n = s.notifications.find((x) => x.id === id);
    if (n) n.read = true;
  });
}

export function markAllNotificationsRead() {
  mutate((s) => {
    for (const n of s.notifications) n.read = true;
  });
}

export function deleteNotification(id: string) {
  mutate((s) => {
    s.notifications = s.notifications.filter((n) => n.id !== id);
  });
}

export function pushNotification(type: NotificationType, title: string, body: string, link?: string) {
  mutate((s) => addNotification(s, { type, title, body, link }));
}

/* ------------------------------------------------------------------ */
/* Profile, settings and safety                                        */
/* ------------------------------------------------------------------ */

export function updateMe(patch: Partial<Me>) {
  mutate((s) => {
    s.me = { ...s.me, ...patch };
  });
}

export function updateSettings(patch: Partial<Settings>) {
  mutate((s) => {
    s.settings = { ...s.settings, ...patch };
  });
}

export function toggleSaved(personId: string) {
  mutate((s) => {
    s.saved = s.saved.includes(personId) ? s.saved.filter((x) => x !== personId) : [...s.saved, personId];
  });
}

export function blockPerson(personId: string) {
  mutate((s) => {
    if (!s.blocked.includes(personId)) s.blocked.push(personId);
    for (const r of s.requests) if (r.partnerId === personId && r.status === "pending") r.status = "cancelled";
  });
}

export function unblockPerson(personId: string) {
  mutate((s) => {
    s.blocked = s.blocked.filter((x) => x !== personId);
  });
}

export function reportPerson(personId: string, reason: string, details: string) {
  mutate((s) => {
    s.reports.unshift({ id: uid("rep"), reporterId: "me", reportedId: personId, reason, details, status: "open", at: now() });
  });
}

/* ------------------------------------------------------------------ */
/* Administration                                                      */
/* ------------------------------------------------------------------ */

function audit(s: DemoState, action: string, target: string, reason?: string) {
  s.audit.unshift({ id: uid("a"), action, target, reason, at: now() });
}

export function setPersonStatus(personId: string, status: "active" | "suspended", reason: string) {
  mutate((s) => {
    const p = s.people.find((x) => x.id === personId);
    if (!p) return;
    p.status = status;
    if (status === "suspended") p.online = false;
    audit(s, status === "suspended" ? "suspend_user" : "reactivate_user", p.name, reason);
  });
}

export function updateReportStatus(id: string, status: Report["status"]) {
  mutate((s) => {
    const r = s.reports.find((x) => x.id === id);
    if (!r) return;
    r.status = status;
    const action = status === "reviewing" ? "review_report" : status === "resolved" ? "resolve_report" : "dismiss_report";
    audit(s, action, `Report on ${r.reportedId === "me" ? s.me.name : personName(s, r.reportedId)}`);
  });
}

export function upsertTopic(input: Pick<Topic, "name" | "category" | "description"> & { id?: string }) {
  mutate((s) => {
    if (input.id) {
      const t = s.topics.find((x) => x.id === input.id);
      if (!t) return;
      Object.assign(t, { name: input.name, category: input.category, description: input.description });
      audit(s, "update_topic", input.name);
    } else {
      const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || uid("topic");
      s.topics.push({ id: uid("t"), slug, name: input.name, category: input.category, description: input.description, active: true, learners: 0, helpers: 0 });
      audit(s, "create_topic", input.name);
    }
  });
}

export function toggleTopicActive(id: string) {
  mutate((s) => {
    const t = s.topics.find((x) => x.id === id);
    if (!t) return;
    t.active = !t.active;
    audit(s, t.active ? "activate_topic" : "deactivate_topic", t.name);
  });
}

/* ------------------------------------------------------------------ */
/* Simulated calls                                                     */
/* ------------------------------------------------------------------ */

function setCall(patch: Partial<CallState> | null) {
  if (patch === null) setEphemeral({ call: null });
  else if (ephemeral.call) setEphemeral({ call: { ...ephemeral.call, ...patch } });
}

export function startCall(partnerId: string, kind: CallKind, sessionId?: string) {
  if (ephemeral.call) return;
  const id = uid("call");
  setEphemeral({
    call: { id, partnerId, kind, direction: "outgoing", phase: "ringing", sessionId, muted: false, cameraOn: kind === "video", sharing: false },
  });
  sim(2600, () => {
    if (ephemeral.call?.id !== id || ephemeral.call.phase !== "ringing") return;
    setCall({ phase: "connecting" });
    sim(900, () => {
      if (ephemeral.call?.id !== id) return;
      setCall({ phase: "connected", startedAt: now() });
    });
  });
}

export function simulateIncomingCall(partnerId?: string, kind: CallKind = "video") {
  if (ephemeral.call) return;
  const s = getState();
  const pid =
    partnerId ??
    s.conversations.map((c) => c.partnerId).find((id) => s.people.find((p) => p.id === id)?.online) ??
    s.people[0]!.id;
  setEphemeral({
    call: { id: uid("call"), partnerId: pid, kind, direction: "incoming", phase: "ringing", muted: false, cameraOn: kind === "video", sharing: false },
  });
}

export function acceptCall() {
  const call = ephemeral.call;
  if (!call || call.phase !== "ringing") return;
  setCall({ phase: "connecting" });
  sim(700, () => {
    if (ephemeral.call?.id !== call.id) return;
    setCall({ phase: "connected", startedAt: now() });
  });
}

export function endCall() {
  const call = ephemeral.call;
  if (!call) return;
  const secs = call.startedAt ? Math.round((Date.now() - new Date(call.startedAt).getTime()) / 1000) : 0;
  const label = call.kind === "video" ? "Video call" : "Voice call";
  const body = secs > 0 ? `${label} · ${formatSecs(secs)}` : call.direction === "incoming" ? `Missed ${label.toLowerCase()}` : `${label} · cancelled`;
  mutate((s) => {
    const c = ensureConversation(s, call.partnerId);
    c.messages.push({ id: uid("m"), from: "system", kind: "call", body, at: now() });
  });
  setCall({ phase: "ended" });
  sim(900, () => {
    if (ephemeral.call?.id === call.id) setCall(null);
  });
}

export function toggleCallMute() {
  if (ephemeral.call) setCall({ muted: !ephemeral.call.muted });
}
export function toggleCallCamera() {
  if (ephemeral.call) setCall({ cameraOn: !ephemeral.call.cameraOn });
}
export function toggleCallShare() {
  if (ephemeral.call) setCall({ sharing: !ephemeral.call.sharing });
}

function formatSecs(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return m > 0 ? `${m} min ${s}s` : `${s}s`;
}

/* ------------------------------------------------------------------ */
/* Presence and reset                                                  */
/* ------------------------------------------------------------------ */

/** Nudges one member's online status so the "active now" list feels alive. */
export function tickPresence() {
  const s = getState();
  const pool = s.people.filter((p) => p.status === "active");
  const p = pool[Math.floor(Math.random() * pool.length)];
  if (!p) return;
  mutate((d) => {
    const x = d.people.find((q) => q.id === p.id)!;
    x.online = !x.online;
    x.availability = x.online ? (Math.random() > 0.25 ? "available" : "busy") : "away";
  });
}

export function resetDemo() {
  state = createSeed();
  ephemeral = { typing: {}, call: null, activeConversation: ephemeral.activeConversation };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
  emit();
}
