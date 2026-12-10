
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "blocks": {
                  Row: {
                    "blocked_user_id": string,"blocker_id": string,"created_at": string,"id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "blocked_user_id": string,"blocker_id": string,"created_at"?: string,"id"?: string
                  }
                  Update: {
                    "blocked_user_id"?: string,"blocker_id"?: string,"created_at"?: string,"id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "blocks_blocked_user_id_fkey"
      columns: ["blocked_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "blocks_blocker_id_fkey"
      columns: ["blocker_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"calls": {
                  Row: {
                    "answered_at": string | null,"call_type": string,"callee_id": string | null,"caller_id": string | null,"created_at": string,"ended_at": string | null,"id": string,"session_id": string,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answered_at"?: string | null,"call_type": string,"callee_id"?: string | null,"caller_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"session_id": string,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "answered_at"?: string | null,"call_type"?: string,"callee_id"?: string | null,"caller_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"id"?: string,"session_id"?: string,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "calls_callee_id_fkey"
      columns: ["callee_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_caller_id_fkey"
      columns: ["caller_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "calls_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"conversation_members": {
                  Row: {
                    "conversation_id": string,"created_at": string,"id": string,"last_read_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id": string,"created_at"?: string,"id"?: string,"last_read_at"?: string,"user_id": string
                  }
                  Update: {
                    "conversation_id"?: string,"created_at"?: string,"id"?: string,"last_read_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversation_members_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "conversation_members_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"conversations": {
                  Row: {
                    "created_at": string,"id": string,"last_message_at": string | null,"pair_key": string,"session_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string | null,"pair_key": string,"session_id"?: string | null
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"last_message_at"?: string | null,"pair_key"?: string,"session_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "conversations_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"feedback": {
                  Row: {
                    "comment": string,"communication_quality": number,"created_at": string,"helpfulness": number,"id": string,"rating": number,"reviewed_user_id": string | null,"reviewer_id": string | null,"session_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "comment"?: string,"communication_quality": number,"created_at"?: string,"helpfulness": number,"id"?: string,"rating": number,"reviewed_user_id"?: string | null,"reviewer_id"?: string | null,"session_id": string
                  }
                  Update: {
                    "comment"?: string,"communication_quality"?: number,"created_at"?: string,"helpfulness"?: number,"id"?: string,"rating"?: number,"reviewed_user_id"?: string | null,"reviewer_id"?: string | null,"session_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "feedback_reviewed_user_id_fkey"
      columns: ["reviewed_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "feedback_reviewer_id_fkey"
      columns: ["reviewer_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "feedback_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"match_requests": {
                  Row: {
                    "communication_method": string,"created_at": string,"expires_at": string,"helper_id": string,"id": string,"learner_id": string,"learning_objective": string,"requested_time": string | null,"responded_at": string | null,"status": string,"topic_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "communication_method"?: string,"created_at"?: string,"expires_at": string,"helper_id": string,"id"?: string,"learner_id": string,"learning_objective": string,"requested_time"?: string | null,"responded_at"?: string | null,"status"?: string,"topic_id": string,"updated_at"?: string
                  }
                  Update: {
                    "communication_method"?: string,"created_at"?: string,"expires_at"?: string,"helper_id"?: string,"id"?: string,"learner_id"?: string,"learning_objective"?: string,"requested_time"?: string | null,"responded_at"?: string | null,"status"?: string,"topic_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "match_requests_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_requests_learner_id_fkey"
      columns: ["learner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "match_requests_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"matching_queue": {
                  Row: {
                    "created_at": string,"expires_at": string,"id": string,"matched_at": string | null,"matched_helper_id": string | null,"preferences": NonNullable<Json>,"status": string,"topic_id": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"expires_at"?: string,"id"?: string,"matched_at"?: string | null,"matched_helper_id"?: string | null,"preferences"?: NonNullable<Json>,"status"?: string,"topic_id": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"expires_at"?: string,"id"?: string,"matched_at"?: string | null,"matched_helper_id"?: string | null,"preferences"?: NonNullable<Json>,"status"?: string,"topic_id"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "matching_queue_matched_helper_id_fkey"
      columns: ["matched_helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matching_queue_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "matching_queue_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"messages": {
                  Row: {
                    "content": string,"conversation_id": string,"created_at": string,"id": string,"sender_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "content": string,"conversation_id": string,"created_at"?: string,"id"?: string,"sender_id"?: string | null
                  }
                  Update: {
                    "content"?: string,"conversation_id"?: string,"created_at"?: string,"id"?: string,"sender_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "messages_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "messages_sender_id_fkey"
      columns: ["sender_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"moderation_logs": {
                  Row: {
                    "action": string,"admin_id": string | null,"created_at": string,"id": string,"metadata": NonNullable<Json>,"reason": string,"target_user_id": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "action": string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"metadata"?: NonNullable<Json>,"reason"?: string,"target_user_id"?: string | null
                  }
                  Update: {
                    "action"?: string,"admin_id"?: string | null,"created_at"?: string,"id"?: string,"metadata"?: NonNullable<Json>,"reason"?: string,"target_user_id"?: string | null
                  }
                  Relationships: [
                    {
      foreignKeyName: "moderation_logs_admin_id_fkey"
      columns: ["admin_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "moderation_logs_target_user_id_fkey"
      columns: ["target_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"notifications": {
                  Row: {
                    "content": string,"created_at": string,"id": string,"is_read": boolean,"link": string | null,"reference_id": string | null,"title": string,"type": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "content"?: string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"link"?: string | null,"reference_id"?: string | null,"title": string,"type": string,"user_id": string
                  }
                  Update: {
                    "content"?: string,"created_at"?: string,"id"?: string,"is_read"?: boolean,"link"?: string | null,"reference_id"?: string | null,"title"?: string,"type"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "notifications_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "account_status": string,"availability": string,"avatar_url": string | null,"bio": string,"created_at": string,"display_name": string,"helped_sessions_count": number,"id": string,"last_seen_at": string | null,"onboarding_completed": boolean,"rating_avg": number | null,"rating_count": number,"role": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "account_status"?: string,"availability"?: string,"avatar_url"?: string | null,"bio"?: string,"created_at"?: string,"display_name": string,"helped_sessions_count"?: number,"id": string,"last_seen_at"?: string | null,"onboarding_completed"?: boolean,"rating_avg"?: number | null,"rating_count"?: number,"role"?: string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "account_status"?: string,"availability"?: string,"avatar_url"?: string | null,"bio"?: string,"created_at"?: string,"display_name"?: string,"helped_sessions_count"?: number,"id"?: string,"last_seen_at"?: string | null,"onboarding_completed"?: boolean,"rating_avg"?: number | null,"rating_count"?: number,"role"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reports": {
                  Row: {
                    "conversation_id": string | null,"created_at": string,"description": string,"id": string,"reason": string,"reported_user_id": string | null,"reporter_id": string | null,"resolution_note": string,"reviewed_at": string | null,"reviewed_by": string | null,"session_id": string | null,"status": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "conversation_id"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"reason": string,"reported_user_id"?: string | null,"reporter_id"?: string | null,"resolution_note"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"session_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Update: {
                    "conversation_id"?: string | null,"created_at"?: string,"description"?: string,"id"?: string,"reason"?: string,"reported_user_id"?: string | null,"reporter_id"?: string | null,"resolution_note"?: string,"reviewed_at"?: string | null,"reviewed_by"?: string | null,"session_id"?: string | null,"status"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reports_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reported_user_id_fkey"
      columns: ["reported_user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reporter_id_fkey"
      columns: ["reporter_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_reviewed_by_fkey"
      columns: ["reviewed_by"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "reports_session_id_fkey"
      columns: ["session_id"]
isOneToOne: false
      referencedRelation: "sessions"
      referencedColumns: ["id"]
    }
                  ]
                },"sessions": {
                  Row: {
                    "communication_method": string,"conversation_id": string | null,"created_at": string,"ended_at": string | null,"helper_id": string | null,"id": string,"learner_id": string | null,"learning_objective": string,"notes": string,"reminder_sent_at": string | null,"request_id": string | null,"room_id": string,"scheduled_at": string,"started_at": string | null,"status": string,"topic_id": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "communication_method"?: string,"conversation_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"helper_id"?: string | null,"id"?: string,"learner_id"?: string | null,"learning_objective"?: string,"notes"?: string,"reminder_sent_at"?: string | null,"request_id"?: string | null,"room_id"?: string,"scheduled_at"?: string,"started_at"?: string | null,"status"?: string,"topic_id": string,"updated_at"?: string
                  }
                  Update: {
                    "communication_method"?: string,"conversation_id"?: string | null,"created_at"?: string,"ended_at"?: string | null,"helper_id"?: string | null,"id"?: string,"learner_id"?: string | null,"learning_objective"?: string,"notes"?: string,"reminder_sent_at"?: string | null,"request_id"?: string | null,"room_id"?: string,"scheduled_at"?: string,"started_at"?: string | null,"status"?: string,"topic_id"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "sessions_conversation_id_fkey"
      columns: ["conversation_id"]
isOneToOne: false
      referencedRelation: "conversations"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_helper_id_fkey"
      columns: ["helper_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_learner_id_fkey"
      columns: ["learner_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_request_id_fkey"
      columns: ["request_id"]
isOneToOne: true
      referencedRelation: "match_requests"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "sessions_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    }
                  ]
                },"topics": {
                  Row: {
                    "category": string,"created_at": string,"description": string,"id": string,"is_active": boolean,"name": string,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category": string,"created_at"?: string,"description"?: string,"id"?: string,"is_active"?: boolean,"name": string,"slug": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"description"?: string,"id"?: string,"is_active"?: boolean,"name"?: string,"slug"?: string
                  }
                  Relationships: [
                    
                  ]
                },"user_preferences": {
                  Row: {
                    "appearance": string,"discoverable": boolean,"id": string,"languages": (string)[],"notification_preferences": NonNullable<Json>,"show_online_status": boolean,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "appearance"?: string,"discoverable"?: boolean,"id"?: string,"languages"?: (string)[],"notification_preferences"?: NonNullable<Json>,"show_online_status"?: boolean,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "appearance"?: string,"discoverable"?: boolean,"id"?: string,"languages"?: (string)[],"notification_preferences"?: NonNullable<Json>,"show_online_status"?: boolean,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_preferences_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"user_topics": {
                  Row: {
                    "created_at": string,"id": string,"relationship_type": string,"skill_level": string,"topic_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"relationship_type": string,"skill_level"?: string,"topic_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"relationship_type"?: string,"skill_level"?: string,"topic_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "user_topics_topic_id_fkey"
      columns: ["topic_id"]
isOneToOne: false
      referencedRelation: "topics"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "user_topics_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "admin_list_moderation_logs":
{ Args: { "p_limit"?: number,"p_offset"?: number }; Returns: {
              "action": string,"admin_username": string,"created_at": string,"id": string,"metadata": Json,"reason": string,"target_username": string,"total_count": number
            }[]
                           },
"admin_list_reports":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_status"?: string }; Returns: {
              "conversation_id": string,"created_at": string,"description": string,"id": string,"reason": string,"reported_account_status": string,"reported_display_name": string,"reported_user_id": string,"reported_username": string,"reporter_id": string,"reporter_username": string,"resolution_note": string,"reviewed_at": string,"reviewed_by_username": string,"session_id": string,"status": string,"total_count": number
            }[]
                           },
"admin_list_users":
{ Args: { "p_limit"?: number,"p_offset"?: number,"p_search"?: string,"p_status"?: string }; Returns: {
              "account_status": string,"completed_sessions": number,"created_at": string,"display_name": string,"id": string,"last_seen_at": string,"onboarding_completed": boolean,"reports_against": number,"role": string,"total_count": number,"username": string
            }[]
                           },
"admin_save_topic":
{ Args: { "p_category": string,"p_description"?: string,"p_id": string,"p_is_active"?: boolean,"p_name": string }; Returns: string
                           },
"admin_set_account_status":
{ Args: { "p_reason": string,"p_status": string,"p_user_id": string }; Returns: undefined
                           },
"admin_stats":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"admin_update_report":
{ Args: { "p_note"?: string,"p_report_id": string,"p_status": string }; Returns: undefined
                           },
"block_user":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"cancel_request":
{ Args: { "p_request_id": string }; Returns: undefined
                           },
"cancel_session":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"complete_onboarding":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"complete_session":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"create_match_request":
{ Args: { "p_communication_method"?: string,"p_helper_id": string,"p_learning_objective": string,"p_requested_time"?: string,"p_topic_id": string }; Returns: string
                           },
"discover_helpers":
{ Args: { "p_available_only"?: boolean,"p_category"?: string,"p_language"?: string,"p_limit"?: number,"p_min_rating"?: number,"p_offset"?: number,"p_online_only"?: boolean,"p_search"?: string,"p_skill_level"?: string,"p_sort"?: string,"p_topic_id"?: string }; Returns: {
              "availability": string,"avatar_url": string,"bio": string,"display_name": string,"helped_sessions_count": number,"id": string,"is_online": boolean,"languages": (string)[],"rating_avg": number,"rating_count": number,"teach_topics": Json,"total_count": number,"username": string
            }[]
                           },
"end_call":
{ Args: { "p_call_id": string }; Returns: undefined
                           },
"find_matches":
{ Args: { "p_immediate"?: boolean,"p_language"?: string,"p_limit"?: number,"p_method"?: string,"p_skill_level"?: string,"p_topic_id": string }; Returns: {
              "availability": string,"avatar_url": string,"bio": string,"breakdown": Json,"display_name": string,"helped_sessions_count": number,"helper_id": string,"is_online": boolean,"languages": (string)[],"rating_avg": number,"rating_count": number,"score": number,"skill_level": string,"username": string
            }[]
                           },
"get_conversation":
{ Args: { "p_conversation_id": string }; Returns: {
              "blocked": boolean,"can_message": boolean,"conversation_id": string,"other_active": boolean,"other_avatar_url": string,"other_display_name": string,"other_is_online": boolean,"other_last_read_at": string,"other_user_id": string,"other_username": string,"session_id": string,"session_status": string,"topic_name": string
            }[]
                           },
"get_online_status":
{ Args: { "p_user_ids": (string)[] }; Returns: {
              "is_online": boolean,"user_id": string
            }[]
                           },
"get_profile":
{ Args: { "p_username": string }; Returns: Json
                           },
"hit_rate_limit":
{ Args: { "p_key": string,"p_max": number,"p_window_seconds": number }; Returns: boolean
                           },
"join_matching_queue":
{ Args: { "p_language"?: string,"p_method"?: string,"p_skill_level"?: string,"p_timing"?: string,"p_topic_id": string }; Returns: string
                           },
"leave_matching_queue":
{ Args: { "p_queue_id": string }; Returns: undefined
                           },
"list_blocked_users":
{ Args: Record<PropertyKey, never>; Returns: {
              "avatar_url": string,"blocked_at": string,"display_name": string,"user_id": string,"username": string
            }[]
                           },
"list_conversations":
{ Args: { "p_search"?: string }; Returns: {
              "can_message": boolean,"conversation_id": string,"last_message": string,"last_message_at": string,"last_message_sender_id": string,"other_avatar_url": string,"other_display_name": string,"other_is_online": boolean,"other_last_read_at": string,"other_user_id": string,"other_username": string,"session_id": string,"session_status": string,"topic_name": string,"unread_count": number
            }[]
                           },
"mark_conversation_read":
{ Args: { "p_conversation_id": string }; Returns: undefined
                           },
"mark_session_no_show":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"my_progress":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"prepare_account_deletion":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"reset_rate_limit":
{ Args: { "p_key": string }; Returns: undefined
                           },
"respond_to_call":
{ Args: { "p_accept": boolean,"p_call_id": string }; Returns: undefined
                           },
"respond_to_request":
{ Args: { "p_accept": boolean,"p_request_id": string }; Returns: string
                           },
"run_maintenance":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"start_call":
{ Args: { "p_call_type": string,"p_session_id": string }; Returns: string
                           },
"start_session":
{ Args: { "p_session_id": string }; Returns: undefined
                           },
"submit_feedback":
{ Args: { "p_comment"?: string,"p_communication_quality": number,"p_helpfulness": number,"p_rating": number,"p_session_id": string }; Returns: string
                           },
"submit_report":
{ Args: { "p_conversation_id"?: string,"p_description"?: string,"p_reason": string,"p_reported_user_id": string,"p_session_id"?: string }; Returns: string
                           },
"topic_overview":
{ Args: Record<PropertyKey, never>; Returns: {
              "category": string,"description": string,"helpers": number,"id": string,"learners": number,"name": string,"slug": string
            }[]
                           },
"touch_last_seen":
{ Args: Record<PropertyKey, never>; Returns: undefined
                           },
"unblock_user":
{ Args: { "p_user_id": string }; Returns: undefined
                           },
"unread_counts":
{ Args: Record<PropertyKey, never>; Returns: Json
                           },
"update_session_notes":
{ Args: { "p_notes": string,"p_session_id": string }; Returns: undefined
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
