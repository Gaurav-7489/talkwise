export type Mode = "text" | "voice" | "video";
export type Intent = "learner" | "helper";
export type Role = Intent | "both";
export type Profile = {
  id: string;
  full_name: string;
  bio: string;
  avatar_path: string | null;
  interests: string[];
  preferred_topics: string[];
  modes: Mode[];
  role_preference: Role;
  available: boolean;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
};
export type Topic = {
  id: string;
  name: string;
  description: string;
  category: string;
  created_at: string;
};
export type Skill = {
  profile_id: string;
  topic_id: string;
  created_at: string;
};
export type LearningRequest = {
  id: string;
  learner_id: string;
  helper_id: string;
  topic_id: string;
  topic: string;
  description: string;
  mode: Mode;
  status: "pending" | "accepted" | "rejected" | "cancelled";
  session_id: string | null;
  created_at: string;
  updated_at: string;
};
export type LearningSession = {
  id: string;
  learner_id: string;
  helper_id: string;
  topic_id: string;
  topic: string;
  mode: Mode;
  status: "active" | "completed";
  started_at: string;
  ended_at: string | null;
  closed_by: string | null;
  created_at: string;
};
export type Conversation = {
  id: string;
  session_id: string;
  created_at: string;
};
export type Message = {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};
export type QueueEntry = {
  id: string;
  user_id: string;
  topic_id: string;
  intent: Intent;
  mode: Mode;
  status: "waiting" | "matched" | "cancelled" | "expired";
  session_id: string | null;
  expires_at: string;
  created_at: string;
  updated_at: string;
};
export type Feedback = {
  id: string;
  session_id: string;
  user_id: string;
  rating: number;
  comment: string;
  created_at: string;
};
export type Block = {
  blocker_id: string;
  blocked_id: string;
  created_at: string;
};
export type Report = {
  id: string;
  session_id: string;
  reporter_id: string;
  reported_id: string;
  reason: string;
  details: string;
  created_at: string;
};
export type Notification = {
  id: string;
  user_id: string;
  title: string;
  body: string;
  href: string;
  read_at: string | null;
  created_at: string;
};
type Table<T, K extends keyof T = never> = {
  Row: T;
  Insert: Pick<T, K> & Partial<T>;
  Update: Partial<T>;
  Relationships: [];
};
type Rpc<Args, Returns> = { Args: Args; Returns: Returns };
export type Database = {
  public: {
    Tables: {
      profiles: Table<Profile, "id">;
      topics: Table<Topic, "id" | "name">;
      user_skills: Table<Skill, "profile_id" | "topic_id">;
      learning_requests: Table<LearningRequest>;
      sessions: Table<LearningSession>;
      conversations: Table<Conversation>;
      messages: Table<Message, "id" | "conversation_id" | "sender_id" | "body">;
      match_queue: Table<QueueEntry>;
      feedback: Table<Feedback>;
      blocks: Table<Block, "blocker_id" | "blocked_id">;
      reports: Table<Report>;
      notifications: Table<Notification>;
    };
    Views: Record<string, never>;
    Functions: {
      save_profile: Rpc<{ p_data: Record<string, unknown> }, Profile>;
      create_request: Rpc<
        {
          p_helper: string;
          p_topic_id: string;
          p_topic: string;
          p_description: string;
          p_mode: Mode;
        },
        string
      >;
      respond_request: Rpc<{ p_id: string; p_action: string }, string | null>;
      join_queue: Rpc<
        { p_topic: string; p_intent: Intent; p_mode: Mode },
        QueueEntry
      >;
      cancel_queue: Rpc<Record<string, never>, undefined>;
      finish_session: Rpc<{ p_session: string }, undefined>;
      block_user: Rpc<{ p_user: string }, undefined>;
      submit_feedback: Rpc<
        { p_session: string; p_rating: number; p_comment: string },
        undefined
      >;
      submit_report: Rpc<
        { p_session: string; p_reason: string; p_details: string },
        undefined
      >;
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
export type Helper = Profile & { skills: string[]; avatar_url?: string | null };
export type SessionSummary = LearningSession & {
  peer?: Pick<Profile, "id" | "full_name" | "avatar_path">;
  conversation_id?: string;
};
