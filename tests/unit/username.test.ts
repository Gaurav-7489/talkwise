import { describe, expect, it } from "vitest";
import {
  SYNTHETIC_EMAIL_DOMAIN,
  changePasswordSchema,
  loginSchema,
  normalizeUsername,
  registerSchema,
  usernameSchema,
  usernameToSyntheticEmail,
} from "@/lib/auth/username";

describe("username normalisation", () => {
  it("trims and lower-cases", () => {
    expect(normalizeUsername("  Alice_01 ")).toBe("alice_01");
  });
  it("applies NFKC so look-alike full-width characters collapse", () => {
    expect(normalizeUsername("ＡＬＩＣＥ")).toBe("alice");
  });
  it("builds a deterministic synthetic identifier on a reserved .invalid domain", () => {
    expect(usernameToSyntheticEmail("Alice")).toBe(`alice@${SYNTHETIC_EMAIL_DOMAIN}`);
    expect(SYNTHETIC_EMAIL_DOMAIN.endsWith(".invalid")).toBe(true);
  });
});

describe("usernameSchema", () => {
  const ok = (v: string) => usernameSchema.safeParse(v).success;
  it.each(["abc", "alice", "a_b_c", "bob123", "x".repeat(20)])("accepts %s", (v) => expect(ok(v)).toBe(true));
  it.each([
    ["ab", "too short"],
    ["x".repeat(21), "too long"],
    ["1alice", "starts with a digit"],
    ["_alice", "starts with underscore"],
    ["al ice", "contains a space"],
    ["alice!", "symbol"],
    ["alice.b", "dot"],
    ["admin", "reserved"],
    ["Support", "reserved, case-insensitive"],
    ["", "empty"],
  ])("rejects %s (%s)", (v) => expect(ok(v)).toBe(false));
  it("returns the normalised value", () => {
    expect(usernameSchema.parse(" Alice ")).toBe("alice");
  });
});

describe("registerSchema password rules", () => {
  const pw = (password: string) => registerSchema.safeParse({ username: "alice", password }).success;
  it("accepts a password with letters and numbers", () => expect(pw("secret123")).toBe(true));
  it("rejects short passwords", () => expect(pw("abc123")).toBe(false));
  it("rejects passwords without a number", () => expect(pw("onlyletters")).toBe(false));
  it("rejects passwords without a letter", () => expect(pw("1234567890")).toBe(false));
  it("rejects passwords longer than 72 characters", () => expect(pw("a1".repeat(37))).toBe(false));
  it("rejects leading or trailing spaces", () => expect(pw(" secret123")).toBe(false));
});

describe("loginSchema", () => {
  it("does not apply registration rules (no policy leak)", () => {
    expect(loginSchema.safeParse({ username: "Admin", password: "x" }).success).toBe(true);
  });
  it("requires both fields", () => {
    expect(loginSchema.safeParse({ username: "", password: "" }).success).toBe(false);
  });
});

describe("changePasswordSchema", () => {
  it("requires matching confirmation", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "old12345", newPassword: "new12345", confirmPassword: "nope12345" });
    expect(r.success).toBe(false);
  });
  it("requires a different password", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "same1234", newPassword: "same1234", confirmPassword: "same1234" });
    expect(r.success).toBe(false);
  });
  it("accepts a valid change", () => {
    const r = changePasswordSchema.safeParse({ currentPassword: "old12345", newPassword: "new12345", confirmPassword: "new12345" });
    expect(r.success).toBe(true);
  });
});
