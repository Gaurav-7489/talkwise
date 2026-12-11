import { expect, test, type Page } from "@playwright/test";

/**
 * End-to-end checks. The app needs a sign-in; page data is local sample data.
 * Credentials default to the ones in src/lib/auth/config.ts and can be
 * overridden with TALKWISE_USERNAME / TALKWISE_PASSWORD.
 */

const USERNAME = process.env.TALKWISE_USERNAME || "demo";
const PASSWORD = process.env.TALKWISE_PASSWORD || "TalkWise@2026";

const ROUTES = [
  "/dashboard",
  "/discover",
  "/discover?q=python",
  "/match",
  "/topics",
  "/requests",
  "/messages",
  "/messages/c-priya",
  "/sessions",
  "/sessions/s-python-live",
  "/sessions/s-done-1",
  "/progress",
  "/profile",
  "/profile/edit",
  "/u/priya.codes",
  "/notifications",
  "/settings",
  "/help",
  "/admin",
  "/admin/users",
  "/admin/reports",
  "/admin/topics",
  "/admin/logs",
  "/about",
  "/privacy",
  "/terms",
];

function collectErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  return errors;
}

async function signIn(page: Page, path = "/login") {
  await page.goto(path);
  await page.getByLabel("Username").fill(USERNAME);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("sign-in", () => {
  test("protected pages redirect to the sign-in page", async ({ page }) => {
    for (const path of ["/", "/dashboard", "/register", "/onboarding"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
    await page.goto("/sessions");
    await expect(page).toHaveURL(/\/login\?next=%2Fsessions/);
    // Public pages stay open.
    await page.goto("/about");
    await expect(page).toHaveURL(/\/about$/);
  });

  test("wrong credentials show an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Username").fill(USERNAME);
    await page.getByLabel("Password", { exact: true }).fill("wrong-password");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("Incorrect username or password");
    await expect(page).toHaveURL(/\/login/);
    await page.getByLabel("Password", { exact: true }).fill("");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("Enter your username and password");
  });

  test("signs in, returns to the requested page, and logs out", async ({ page }) => {
    await page.goto("/sessions");
    await page.getByLabel("Username").fill(USERNAME);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/sessions$/);

    // Signed in: /login goes to the dashboard.
    await page.goto("/login");
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByText("Demo mode.")).toBeVisible();

    await page.getByRole("button", { name: "Account menu" }).click();
    await expect(page.getByText(`Signed in as ${USERNAME}`)).toBeVisible();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login\?signedOut=1/);
    await expect(page.getByText("You have been signed out.")).toBeVisible();

    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });

  test("a forged session cookie is rejected", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: "tw_session", value: "eyJ1IjoiZGVtbyIsImV4cCI6OTk5OTk5OTk5OX0.forged", url: baseURL! }]);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
  });
});

test.describe("app", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
    await expect(page).toHaveURL(/\/dashboard$/);
  });

test("every route renders without errors", async ({ page }) => {
  const errors = collectErrors(page);
  for (const path of ROUTES) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBeLessThan(400);
    await expect(page.locator("h1").first(), path).toBeVisible();
    await expect(page.getByText("This page could not be found")).toHaveCount(0);
  }
  expect(errors).toEqual([]);
});

test("simulated chat delivers a message and a reply", async ({ page }) => {
  await page.goto("/messages/c-sofia");
  const box = page.getByPlaceholder(/^Message /);
  await box.fill("Hello! Thanks for yesterday");
  await page.getByRole("button", { name: "Send message" }).click();
  const thread = page.getByLabel("Messages", { exact: true });
  await expect(thread.getByText("Hello! Thanks for yesterday")).toBeVisible();
  const before = (await thread.innerText()).length;
  await expect(page.getByLabel("Seen").last()).toBeVisible({ timeout: 10_000 });
  // The partner types and answers with a canned reply.
  await expect.poll(async () => (await thread.innerText()).length, { timeout: 15_000 }).toBeGreaterThan(before + 5);
});

test("simulated video call connects and ends", async ({ page }) => {
  await page.goto("/messages/c-priya");
  await page.getByRole("button", { name: /^Video call / }).click();
  const call = page.getByRole("dialog", { name: /Video call with/ });
  await expect(call).toBeVisible();
  await expect(call.getByText(/Simulated/).first()).toBeVisible();
  await expect(call.getByRole("button", { name: "Leave call" })).toBeVisible({ timeout: 10_000 });
  await call.getByRole("button", { name: "Mute" }).click();
  await expect(call.getByRole("button", { name: "Unmute" })).toBeVisible();
  await call.getByRole("button", { name: "Leave call" }).click();
  await expect(call).toBeHidden();
});

test("accepting a request creates a session", async ({ page }) => {
  await page.goto("/requests");
  await expect(page.getByRole("button", { name: /^Accept/ }).first()).toBeVisible();
  const before = await page.getByRole("button", { name: /^Accept/ }).count();
  expect(before).toBeGreaterThan(0);
  await page.getByRole("button", { name: /^Accept/ }).first().click();
  await expect(page.getByRole("button", { name: /^Accept/ })).toHaveCount(before - 1);
  await page.getByRole("button", { name: "Open", exact: true }).click();
  await expect(page).toHaveURL(/\/sessions\/[\w-]+/);
});

test("state persists in localStorage and resets", async ({ page }) => {
  await page.goto("/notifications");
  await page.getByRole("button", { name: /Mark all (as )?read/i }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: /Notifications, \d+ unread/ })).toHaveCount(0);
  const stored = await page.evaluate(() => localStorage.getItem("talkwise-demo"));
  expect(stored).toContain('"version"');
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("pages fit the screen width", async ({ page }) => {
    for (const path of ["/dashboard", "/discover", "/messages", "/messages/c-priya", "/sessions", "/progress", "/admin/users"]) {
      await page.goto(path);
      await expect(page.locator("h1:visible, [aria-label='Messages']:visible").first()).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(1);
    }
  });
});
});
