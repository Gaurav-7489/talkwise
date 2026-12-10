/** Maps machine-readable database errors to user-facing messages. */
const MESSAGES: Record<string, string> = {
  not_authenticated: "Please log in again.",
  account_suspended: "Your account is suspended.",
  forbidden: "You do not have permission to do that.",
  invalid_input: "Some of the details are not valid.",
  invalid_method: "Choose chat, voice or video.",
  invalid_objective: "Describe what you want to learn in 5–500 characters.",
  invalid_requested_time: "Choose a time at least 5 minutes from now and within 60 days.",
  cannot_request_self: "You cannot send a request to yourself.",
  onboarding_required: "Finish setting up your profile first.",
  onboarding_topics_required: "Pick at least one topic to learn or teach.",
  helper_not_found: "This helper is not available.",
  helper_does_not_teach_topic: "This helper does not teach that topic.",
  helper_unavailable: "This helper is not available right now. Schedule a time instead.",
  duplicate_request: "You already have a pending request with this helper for this topic.",
  too_many_pending_requests: "You have 10 pending requests. Wait for responses or cancel some first.",
  blocked: "You cannot interact with this member.",
  request_not_found: "Request not found.",
  request_not_pending: "This request has already been handled.",
  request_expired: "This request has expired.",
  request_no_longer_valid: "This request is no longer valid.",
  participant_busy: "One of you is already in an active session.",
  schedule_conflict: "One of you already has a session within an hour of that time.",
  session_not_found: "Session not found.",
  session_not_startable: "This session cannot be started.",
  session_too_early: "This session can be started 15 minutes before its scheduled time.",
  session_not_active: "This session is not active.",
  session_not_cancellable: "Only scheduled sessions can be cancelled.",
  session_closed: "This session is closed.",
  session_not_completed: "Feedback can be left after the session is completed.",
  notes_too_long: "Notes can be at most 5000 characters.",
  invalid_feedback_target: "Feedback cannot be submitted for this session.",
  invalid_rating: "Ratings must be between 1 and 5.",
  comment_too_long: "Comments can be at most 1000 characters.",
  duplicate_feedback: "You have already left feedback for this session.",
  conversation_not_found: "Conversation not found.",
  invalid_call_type: "Choose a voice or video call.",
  call_not_allowed: "Calling is not available for this session.",
  call_in_progress: "A call is already in progress for this session.",
  call_not_found: "Call not found.",
  call_not_ringing: "This call is no longer ringing.",
  cannot_block_self: "You cannot block yourself.",
  user_not_found: "Member not found.",
  cannot_report_self: "You cannot report yourself.",
  invalid_reason: "Choose a reason.",
  description_too_long: "The description can be at most 2000 characters.",
  too_many_reports: "You have submitted many reports today. Please try again later.",
  invalid_status: "Invalid status.",
  cannot_moderate_self: "You cannot moderate your own account or reports involving you.",
  reason_required: "Give a short reason.",
  report_not_found: "Report not found.",
  topic_not_found: "Topic not found.",
  topic_exists: "A topic with this name already exists.",
};

export function friendlyError(error: { message?: string } | null | undefined, fallback = "Something went wrong. Please try again."): string {
  if (!error?.message) return fallback;
  const code = error.message.trim();
  if (MESSAGES[code]) return MESSAGES[code];
  if (/row-level security|permission denied/i.test(code)) return "You do not have permission to do that.";
  if (/fetch failed|network/i.test(code)) return "Network error. Check your connection and try again.";
  return fallback;
}

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
