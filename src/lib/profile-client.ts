"use client";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { TopicSelection } from "@/components/profile/topic-picker";

/**
 * Replaces a user's learn/teach topic list with the given selection.
 * Runs as the signed-in user, so RLS guarantees only their own rows change.
 */
export async function saveUserTopics(
  supabase: SupabaseClient<Database>,
  userId: string,
  relationship: "learn" | "teach",
  selection: TopicSelection,
) {
  const { data: current, error: readError } = await supabase
    .from("user_topics")
    .select("id, topic_id, skill_level")
    .eq("user_id", userId)
    .eq("relationship_type", relationship);
  if (readError) throw readError;

  const keep = new Set(Object.keys(selection));
  const toDelete = (current ?? []).filter((r) => !keep.has(r.topic_id)).map((r) => r.id);
  if (toDelete.length) {
    const { error } = await supabase.from("user_topics").delete().in("id", toDelete);
    if (error) throw error;
  }

  const existing = new Map((current ?? []).map((r) => [r.topic_id, r]));
  for (const [topicId, level] of Object.entries(selection)) {
    const row = existing.get(topicId);
    if (!row) {
      const { error } = await supabase
        .from("user_topics")
        .insert({ user_id: userId, topic_id: topicId, relationship_type: relationship, skill_level: level });
      if (error) throw error;
    } else if (row.skill_level !== level) {
      const { error } = await supabase.from("user_topics").update({ skill_level: level }).eq("id", row.id);
      if (error) throw error;
    }
  }
}
