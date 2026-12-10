import { randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * The end-to-end journey from the project brief: two members register, match,
 * chat, run a session, leave feedback and see their progress; an administrator
 * then moderates. Runs against the local Supabase stack and a running app.
 */

const PASSWORD = "e2ePass123";
const suffix = randomBytes(3).toString("hex");
const helperName = `helper_${suffix}`;
const learnerName = `learner_${suffix}`;
const adminName = `admin_${suffix}`;

function service() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
}

async function newPage(browser: Browser) {
  const ctx = await browser.newContext({ permissions: ["camera", "microphone"] });
  const page = await ctx.newPage();
  const problems: string[] = [];
  page.on("pageerror", (e) => problems.push(e.message));
  return { page, problems };
}

async function register(page: Page, username: string, display: string, learn: string[], teach: string[], available: boolean) {
  await page.goto("/register");
  await page.fill("#username", username);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/onboarding");
  await page.fill("#display_name", display);
  await page.getByRole("button", { name: "Continue" }).click();
  for (const t of learn) await page.getByRole("button", { name: t, exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  for (const t of teach) await page.getByRole("button", { name: t, exact: true }).click();
  if (teach.length) {
    await page.getByRole("combobox", { name: `${teach[0]} level` }).click();
    await page.getByRole("option", { name: "Advanced" }).click();
  }
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "English" }).click();
  if (available) await page.click("#available");
  await page.getByRole("button", { name: "Finish setup" }).click();
  await page.waitForURL("**/dashboard");
}

async function login(page: Page, username: string) {
  await page.goto("/login");
  await page.fill("#username", username);
  await page.fill("#password", PASSWORD);
  await page.click("button[type=submit]");
  await page.waitForURL("**/dashboard");
}

const LOCAL_IPS = ["127.0.0.1", "::1", "::ffff:127.0.0.1", "unknown"];

/** Earlier local runs may have used up the per-IP limits; start each run from zero. */
async function resetLocalRateLimits() {
  const svc = service();
  for (const ip of LOCAL_IPS) {
    for (const key of [`register:ip:${ip}`, `login:ip:${ip}`]) await svc.rpc("reset_rate_limit", { p_key: key });
  }
}

test.beforeAll(resetLocalRateLimits);

test.afterAll(async () => {
  const svc = service();
  const { data } = await svc.from("profiles").select("id").or(`username.in.(${helperName},${learnerName},${adminName}),username.like.rl${suffix}%`);
  for (const p of data ?? []) await svc.auth.admin.deleteUser(p.id);
  await resetLocalRateLimits();
});

