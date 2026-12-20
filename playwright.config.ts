import { defineConfig, devices } from "@playwright/test";

/** Set to run the suite against a deployment instead of a local build. */
const remote = process.env.PLAYWRIGHT_BASE_URL;
const baseURL = remote ?? "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // Set to use an already installed Chromium instead of Playwright's own.
        launchOptions: process.env.PW_CHROMIUM_PATH
          ? { executablePath: process.env.PW_CHROMIUM_PATH }
          : {},
      },
    },
    {
      // Playwright's WebKit build: the engine behind Safari, not Safari itself.
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
    {
      // Phone journeys in WebKit with iPhone size, touch and user agent.
      name: "iphone",
      use: { ...devices["iPhone 15"] },
      testMatch: /(mobile|planner-booking|journeys|final-refinement)\.spec\.ts/,
    },
  ],
  webServer: remote
    ? undefined
    : {
        command: "npm run start",
        url: "http://127.0.0.1:3000",
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      },
});
