import { describe, expect, it } from "vitest";
import { formatClock, formatDuration, initials } from "@/lib/utils";
import { durationSeconds } from "@/lib/format";
import { friendlyError } from "@/lib/errors";
import { safeNextPath } from "@/lib/auth/redirect";

describe("formatting helpers", () => {
  it("initials", () => {
    expect(initials("Alice Sharma")).toBe("AS");
    expect(initials("bob")).toBe("BO");
    expect(initials("  ")).toBe("?");
    expect(initials(null)).toBe("?");
  });
  it("formatDuration", () => {
    expect(formatDuration(0)).toBe("0m");
    expect(formatDuration(59)).toBe("0m");
    expect(formatDuration(125)).toBe("2m");
    expect(formatDuration(3 * 3600 + 5 * 60)).toBe("3h 5m");
    expect(formatDuration(-10)).toBe("0m");
  });
  it("formatClock", () => {
    expect(formatClock(5)).toBe("00:05");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(3661)).toBe("1:01:01");
  });
  it("durationSeconds", () => {
    expect(durationSeconds("2026-01-01T10:00:00Z", "2026-01-01T10:30:00Z")).toBe(1800);
    expect(durationSeconds(null, "2026-01-01T10:30:00Z")).toBe(0);
    expect(durationSeconds("2026-01-01T10:30:00Z", "2026-01-01T10:00:00Z")).toBe(0);
  });
});

describe("friendlyError", () => {
  it("maps known database error codes", () => {
    expect(friendlyError({ message: "duplicate_request" })).toMatch(/already have a pending request/);
  });
  it("hides unknown internal messages", () => {
    expect(friendlyError({ message: 'relation "x" does not exist' })).toBe("Something went wrong. Please try again.");
  });
  it("maps permission errors", () => {
    expect(friendlyError({ message: "new row violates row-level security policy" })).toMatch(/permission/);
  });
});

describe("safeNextPath", () => {
  it.each([
    ["/sessions/abc", "/sessions/abc"],
    ["/discover?q=python", "/discover?q=python"],
  ])("keeps %s", (input, out) => expect(safeNextPath(input)).toBe(out));
  it.each(["https://evil.example", "//evil.example", "/\\evil.example", "javascript:alert(1)", "", null, undefined, "/\nfoo"])(
    "rejects %s",
    (input) => expect(safeNextPath(input as string)).toBe("/dashboard"),
  );
});
