import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  timeout: 90000,
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html'], ['list']],

  // Defaults to the live production site (fast, pre-built). Opt into local
  // testing by setting PLAYWRIGHT_BASE_URL=http://localhost:3000 and running
  // a dev server (`npm run dev`) alongside Playwright.
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'https://contri-track.vercel.app',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    headless: true,
    navigationTimeout: 60000,
    actionTimeout: 15000,
  },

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
