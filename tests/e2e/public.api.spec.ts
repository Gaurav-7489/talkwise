import { test, expect } from "@playwright/test";
test("landing page and all public account/community routes respond", async ({
  request,
}) => {
  for (const path of [
    "/",
    "/login",
    "/register",
    "/forgot-password",
    "/reset-password",
    "/privacy",
    "/community",
  ]) {
    const response = await request.get(path);
    expect(response.status(), path).toBe(200);
    expect(await response.text()).not.toContain("Create Next App");
  }
  const home = await request.get("/");
  expect(await home.text()).toContain("Big questions.");
});
test("workspace redirects an unsigned visitor and private APIs reject access", async ({
  request,
}) => {
  const page = await request.get("/app");
  expect(new URL(page.url()).pathname).toMatch(/^\/(login|setup)$/);
  const api = await request.get("/api/sessions");
  expect([401, 503]).toContain(api.status());
  const body = await api.json();
  expect(body.error).toBeTruthy();
});
test("invalid auth input does not create a session", async ({ request }) => {
  const response = await request.post("/api/auth/login", {
    data: { email: "bad-email", password: "" },
  });
  expect([400, 503]).toContain(response.status());
  const privateResponse = await request.get("/api/profile");
  expect([401, 503]).toContain(privateResponse.status());
});
test("state-changing API rejects a cross-origin browser request", async ({
  request,
}) => {
  const response = await request.post("/api/auth/login", {
    headers: { Origin: "https://untrusted.example" },
    data: { email: "test@example.com", password: "unimportant" },
  });
  expect([403, 503]).toContain(response.status());
});
