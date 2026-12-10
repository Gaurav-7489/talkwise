import type { Conversation, DemoState, LearningSession, Person, Topic } from "./types";

export function findPerson(s: DemoState, id: string): Person | undefined {
  return s.people.find((p) => p.id === id);
}

export function findTopic(s: DemoState, id: string): Topic | undefined {
  return s.topics.find((t) => t.id === id);
}

export function unreadCounts(s: DemoState) {
  return {
    messages: s.conversations.reduce((n, c) => n + c.unread, 0),
    notifications: s.notifications.filter((n) => !n.read).length,
    requests: s.requests.filter((r) => r.direction === "incoming" && r.status === "pending").length,
  };
}

export function upcomingSessions(s: DemoState): LearningSession[] {
  return s.sessions
    .filter((x) => x.status === "scheduled" || x.status === "active")
    .sort((a, b) => (a.status === "active" ? -1 : b.status === "active" ? 1 : a.scheduledAt.localeCompare(b.scheduledAt)));
}

export function pastSessions(s: DemoState): LearningSession[] {
  return s.sessions
    .filter((x) => x.status !== "scheduled" && x.status !== "active")
    .sort((a, b) => (b.endedAt ?? b.scheduledAt).localeCompare(a.endedAt ?? a.scheduledAt));
}

export function lastMessage(c: Conversation) {
  return c.messages[c.messages.length - 1];
}

export function sortedConversations(s: DemoState): Conversation[] {
  return [...s.conversations].sort((a, b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return (lastMessage(b)?.at ?? "").localeCompare(lastMessage(a)?.at ?? "");
  });
}

export function progressStats(s: DemoState) {
  const learningMins = s.history.reduce((n, w) => n + w.learningMins, 0);
  const helpingMins = s.history.reduce((n, w) => n + w.helpingMins, 0);
  const completed = s.history.reduce((n, w) => n + w.sessions, 0);
  const done = s.sessions.filter((x) => x.status === "completed");
  const topicsExplored = new Set([...done.map((x) => x.topicId), ...s.me.learns.map((l) => l.topicId)]).size;
  const received = s.sessions.map((x) => x.feedbackReceived).filter((f): f is NonNullable<typeof f> => !!f);
  const avgRating = received.length ? received.reduce((n, f) => n + f.rating, 0) / received.length : 0;
  // Consecutive weeks (ending this week or last week) with at least one session.
  let streak = 0;
  for (let i = s.history.length - 1; i >= 0; i--) {
    if (s.history[i]!.sessions > 0) streak++;
    else if (i !== s.history.length - 1) break;
  }
  const helpedPeople = new Set(done.filter((x) => x.role === "helping").map((x) => x.partnerId)).size;
  return { learningMins, helpingMins, completed, topicsExplored, avgRating, ratingCount: received.length, streak, helpedPeople };
}

export function minutesLabel(mins: number) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
