import { test, expect, request as playwrightRequest } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
const ready =
  process.env.E2E_ALLOW_MUTATIONS === "1" &&
  Boolean(
    process.env.E2E_LEARNER_EMAIL &&
    process.env.E2E_LEARNER_PASSWORD &&
    process.env.E2E_HELPER_EMAIL &&
    process.env.E2E_HELPER_PASSWORD &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
test("two real accounts request, accept, exchange a Realtime message, complete, and give feedback", async ({
  request,
}, info) => {
  test.setTimeout(180000);
  test.skip(
    !ready,
    "Requires a dedicated configured Supabase test project, two confirmed accounts, and E2E_ALLOW_MUTATIONS=1.",
  );
  expect((await request.get("/")).ok()).toBe(true);
  console.log(
    "Public deployment reachable; authenticating dedicated test accounts.",
  );
  const baseURL = String(info.project.use.baseURL);
  const learner = await playwrightRequest.newContext({ baseURL }),
    helper = await playwrightRequest.newContext({ baseURL });
  const realtime = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false } },
  );
  try {
    for (const [context, email, password] of [
      [
        learner,
        process.env.E2E_LEARNER_EMAIL,
        process.env.E2E_LEARNER_PASSWORD,
      ],
      [helper, process.env.E2E_HELPER_EMAIL, process.env.E2E_HELPER_PASSWORD],
    ] as const) {
      const response = await context.post("/api/auth/login", {
        data: { email, password },
      });
      expect(response.ok()).toBe(true);
    }
    console.log("Both test accounts authenticated.");
    let helperId = "";
    for (const [context, name, role, skills] of [
      [learner, "E2E Learner", "learner", []],
      [helper, "E2E Helper", "helper", ["javascript"]],
    ] as const) {
      const response = await context.post("/api/profile", {
        data: {
          full_name: name,
          bio: "Dedicated integration test account.",
          avatar_path: null,
          interests: [],
          preferred_topics: ["javascript"],
          skills,
          modes: ["text"],
          role_preference: role,
          available: true,
        },
      });
      expect(response.ok()).toBe(true);
      if (role === "helper") helperId = (await response.json()).profile.id;
    }
    const create = await learner.post("/api/requests", {
      data: {
        helper_id: helperId,
        topic_id: "javascript",
        topic: "E2E promises",
        description: "Explain JavaScript promises for the integration test.",
        mode: "text",
      },
    });
    expect(create.status()).toBe(201);
    const id = (await create.json()).id;
    const accepted = await helper.post(`/api/requests/${id}`, {
      data: { action: "accept" },
    });
    expect(accepted.ok()).toBe(true);
    const sessionId = (await accepted.json()).session_id;
    const room = await learner.get(`/api/sessions/${sessionId}`);
    expect(room.ok()).toBe(true);
    const conversationId = (await room.json()).conversation.id;
    const { error } = await realtime.auth.signInWithPassword({
      email: process.env.E2E_HELPER_EMAIL!,
      password: process.env.E2E_HELPER_PASSWORD!,
    });
    expect(error).toBeNull();
    console.log("Room accepted and Realtime account authenticated.");
    const body = `A persisted realtime question ${randomUUID()}`;
    let resolveMessage: (v: unknown) => void = () => {};
    const delivered = new Promise((resolve) => {
      resolveMessage = resolve;
    });
    const channel = realtime.channel(`e2e-${randomUUID()}`).on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `conversation_id=eq.${conversationId}`,
      },
      (event) => {
        if (event.new.body === body) resolveMessage(event.new);
      },
    );
    await new Promise<void>((resolve, reject) => {
      channel.subscribe((status) => {
        if (status === "SUBSCRIBED") resolve();
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT")
          reject(new Error(status));
      });
    });
    console.log("Realtime channel subscribed; sending persisted message.");
    const send = await learner.post("/api/messages", {
      data: { id: randomUUID(), conversation_id: conversationId, body },
    });
    expect(send.status()).toBe(201);
    await expect(delivered).resolves.toBeTruthy();
    console.log("Realtime delivery received.");
    const history = await helper.get(
      `/api/messages?conversation_id=${conversationId}`,
    );
    expect(
      (await history.json()).messages.some(
        (m: { body: string }) => m.body === body,
      ),
    ).toBe(true);
    expect(
      (
        await learner.post(`/api/sessions/${sessionId}/finish`, { data: {} })
      ).ok(),
    ).toBe(true);
    expect(
      (
        await helper.post("/api/messages", {
          data: {
            id: randomUUID(),
            conversation_id: conversationId,
            body: "Cannot send after completion",
          },
        })
      ).status(),
    ).toBe(403);
    expect(
      (
        await learner.post("/api/feedback", {
          data: {
            session_id: sessionId,
            rating: 5,
            comment: "Integration test completed.",
          },
        })
      ).ok(),
    ).toBe(true);
    expect((await helper.post("/api/auth/logout", { data: {} })).ok()).toBe(
      true,
    );
    expect((await helper.get("/api/profile")).status()).toBe(401);
  } finally {
    await realtime.removeAllChannels();
    await realtime.auth.signOut();
    await learner.dispose();
    await helper.dispose();
  }
});
