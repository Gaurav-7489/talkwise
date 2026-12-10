"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient, createSupabaseStatelessClient } from "@/lib/supabase/admin";
import { checkRateLimit, getClientIp, resetRateLimit } from "@/lib/rate-limit";
import {
  changePasswordSchema,
  loginSchema,
  normalizeUsername,
  registerSchema,
  usernameToSyntheticEmail,
} from "@/lib/auth/username";
import { safeNextPath } from "@/lib/auth/redirect";
import type { ActionResult } from "@/lib/errors";

export type AuthFormState = {
  error?: string;
  fieldErrors?: Partial<Record<"username" | "password", string>>;
  values?: { username: string };
};

const INVALID_CREDENTIALS = "Invalid username or password.";
const TOO_MANY_ATTEMPTS = "Too many attempts. Please wait a few minutes and try again.";

function firstIssues(issues: { path: PropertyKey[]; message: string }[]) {
  const out: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export async function registerAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const rawUsername = String(formData.get("username") ?? "");
  const values = { username: rawUsername.slice(0, 40) };
  const parsed = registerSchema.safeParse({
    username: rawUsername,
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { fieldErrors: firstIssues(parsed.error.issues), values };
  }
  const { username, password } = parsed.data;

  const ip = await getClientIp();
  if (!(await checkRateLimit(`register:ip:${ip}`, 5, 60 * 60))) {
    return { error: "Too many accounts created from this network. Please try again later.", values };
  }

  const admin = createSupabaseAdminClient();

  const { data: existing } = await admin.from("profiles").select("id").eq("username", username).maybeSingle();
  if (existing) {
    return { fieldErrors: { username: "This username is already taken" }, values };
  }

  const { error: createError } = await admin.auth.admin.createUser({
    email: usernameToSyntheticEmail(username),
    password,
    email_confirm: true, // no verification email is ever sent
    user_metadata: { username },
    app_metadata: { auth_method: "username" },
  });

  if (createError) {
    if (/already|registered|exists|duplicate/i.test(createError.message)) {
      return { fieldErrors: { username: "This username is already taken" }, values };
    }
    if (/weak|password/i.test(createError.message)) {
      return { fieldErrors: { password: "Choose a stronger password" }, values };
    }
    console.error("registration failed", createError.message);
    return { error: "We could not create your account. Please try again.", values };
  }

  const supabase = await createSupabaseServerClient();
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: usernameToSyntheticEmail(username),
    password,
  });
  if (signInError) {
    redirect("/login?registered=1");
  }
  redirect("/onboarding");
}

export async function loginAction(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const rawUsername = String(formData.get("username") ?? "");
  const values = { username: rawUsername.slice(0, 40) };
  const parsed = loginSchema.safeParse({
    username: rawUsername,
    password: String(formData.get("password") ?? ""),
  });
  if (!parsed.success) {
    return { fieldErrors: firstIssues(parsed.error.issues), values };
  }
  const { username, password } = parsed.data;

  const ip = await getClientIp();
  const userKey = `login:user:${username}`;
  const [ipOk, userOk] = await Promise.all([
    checkRateLimit(`login:ip:${ip}`, 30, 10 * 60),
    checkRateLimit(userKey, 8, 15 * 60),
  ]);
  if (!ipOk || !userOk) {
    return { error: TOO_MANY_ATTEMPTS, values };
  }

  // Usernames that could never be valid cannot exist; answer exactly like a wrong password.
  if (!/^[a-z][a-z0-9_]{2,19}$/.test(username)) {
    return { error: INVALID_CREDENTIALS, values };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToSyntheticEmail(username),
    password,
  });
  if (error || !data.user) {
    return { error: INVALID_CREDENTIALS, values };
  }

  await resetRateLimit(userKey);

  const { data: profile } = await supabase
    .from("profiles")
    .select("account_status, onboarding_completed")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile || profile.account_status !== "active") {
    await supabase.auth.signOut();
    return { error: "This account is suspended. Contact the TalkWise team if you think this is a mistake.", values };
  }

  if (!profile.onboarding_completed) redirect("/onboarding");
  redirect(safeNextPath(String(formData.get("next") ?? "")));
}

export async function logoutAction(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<ActionResult> {
  const parsed = changePasswordSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Check the highlighted fields.", fieldErrors: firstIssues(parsed.error.issues) };
  }
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false, error: "Please log in again." };

  if (!(await checkRateLimit(`password:user:${userId}`, 5, 15 * 60))) {
    return { ok: false, error: TOO_MANY_ATTEMPTS };
  }

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", userId).single();
  if (!profile) return { ok: false, error: "Please log in again." };

  // Verify the current password without touching the browser session cookies.
  const verifier = createSupabaseStatelessClient();
  const { error: verifyError } = await verifier.auth.signInWithPassword({
    email: usernameToSyntheticEmail(profile.username),
    password: parsed.data.currentPassword,
  });
  if (verifyError) {
    return { ok: false, error: "Current password is incorrect.", fieldErrors: { currentPassword: "Current password is incorrect" } };
  }
  await verifier.auth.signOut({ scope: "local" });

  const { error } = await supabase.auth.updateUser({ password: parsed.data.newPassword });
  if (error) {
    return { ok: false, error: "Could not update your password. Please try again." };
  }
  // Sign out other devices; this browser keeps its refreshed session.
  await supabase.auth.signOut({ scope: "others" });
  return { ok: true, message: "Password updated. Other devices have been signed out." };
}

export async function deleteAccountAction(input: { username: string; password: string }): Promise<ActionResult> {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims?.sub;
  if (!userId) return { ok: false, error: "Please log in again." };

  if (!(await checkRateLimit(`delete:user:${userId}`, 5, 15 * 60))) {
    return { ok: false, error: TOO_MANY_ATTEMPTS };
  }

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", userId).single();
  if (!profile || normalizeUsername(input.username ?? "") !== profile.username) {
    return { ok: false, error: "Type your username exactly to confirm." };
  }

  const verifier = createSupabaseStatelessClient();
  const { error: verifyError } = await verifier.auth.signInWithPassword({
    email: usernameToSyntheticEmail(profile.username),
    password: String(input.password ?? ""),
  });
  if (verifyError) return { ok: false, error: "Password is incorrect." };
  await verifier.auth.signOut({ scope: "local" });

  // Close open requests/sessions so the other members are not left waiting.
  const { error: prepError } = await supabase.rpc("prepare_account_deletion");
  if (prepError) return { ok: false, error: "Could not delete your account. Please try again." };

  const admin = createSupabaseAdminClient();
  // Remove avatar files.
  const { data: files } = await admin.storage.from("avatars").list(userId);
  if (files && files.length > 0) {
    await admin.storage.from("avatars").remove(files.map((f) => `${userId}/${f.name}`));
  }
  const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
  if (deleteError) {
    console.error("account deletion failed", deleteError.message);
    return { ok: false, error: "Could not delete your account. Please try again." };
  }
  await supabase.auth.signOut({ scope: "local" });
  redirect("/?deleted=1");
}
