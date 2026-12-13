import { defineConfig, devices } from "@playwright/test";

// Set E2E_BASE_URL (e.g. http://localhost:8000) to test a running container instead of `next dev`.
const externalBaseUrl = process.env.E2E_BASE_URL;
const DEV_SERVER_PORT = 3210;
const DEV_SERVER_URL = `http://localhost:${DEV_SERVER_PORT}`;

export default defineConfig({
  testDir: "./e2e",
  // `.e2e.ts` keeps these browser tests out of vitest's default `*.test.ts` / `*.spec.ts` match.
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: {
    baseURL: externalBaseUrl ?? DEV_SERVER_URL,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1366, height: 768 } } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: externalBaseUrl
    ? undefined
    : {
        command: `npx next dev -p ${DEV_SERVER_PORT}`,
        url: DEV_SERVER_URL,
        // Never reuse: a stale server on the port would silently test the wrong app.
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
