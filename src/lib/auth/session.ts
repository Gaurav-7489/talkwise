import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/database.types";

export type CurrentProfile = Pick<
  Tables<"profiles">,
  | "id"
  | "username"
  | "display_name"
  | "avatar_url"
  | "bio"
  | "role"
  | "availability"
  | "account_status"
  | "onboarding_completed"
  | "rating_avg"
  | "rating_count"
  | "helped_sessions_count"
  | "created_at"
>;

export const PROFILE_COLUMNS =
  "id, username, display_name, avatar_url, bio, role, availability, account_status, onboarding_completed, rating_avg, rating_count, helped_sessions_count, created_at" as const;

/** Per-request cached lookup of the signed-in user and their profile. */
export const getCurrentUser = cache(async () => {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims?.sub;
  if (!userId) return null;
  const { data: profile } = await supabase.from("profiles").select(PROFILE_COLUMNS).eq("id", userId).maybeSingle();
  if (!profile) return null;
  return { userId, profile: profile as CurrentProfile, supabase };
});

/** Signed in + active. Suspended members are signed out. */
export async function requireUser() {
  const current = await getCurrentUser();
  if (!current) redirect("/login");
  if (current.profile.account_status !== "active") {
    redirect("/suspended");
  }
  return current;
}

/** Signed in, active and onboarded. */
export async function requireOnboardedUser() {
  const current = await requireUser();
  if (!current.profile.onboarding_completed) redirect("/onboarding");
  return current;
}

export async function requireAdmin() {
  const current = await requireOnboardedUser();
  if (current.profile.role !== "admin") redirect("/unauthorized");
  return current;
}

export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return "/dashboard";
  return next;
}
