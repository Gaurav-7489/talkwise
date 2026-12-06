import { defineConfig } from "@playwright/test";
const proxyUrl = process.env.PLAYWRIGHT_PROXY_SERVER
  ? new URL(process.env.PLAYWRIGHT_PROXY_SERVER)
  : null;
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60000,
  webServer:
    process.env.PLAYWRIGHT_START_SERVER === "1"
      ? {
          command: "npm run start -- --hostname 127.0.0.1",
          url: "http://127.0.0.1:3000",
          reuseExistingServer: !process.env.CI,
          timeout: 60000,
        }
      : undefined,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    proxy: proxyUrl
      ? {
          server: proxyUrl.origin,
          username: decodeURIComponent(proxyUrl.username),
          password: decodeURIComponent(proxyUrl.password),
          bypass: "localhost,127.0.0.1",
        }
      : undefined,
  },
  reporter: [["list"], ["html", { open: "never" }]],
});
