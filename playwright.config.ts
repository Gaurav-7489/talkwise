import { defineConfig } from "@playwright/test";
import { config } from "dotenv";

config({ path: ".env.local", quiet: true });

const port = Number(process.env.E2E_PORT ?? 3000);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL,
    trace: "off",
    viewport: { width: 1280, height: 900 },
    launchOptions: {
      // Use a pre-installed browser when one is provided (e.g. in CI containers).
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_PATH || undefined,
      args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"],
    },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : { command: `npx next dev -p ${port}`, url: `${baseURL}/dashboard`, reuseExistingServer: true, timeout: 180_000 },
});
