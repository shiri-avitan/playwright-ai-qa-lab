import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.PORT) || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
export const AUTH_FILE = 'playwright/.auth/user.json';

/** Browser tests: everything except API-only specs and the auth setup. */
const browserProject = (name: string, device: (typeof devices)[string]) => ({
  name,
  testIgnore: [/.*\.api\.spec\.ts/, /.*\.setup\.ts/],
  dependencies: ['setup'],
  use: { ...device, storageState: AUTH_FILE },
});

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Retries surface intermittent failures as "flaky" in the report instead of hiding them.
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }], ['junit', { outputFile: 'test-results/junit.xml' }]]
    : [['list'], ['html', { open: 'on-failure' }]],

  use: {
    baseURL: BASE_URL,
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Logs in once through the UI and saves the session for all browser tests.
    { name: 'setup', testMatch: /.*\.setup\.ts/ },

    // API tests need no browser, so they run once instead of per browser.
    { name: 'api', testMatch: /.*\.api\.spec\.ts/ },

    browserProject('chromium', devices['Desktop Chrome']),
    browserProject('firefox', devices['Desktop Firefox']),
    browserProject('webkit', devices['Desktop Safari']),
    browserProject('mobile-chrome', devices['Pixel 7']),
  ],

  // Start the demo app automatically (skipped when BASE_URL points elsewhere).
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node app/server.js',
        url: `${BASE_URL}/api/health`,
        reuseExistingServer: !process.env.CI,
        env: { PORT: String(PORT) },
      },
});
