import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type PublicTopic = { name: string; slug: string; category: string; helpers: number };
export type PublicStats = {
  topics: PublicTopic[];
  topicCount: number;
  members: number;
  completedSessions: number;
};

/**
 * Genuine, aggregate-only figures for the public landing page. Returns null
 * when the database is not configured so the page renders without numbers.
 */
export async function getPublicStats(): Promise<PublicStats | null> {
  try {
    const admin = createSupabaseAdminClient();
    const [topicsRes, teachRes, membersRes, sessionsRes] = await Promise.all([
      admin.from("topics").select("id, name, slug, category").eq("is_active", true).order("name"),
      admin.from("user_topics").select("topic_id").eq("relationship_type", "teach"),
      admin.from("profiles").select("id", { count: "exact", head: true }).eq("onboarding_completed", true),
      admin.from("sessions").select("id", { count: "exact", head: true }).eq("status", "completed"),
    ]);
    if (topicsRes.error) return null;
    const helperCounts = new Map<string, number>();
    for (const row of teachRes.data ?? []) helperCounts.set(row.topic_id, (helperCounts.get(row.topic_id) ?? 0) + 1);
    const topics = (topicsRes.data ?? [])
      .map((t) => ({ name: t.name, slug: t.slug, category: t.category, helpers: helperCounts.get(t.id) ?? 0 }))
      .sort((a, b) => b.helpers - a.helpers || a.name.localeCompare(b.name));
    return {
      topics,
      topicCount: topics.length,
      members: membersRes.count ?? 0,
      completedSessions: sessionsRes.count ?? 0,
    };
  } catch {
    return null;
  }
}
