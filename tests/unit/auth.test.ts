import { describe, expect, it } from "vitest";
import { createToken, safeEqual, verifyToken } from "@/lib/auth/token";
import { refreshDates } from "@/lib/demo/store";
import { createSeed } from "@/lib/demo/seed";

const SECRET = "test-secret";

describe("session tokens", () => {
  it("round-trips a username", async () => {
    const token = await createToken("demo", SECRET, 60);
    expect(await verifyToken(token, SECRET)).toBe("demo");
  });

  it("rejects a token signed with another secret", async () => {
    const token = await createToken("demo", SECRET, 60);
    expect(await verifyToken(token, "other-secret")).toBeNull();
  });

  it("rejects a tampered payload", async () => {
    const token = await createToken("demo", SECRET, 60);
    const [, sig] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ u: "admin", exp: 9999999999 })).toString("base64url");
    expect(await verifyToken(`${forged}.${sig}`, SECRET)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const token = await createToken("demo", SECRET, 60, Date.now() - 120_000);
    expect(await verifyToken(token, SECRET)).toBeNull();
  });

  it.each([undefined, null, "", "abc", "a.b.c", "!!!.???"])("rejects malformed input %s", async (input) => {
    expect(await verifyToken(input, SECRET)).toBeNull();
  });

  it("compares strings safely", async () => {
    expect(await safeEqual("TalkWise@2026", "TalkWise@2026")).toBe(true);
    expect(await safeEqual("TalkWise@2026", "talkwise@2026")).toBe(false);
    expect(await safeEqual("a", "")).toBe(false);
  });
});

describe("refreshDates", () => {
  const DAY = 24 * 60 * 60 * 1000;
  const t0 = Date.parse("2026-12-01T10:00:00.000Z");

  it("leaves data from today unchanged", () => {
    const seed = createSeed(t0);
    expect(refreshDates(seed, t0 + 5 * 60 * 60 * 1000)).toBe(seed);
  });

  it("moves every date forward by whole days and keeps other values", () => {
    const seed = createSeed(t0);
    const later = refreshDates(seed, t0 + 3 * DAY + 2 * 60 * 60 * 1000);
    expect(later.seededAt).toBe(new Date(t0 + 3 * DAY).toISOString());
    const before = seed.sessions[0]!;
    const after = later.sessions[0]!;
    expect(Date.parse(after.scheduledAt) - Date.parse(before.scheduledAt)).toBe(3 * DAY);
    expect(after.id).toBe(before.id);
    expect(later.me.name).toBe(seed.me.name);
  });
});
