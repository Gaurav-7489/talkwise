export const SKILL_LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];
export const SKILL_LABEL: Record<SkillLevel, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

export const METHODS = ["chat", "voice", "video"] as const;
export type CommunicationMethod = (typeof METHODS)[number];
export const METHOD_LABEL: Record<CommunicationMethod, string> = { chat: "Chat", voice: "Voice", video: "Video" };

export const LANGUAGES = [
  "English", "Hindi", "Bengali", "Marathi", "Tamil", "Telugu", "Kannada", "Malayalam", "Gujarati", "Punjabi",
  "Urdu", "Odia", "French", "German", "Spanish", "Portuguese", "Italian", "Dutch", "Arabic", "Russian",
  "Turkish", "Mandarin Chinese", "Japanese", "Korean", "Indonesian", "Swahili",
] as const;

export const REPORT_REASONS = [
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate_behavior", label: "Inappropriate behaviour" },
  { value: "misleading_profile", label: "Misleading profile" },
  { value: "other", label: "Other misconduct" },
] as const;

export const SESSION_STATUS_LABEL: Record<string, string> = {
  scheduled: "Scheduled",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
  no_show: "No-show",
};

export const REQUEST_STATUS_LABEL: Record<string, string> = {
  pending: "Pending",
  accepted: "Accepted",
  rejected: "Declined",
  cancelled: "Cancelled",
  expired: "Expired",
};
