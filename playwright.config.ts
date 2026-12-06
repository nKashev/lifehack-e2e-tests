import { defineConfig, devices } from '@playwright/test';
import { BASE_URL, TARGET } from './utils/env';

// Tests that check the whole site (HTTP requests, SEO, links).
// They run once, in desktop Chrome only.
const siteChecks = /(smoke|seo|links|ssl|accessibility|blog|services)\.spec\.ts/;
// Tests that click through the UI. They run on desktop and on phones.
const uiChecks = /(navigation|language-switch|cookie-banner|chat|contact-form)\.spec\.ts/;

export default defineConfig({
  testDir: './tests',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : undefined,
  reporter: process.env.CI
    ? [['list'], ['github'], ['html', { open: 'never' }], ['json', { outputFile: 'playwright-report/results.json' }]]
    : [['list'], ['html', { open: 'on-failure' }]],
  metadata: { target: TARGET, baseURL: BASE_URL },
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    locale: 'bg-BG',
    timezoneId: 'Europe/Sofia',
    // Optional: use a browser that is already installed on the machine
    launchOptions: process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
  },
  projects: [
    { name: 'site-checks', testMatch: siteChecks, use: { ...devices['Desktop Chrome'] } },
    // Tests tagged @mobile only make sense on phones
    { name: 'desktop-chrome', testMatch: uiChecks, grepInvert: /@mobile/, use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chrome', testMatch: uiChecks, use: { ...devices['Pixel 7'] } },
    { name: 'mobile-safari', testMatch: uiChecks, use: { ...devices['iPhone 14'] } },
  ],
});
