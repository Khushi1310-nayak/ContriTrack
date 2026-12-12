import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 90000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['list']],

  // Run against a local Next.js dev server when PLAYWRIGHT_BASE_URL is
  // localhost, otherwise against the live production site. This removes the
  // architectural fragility of tests depending on the live deployment and
  // eliminates environment-driven flakiness (e.g. Firefox NS_ERROR_ABORT).
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    headless: true,
    navigationTimeout: 60000,
    actionTimeout: 15000,
  },

  // Start a local Next.js dev server before tests run when baseURL is localhost.
  // CI (GitHub Actions) should set PLAYWRIGHT_BASE_URL=http://localhost:3000.
  webServer:
    process.env.PLAYWRIGHT_BASE_URL?.includes("localhost") || !process.env.PLAYWRIGHT_BASE_URL
      ? {
          command: "npm run dev",
          port: 3000,
          timeout: 120000,
          reuseExistingServer: !process.env.CI,
        }
      : undefined,

  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    // Note: WebKit is disabled on Windows due to known worker process crashes
    // (code=3221226505 / code=2147483651). Enable on macOS/Linux CI.
    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },
  ],
});
