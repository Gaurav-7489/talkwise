import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import type { ChatMessage } from "@/components/chat/chat-panel";

export const CHAT_PAGE_SIZE = 30;

/** Loads one conversation for the signed-in member, or null if they are not a member. */
export async function loadConversation(supabase: SupabaseClient<Database>, conversationId: string) {
  const { data: rows, error } = await supabase.rpc("get_conversation", { p_conversation_id: conversationId });
  const info = rows?.[0];
  if (error || !info) return null;

  const { data } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, content, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(CHAT_PAGE_SIZE);

  const messages = ((data ?? []) as ChatMessage[]).reverse();

  let disabledReason: string | undefined;
  if (!info.can_message) {
    if (info.blocked) disabledReason = "Messaging is unavailable because one of you has blocked the other.";
    else if (!info.other_user_id) disabledReason = "This member has deleted their account.";
    else if (!info.other_active) disabledReason = "This member's account is not active.";
    else disabledReason = "You can no longer send messages in this conversation.";
  }

  return { info, messages, hasMore: (data ?? []).length === CHAT_PAGE_SIZE, disabledReason };
}