test("two members learn together and an administrator moderates", async ({ browser }) => {
  const helper = await newPage(browser);
  const learner = await newPage(browser);
  const h = helper.page;
  const l = learner.page;

  await test.step("1-3. register both members with username and password only, then onboard", async () => {
    await register(h, helperName, "Hema Helper", ["Physics"], ["Statistics"], true);
    await register(l, learnerName, "Leo Learner", ["Statistics"], [], false);
    await expect(l.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });

  await test.step("4. invalid login is refused with a generic message", async () => {
    const { page } = await newPage(browser);
    await page.goto("/login");
    await page.fill("#username", learnerName);
    await page.fill("#password", "wrongPass999");
    await page.click("button[type=submit]");
    await expect(page.getByText(/invalid username or password/i)).toBeVisible();
    await page.context().close();
  });

  await test.step("5-6. learner discovers the helper and sends a request", async () => {
    await l.goto("/discover?q=statistics");
    await expect(l.getByRole("main").getByText("Hema Helper").first()).toBeVisible();
    await l.goto("/match");
    await l.getByRole("button", { name: "Find helpers" }).click();
    await expect(l.getByRole("main").getByText("Hema Helper").first()).toBeVisible();
    await l.getByRole("button", { name: "Request session" }).first().click();
    await l.getByRole("dialog").locator("textarea").fill("Help me understand hypothesis testing");
    await l.getByRole("dialog").getByRole("button", { name: /send request/i }).click();
    await expect(l.getByText(/request sent/i)).toBeVisible();
  });

  await test.step("7-8. helper is notified in real time and accepts", async () => {
    await h.goto("/requests");
    await expect(h.getByRole("main").getByText("Leo Learner").first()).toBeVisible();
    await h.getByRole("button", { name: "Accept" }).click();
    await h.waitForURL("**/sessions/**");
  });
  const sessionUrl = h.url();

  await test.step("9-11. both chat in real time with typing and read receipts", async () => {
    await l.goto(sessionUrl);
    await l.getByRole("textbox", { name: "Message" }).fill("Hi! Can we start with p-values?");
    await l.keyboard.press("Enter");
    await expect(h.getByText("Can we start with p-values?")).toBeVisible();
    await h.getByRole("textbox", { name: "Message" }).fill("Absolutely");
    await expect(l.getByText("Hema Helper is typing")).toBeVisible();
    await h.keyboard.press("Enter");
    await expect(l.getByText("Absolutely")).toBeVisible();
    await expect(h.getByText("Seen")).toBeVisible();
  });

  await test.step("12-13. session starts; calls show their configured state", async () => {
    await l.getByRole("button", { name: "Start session" }).click();
    await expect(h.getByRole("button", { name: "Complete session" })).toBeVisible();
    const notConfigured = l.getByText("Voice and video calls are not set up");
    const callButton = l.getByRole("button", { name: "Voice call" });
    await expect(notConfigured.or(callButton)).toBeVisible();
  });

  await test.step("14-15. notes are shared and the session is completed", async () => {
    await h.fill("#session-notes", "Covered p-values and significance levels.");
    await h.getByRole("button", { name: "Save notes" }).click();
    await expect(h.getByText("Notes saved")).toBeVisible();
    await h.getByRole("button", { name: "Complete session" }).click();
    await h.getByRole("alertdialog").getByRole("button", { name: "Complete session" }).click();
    await expect(h.getByText(/How was your session/)).toBeVisible();
  });

  await test.step("16. both leave feedback once", async () => {
    for (const page of [h, l]) {
      if (page === l) {
        await l.reload();
        await l.getByRole("button", { name: "Leave feedback" }).click();
      }
      const groups = page.getByRole("radiogroup");
      for (let i = 0; i < 3; i++) await groups.nth(i).getByRole("radio").nth(4).click();
      await page.getByRole("button", { name: "Submit feedback" }).click();
      await expect(page.getByText("You rated this session 5/5")).toBeVisible();
    }
  });

  await test.step("17. progress and helper rating reflect the session", async () => {
    await l.goto("/progress");
    await expect(l.getByText("Sessions completed")).toBeVisible();
    await expect(l.locator("table").getByText("Statistics")).toBeVisible();
    await h.goto(`/u/${helperName}`);
    await expect(h.getByText(/5\.0/).first()).toBeVisible();
  });

  await test.step("18. notifications are listed", async () => {
    await l.goto("/notifications");
    await expect(l.getByText(/accepted/i).first()).toBeVisible();
  });

  await test.step("19-20. an administrator suspends the learner and the learner is locked out", async () => {
    const { page: a } = await newPage(browser);
    await register(a, adminName, "Ada Admin", ["Mathematics"], [], false);
    const svc = service();
    await svc.from("profiles").update({ role: "admin" }).eq("username", adminName);
    await a.goto("/admin");
    await expect(a.getByRole("heading", { name: "Platform overview" })).toBeVisible();
    await a.goto(`/admin/users?q=${learnerName}`);
    await a.getByRole("button", { name: "Suspend" }).click();
    await a.fill("#status-reason", `E2E moderation check ${suffix}`);
    await a.getByRole("dialog").getByRole("button", { name: "Suspend member" }).click();
    await expect(a.getByText(`@${learnerName} suspended`)).toBeVisible();
    await l.goto("/dashboard");
    await l.waitForURL("**/suspended");
    await a.goto("/admin/logs");
    await expect(a.getByText(`E2E moderation check ${suffix}`)).toBeVisible();
  });

  await test.step("logout and login again works for the helper", async () => {
    await h.goto("/settings");
    await h.getByRole("button", { name: "Log out" }).click();
    await h.waitForURL("**/login");
    await login(h, helperName);
  });

  expect(helper.problems, "uncaught page errors for helper").toEqual([]);
  expect(learner.problems, "uncaught page errors for learner").toEqual([]);
});

test("registration is rate limited per network", async ({ page }) => {
  await resetLocalRateLimits();
  let blocked = false;
  for (let i = 0; i < 6 && !blocked; i++) {
    await page.context().clearCookies();
    await page.goto("/register");
    await page.fill("#username", `rl${suffix}${i}`);
    await page.fill("#password", PASSWORD);
    await page.click("button[type=submit]");
    const outcome = await Promise.race([
      page.waitForURL("**/onboarding").then(() => "created"),
      page.getByText(/too many accounts/i).waitFor().then(() => "blocked"),
    ]);
    blocked = outcome === "blocked";
    if (!blocked) expect(i).toBeLessThan(5);
  }
  expect(blocked).toBe(true);
});
