import { z } from "zod";
export const modeSchema = z.enum(["text", "voice", "video"]);
export const idSchema = z.uuid();
export const credentialsSchema = z.object({
  email: z.email().max(254),
  password: z.string().min(10, "Use at least 10 characters.").max(72),
});
export const profileSchema = z
  .object({
    full_name: z.string().trim().min(2).max(80),
    bio: z.string().trim().max(500),
    avatar_path: z.string().max(200).nullable(),
    interests: z.array(z.string().trim().min(1).max(40)).max(8),
    preferred_topics: z
      .array(z.string().min(1).max(60))
      .min(1, "Choose at least one learning topic.")
      .max(12),
    skills: z.array(z.string().min(1).max(60)).max(12),
    modes: z
      .array(modeSchema)
      .min(1, "Choose at least one communication mode.")
      .max(3),
    role_preference: z.enum(["learner", "helper", "both"]),
    available: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.role_preference !== "learner" && !data.skills.length)
      ctx.addIssue({
        code: "custom",
        path: ["skills"],
        message: "Choose a topic you can help with.",
      });
  });
export const requestSchema = z.object({
  helper_id: idSchema,
  topic_id: z.string().min(1).max(60),
  topic: z.string().trim().min(3).max(120),
  description: z.string().trim().min(10).max(1500),
  mode: modeSchema,
});
export const queueSchema = z.object({
  topic_id: z.string().min(1).max(60),
  intent: z.enum(["learner", "helper"]),
  mode: modeSchema,
});
export const messageSchema = z.object({
  id: idSchema,
  conversation_id: idSchema,
  body: z.string().trim().min(1).max(4000),
});
export const feedbackSchema = z.object({
  session_id: idSchema,
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(1000),
});
export const reportSchema = z.object({
  session_id: idSchema,
  reason: z.enum(["harassment", "spam", "inappropriate_content", "other"]),
  details: z.string().trim().min(10).max(2000),
});
export function safeNext(value: string | null, fallback = "/app") {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    value.includes("\\") ||
    [...value].some((c) => c.charCodeAt(0) <= 32 || c.charCodeAt(0) === 127)
  )
    return fallback;
  return value;
}
