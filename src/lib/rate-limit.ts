import "server-only";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip")?.trim() || "unknown";
}

/**
 * Fixed-window rate limit stored in Postgres so it holds across serverless
 * instances. Fails closed: if the limiter cannot be reached, the action is refused.
 */
export async function checkRateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  const admin = createSupabaseAdminClient();
  const { data, error } = await admin.rpc("hit_rate_limit", {
    p_key: key,
    p_max: max,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.error("rate limiter unavailable", error.message);
    return false;
  }
  return data === true;
}

export async function resetRateLimit(key: string): Promise<void> {
  const admin = createSupabaseAdminClient();
  await admin.rpc("reset_rate_limit", { p_key: key });
}
