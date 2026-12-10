import { describe, expect, it } from "vitest";
import { feedbackSchema, languagesSchema, learningRequestSchema, profileDetailsSchema, reportSchema, topicAdminSchema } from "@/lib/validation";

const topic_id = "3f1c2b8e-1d2a-4c3b-9e8f-0a1b2c3d4e5f";

describe("learningRequestSchema", () => {
  const base = { topic_id, learning_objective: "Understand recursion", communication_method: "chat" as const };
  it("accepts an immediate request", () => {
    expect(learningRequestSchema.safeParse({ ...base, timing: "now" }).success).toBe(true);
  });
  it("requires a time for scheduled requests", () => {
    expect(learningRequestSchema.safeParse({ ...base, timing: "scheduled" }).success).toBe(false);
  });
  it("rejects times less than 5 minutes ahead", () => {
    const soon = new Date(Date.now() + 60_000).toISOString();
    expect(learningRequestSchema.safeParse({ ...base, timing: "scheduled", requested_time: soon }).success).toBe(false);
  });
  it("rejects times more than 60 days ahead", () => {
    const far = new Date(Date.now() + 61 * 24 * 3600_000).toISOString();
    expect(learningRequestSchema.safeParse({ ...base, timing: "scheduled", requested_time: far }).success).toBe(false);
  });
  it("accepts a valid scheduled time", () => {
    const t = new Date(Date.now() + 24 * 3600_000).toISOString();
    expect(learningRequestSchema.safeParse({ ...base, timing: "scheduled", requested_time: t }).success).toBe(true);
  });
  it("rejects very short objectives and unknown methods", () => {
    expect(learningRequestSchema.safeParse({ ...base, learning_objective: "hi", timing: "now" }).success).toBe(false);
    expect(learningRequestSchema.safeParse({ ...base, communication_method: "fax", timing: "now" }).success).toBe(false);
  });
});

describe("feedbackSchema", () => {
  it("requires every rating between 1 and 5", () => {
    expect(feedbackSchema.safeParse({ rating: 5, helpfulness: 4, communication_quality: 3, comment: "" }).success).toBe(true);
    expect(feedbackSchema.safeParse({ rating: 0, helpfulness: 4, communication_quality: 3, comment: "" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ rating: 6, helpfulness: 4, communication_quality: 3, comment: "" }).success).toBe(false);
    expect(feedbackSchema.safeParse({ rating: 4.5, helpfulness: 4, communication_quality: 3, comment: "" }).success).toBe(false);
  });
  it("limits comments to 1000 characters", () => {
    expect(feedbackSchema.safeParse({ rating: 5, helpfulness: 5, communication_quality: 5, comment: "x".repeat(1001) }).success).toBe(false);
  });
});

describe("other schemas", () => {
  it("profile details", () => {
    expect(profileDetailsSchema.safeParse({ display_name: "  ", bio: "" }).success).toBe(false);
    expect(profileDetailsSchema.safeParse({ display_name: "Alice", bio: "x".repeat(501) }).success).toBe(false);
    expect(profileDetailsSchema.safeParse({ display_name: "Alice", bio: "Hi" }).success).toBe(true);
  });
  it("languages", () => {
    expect(languagesSchema.safeParse(["English", "Hindi"]).success).toBe(true);
    expect(languagesSchema.safeParse(["Klingon"]).success).toBe(false);
  });
  it("reports", () => {
    expect(reportSchema.safeParse({ reason: "spam", description: "" }).success).toBe(true);
    expect(reportSchema.safeParse({ reason: "because", description: "" }).success).toBe(false);
  });
  it("topics", () => {
    expect(topicAdminSchema.safeParse({ name: "Rust", category: "Programming", description: "", is_active: true }).success).toBe(true);
    expect(topicAdminSchema.safeParse({ name: "R", category: "Programming", description: "", is_active: true }).success).toBe(false);
  });
});
