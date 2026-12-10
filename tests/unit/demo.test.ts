import { describe, expect, it } from "vitest";
import { findMatches, formatResponse } from "@/lib/demo/matching";
import { pickReply, typingDelay } from "@/lib/demo/replies";
import { createSeed, DEMO_VERSION, SEED_TOPICS } from "@/lib/demo/seed";
import {
  findPerson,
  minutesLabel,
  pastSessions,
  progressStats,
  sortedConversations,
  unreadCounts,
  upcomingSessions,
} from "@/lib/demo/selectors";

const NOW = Date.parse("2026-03-10T10:00:00Z");

describe("demo seed", () => {
  const s = createSeed(NOW);

  it("is versioned and self-consistent", () => {
    expect(s.version).toBe(DEMO_VERSION);
    const personIds = new Set(s.people.map((p) => p.id));
    const topicIds = new Set(SEED_TOPICS.map((t) => t.id));
    expect(personIds.size).toBe(s.people.length);
    for (const c of s.conversations) expect(personIds.has(c.partnerId)).toBe(true);
    for (const x of s.sessions) {
      expect(personIds.has(x.partnerId)).toBe(true);
      expect(topicIds.has(x.topicId)).toBe(true);
    }
    for (const r of s.requests) {
      expect(personIds.has(r.partnerId)).toBe(true);
      expect(topicIds.has(r.topicId)).toBe(true);
    }
    for (const p of s.people) for (const t of p.teaches) expect(topicIds.has(t.topicId)).toBe(true);
  });

  it("places timestamps relative to the given time", () => {
    const upcoming = upcomingSessions(s);
    expect(upcoming.length).toBeGreaterThan(0);
    for (const x of upcoming) expect(Date.parse(x.scheduledAt)).toBeGreaterThan(NOW - 60 * 60_000);
    for (const x of pastSessions(s)) expect(Date.parse(x.endedAt ?? x.scheduledAt)).toBeLessThanOrEqual(NOW);
  });

  it("is a fresh object each time", () => {
    const a = createSeed(NOW);
    a.me.name = "Changed";
    expect(createSeed(NOW).me.name).not.toBe("Changed");
  });
});

describe("selectors", () => {
  const s = createSeed(NOW);

  it("counts unread items", () => {
    const counts = unreadCounts(s);
    expect(counts.messages).toBe(s.conversations.reduce((n, c) => n + c.unread, 0));
    expect(counts.requests).toBe(s.requests.filter((r) => r.direction === "incoming" && r.status === "pending").length);
    expect(counts.notifications).toBeGreaterThan(0);
  });

  it("puts pinned conversations first", () => {
    const sorted = sortedConversations(s);
    const firstUnpinned = sorted.findIndex((c) => !c.pinned);
    if (firstUnpinned >= 0) expect(sorted.slice(firstUnpinned).every((c) => !c.pinned)).toBe(true);
  });

  it("orders upcoming sessions by start time", () => {
    const list = upcomingSessions(s).filter((x) => x.status === "scheduled");
    const times = list.map((x) => x.scheduledAt);
    expect(times).toEqual([...times].sort());
  });

  it("summarises progress", () => {
    const p = progressStats(s);
    expect(p.completed).toBeGreaterThan(0);
    expect(p.learningMins + p.helpingMins).toBeGreaterThan(0);
    expect(p.avgRating).toBeGreaterThanOrEqual(0);
    expect(p.avgRating).toBeLessThanOrEqual(5);
  });

  it("formats minutes", () => {
    expect(minutesLabel(45)).toBe("45m");
    expect(minutesLabel(120)).toBe("2h");
    expect(minutesLabel(135)).toBe("2h 15m");
  });

  it("finds people by id", () => {
    expect(findPerson(s, "u-priya")?.name).toBe("Priya Nair");
    expect(findPerson(s, "nobody")).toBeUndefined();
  });
});

describe("matching", () => {
  const s = createSeed(NOW);
  const topicId = "t-python";

  it("returns only helpers who teach the topic at or above the level", () => {
    const results = findMatches(s.people, s.me, { topicId, level: "intermediate" });
    expect(results.length).toBeGreaterThan(0);
    for (const r of results) {
      const teach = r.person.teaches.find((t) => t.topicId === topicId);
      expect(teach).toBeDefined();
      expect(teach!.level).not.toBe("beginner");
      expect(r.score).toBeGreaterThanOrEqual(0);
      expect(r.score).toBeLessThanOrEqual(100);
    }
  });

  it("is sorted by score", () => {
    const scores = findMatches(s.people, s.me, { topicId, level: "beginner" }).map((r) => r.score);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("excludes blocked and offline people when asked", () => {
    const all = findMatches(s.people, s.me, { topicId, level: "beginner" });
    const blockedId = all[0]!.person.id;
    expect(findMatches(s.people, s.me, { topicId, level: "beginner" }, [blockedId]).some((r) => r.person.id === blockedId)).toBe(false);
    expect(findMatches(s.people, s.me, { topicId, level: "beginner", onlineOnly: true }).every((r) => r.person.online)).toBe(true);
  });

  it("formats response times", () => {
    expect(formatResponse(15)).toBe("15 min");
    expect(formatResponse(60)).toBe("1 hour");
    expect(formatResponse(180)).toBe("3 hours");
  });
});

describe("simulated replies", () => {
  it("answers greetings and thanks in kind", () => {
    expect(["Hey! Good to hear from you 👋", "Hi! How's your week going?", "Hello! What are we working on today?"]).toContain(pickReply("hello there", 0));
    expect(pickReply("thanks a lot", 0)).toMatch(/Anytime|welcome|problem/);
  });

  it("caps typing delay", () => {
    expect(typingDelay("hi")).toBeLessThan(typingDelay("a much longer message than that"));
    expect(typingDelay("x".repeat(10_000))).toBe(4200);
  });
});
