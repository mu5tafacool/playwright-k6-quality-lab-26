import { defineConfig, devices } from '@playwright/test';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  expect: { timeout: env.timeouts.expect },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: 'test-results/results.json' }],
    ['./src/reporters/step-timeline-reporter.ts', { top: 5 }],
  ],
  use: {
    baseURL: env.baseUrl,
    actionTimeout: env.timeouts.action,
    navigationTimeout: env.timeouts.navigation,
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'setup', testDir: './tests/setup', testMatch: /.*\.setup\.ts/ },
    {
      // Guests and per-test API sign-in: no dependency on the setup project.
      name: 'ui',
      testDir: './tests/ui',
      testIgnore: '**/signed-in/**',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'ui-signed-in',
      testDir: './tests/ui/signed-in',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    {
      // Same guest journeys on a phone-sized touch device.
      name: 'mobile-web',
      testDir: './tests/ui/guest',
      use: { ...devices['Pixel 7'] },
    },
    // Nightly only (ALL_BROWSERS=true): the guest journeys in the other two browser engines.
    ...(process.env.ALL_BROWSERS === 'true'
      ? [
          { name: 'firefox', testDir: './tests/ui/guest', use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', testDir: './tests/ui/guest', use: { ...devices['Desktop Safari'] } },
        ]
      : []),
    { name: 'api', testDir: './tests/api' },
    // Unit tests for the scripts in tools/ (failure triage). No app or browser.
    { name: 'tools', testDir: './tests/tools' },
  ],
});
