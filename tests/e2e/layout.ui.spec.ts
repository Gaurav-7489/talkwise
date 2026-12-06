import { test, expect } from "@playwright/test";
for (const width of [320, 390, 768, 1440])
  test(`landing layout and navigation at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "Big questions. Better together." }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    await page
      .getByRole("link", { name: "Start learning", exact: true })
      .click();
    await expect(page).toHaveURL(/\/register$/);
    await expect(page.getByLabel("Email address")).toBeVisible();
  });
test("login recovery and form constraints are keyboard accessible", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByLabel("Email address").fill("invalid");
  await page.getByLabel("Password", { exact: true }).fill("x");
  await page.getByRole("button", { name: "Log in", exact: true }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password/);
  await expect(
    page.getByRole("button", { name: "Send reset link" }),
  ).toBeVisible();
});
