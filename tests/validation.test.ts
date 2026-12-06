import { test } from "node:test";
import assert from "node:assert/strict";
import { safeNext, messageSchema, profileSchema } from "../src/lib/validation";
test("authentication callbacks retain local destinations and reject external/control-character redirects", () => {
  assert.equal(safeNext("/app/requests"), "/app/requests");
  assert.equal(safeNext("/app?view=history"), "/app?view=history");
  for (const value of [
    "//attacker.example",
    "https://attacker.example",
    "/\\attacker.example",
    "/\t/attacker.example",
    "/\n/attacker.example",
    " /app",
  ])
    assert.equal(safeNext(value), "/app");
  assert.equal(safeNext(null, "/onboarding"), "/onboarding");
});
test("message input rejects empty/oversized bodies and invalid conversation IDs", () => {
  const valid = {
    id: "079ca523-5bc3-4ee9-9a67-cd2fc0905a61",
    conversation_id: "079ca523-5bc3-4ee9-9a67-cd2fc0905a62",
    body: "A useful question.",
  };
  assert.equal(messageSchema.safeParse(valid).success, true);
  assert.equal(
    messageSchema.safeParse({ ...valid, body: "  " }).success,
    false,
  );
  assert.equal(
    messageSchema.safeParse({ ...valid, body: "x".repeat(4001) }).success,
    false,
  );
  assert.equal(
    messageSchema.safeParse({ ...valid, conversation_id: "not-an-id" }).success,
    false,
  );
});
test("a helper must declare expertise and every profile must choose a learning topic and mode", () => {
  const valid = {
    full_name: "Example Learner",
    bio: "",
    avatar_path: null,
    interests: [],
    preferred_topics: ["javascript"],
    skills: [],
    modes: ["text"],
    role_preference: "learner",
    available: true,
  };
  assert.equal(profileSchema.safeParse(valid).success, true);
  assert.equal(
    profileSchema.safeParse({ ...valid, role_preference: "helper" }).success,
    false,
  );
  assert.equal(profileSchema.safeParse({ ...valid, modes: [] }).success, false);
  assert.equal(
    profileSchema.safeParse({ ...valid, preferred_topics: [] }).success,
    false,
  );
});
