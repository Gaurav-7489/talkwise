import { z } from "zod";

/** Reserved, non-routable domain for internal auth identifiers (RFC 2606 ".invalid"). */
export const SYNTHETIC_EMAIL_DOMAIN = "auth.talkwise.invalid";

export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt input limit used by Supabase Auth

const RESERVED_USERNAMES = new Set([
  "admin", "administrator", "root", "system", "support", "help", "talkwise", "moderator",
  "mod", "staff", "security", "api", "null", "undefined", "anonymous", "me", "settings",
]);

/** Canonical form used everywhere: trimmed and lower-cased. */
export function normalizeUsername(raw: string): string {
  return raw.normalize("NFKC").trim().toLowerCase();
}

/** Deterministic internal identifier. Never shown to users. */
export function usernameToSyntheticEmail(username: string): string {
  return `${normalizeUsername(username)}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export const usernameSchema = z
  .string({ error: "Enter a username" })
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(USERNAME_MIN, `Use at least ${USERNAME_MIN} characters`)
      .max(USERNAME_MAX, `Use at most ${USERNAME_MAX} characters`)
      .regex(/^[a-z]/, "Start with a letter")
      .regex(/^[a-z0-9_]+$/, "Use only letters, numbers and underscores")
      .refine((v) => !RESERVED_USERNAMES.has(v), "This username is reserved"),
  );

export const passwordSchema = z
  .string({ error: "Enter a password" })
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Use at most ${PASSWORD_MAX} characters`)
  .refine((v) => /[A-Za-z]/.test(v) && /[0-9]/.test(v), "Include at least one letter and one number")
  .refine((v) => v.trim() === v, "Remove leading or trailing spaces");

export const registerSchema = z.object({
  username: usernameSchema,
  password: passwordSchema,
});

/** Login only needs shape checks; detailed rules would leak policy to attackers. */
export const loginSchema = z.object({
  username: z.string().transform(normalizeUsername).pipe(z.string().min(1, "Enter your username").max(64)),
  password: z.string().min(1, "Enter your password").max(PASSWORD_MAX),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(PASSWORD_MAX),
    newPassword: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((v) => v.newPassword !== v.currentPassword, {
    path: ["newPassword"],
    message: "Choose a password different from your current one",
  });
