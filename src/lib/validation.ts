import { z } from "zod";
import { LANGUAGES, METHODS, SKILL_LEVELS } from "@/lib/constants";

export const profileDetailsSchema = z.object({
  display_name: z.string().trim().min(1, "Enter a display name").max(50, "Use at most 50 characters"),
  bio: z.string().trim().max(500, "Use at most 500 characters"),
});
export type ProfileDetailsInput = z.infer<typeof profileDetailsSchema>;

export const languagesSchema = z.array(z.enum(LANGUAGES)).max(10, "Choose up to 10 languages");

export const learningRequestSchema = z
  .object({
    topic_id: z.uuid("Choose a topic"),
    learning_objective: z.string().trim().min(5, "Describe your goal in at least 5 characters").max(500, "Use at most 500 characters"),
    communication_method: z.enum(METHODS),
    timing: z.enum(["now", "scheduled"]),
    requested_time: z.string().optional(),
  })
  .superRefine((v, ctx) => {
    if (v.timing === "scheduled") {
      const t = v.requested_time ? new Date(v.requested_time) : null;
      if (!t || Number.isNaN(t.getTime())) {
        ctx.addIssue({ code: "custom", path: ["requested_time"], message: "Choose a date and time" });
      } else if (t.getTime() < Date.now() + 5 * 60_000) {
        ctx.addIssue({ code: "custom", path: ["requested_time"], message: "Choose a time at least 5 minutes from now" });
      } else if (t.getTime() > Date.now() + 60 * 24 * 3600_000) {
        ctx.addIssue({ code: "custom", path: ["requested_time"], message: "Choose a time within 60 days" });
      }
    }
  });
export type LearningRequestInput = z.infer<typeof learningRequestSchema>;

export const matchCriteriaSchema = z.object({
  topic_id: z.uuid("Choose a topic"),
  skill_level: z.enum(SKILL_LEVELS),
  language: z.string().max(40).optional(),
  communication_method: z.enum(METHODS),
  timing: z.enum(["immediate", "scheduled"]),
});
export type MatchCriteriaInput = z.infer<typeof matchCriteriaSchema>;

export const feedbackSchema = z.object({
  rating: z.number().int().min(1, "Choose a rating").max(5),
  helpfulness: z.number().int().min(1, "Rate helpfulness").max(5),
  communication_quality: z.number().int().min(1, "Rate communication").max(5),
  comment: z.string().trim().max(1000, "Use at most 1000 characters"),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;

export const reportSchema = z.object({
  reason: z.enum(["harassment", "spam", "inappropriate_behavior", "misleading_profile", "other"], { error: "Choose a reason" }),
  description: z.string().trim().max(2000, "Use at most 2000 characters"),
});
export type ReportInput = z.infer<typeof reportSchema>;

export const topicAdminSchema = z.object({
  name: z.string().trim().min(2, "Use at least 2 characters").max(60),
  category: z.string().trim().min(2, "Use at least 2 characters").max(40),
  description: z.string().trim().max(300),
  is_active: z.boolean(),
});
export type TopicAdminInput = z.infer<typeof topicAdminSchema>;

export const messageSchema = z.string().trim().min(1).max(4000);
