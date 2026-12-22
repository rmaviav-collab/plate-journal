import { defineConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

// In the cloud dev container a Chromium is pre-installed at this path; CI installs its own.
const localChromium = '/opt/pw-browsers/chromium';
const launchOptions = existsSync(localChromium) ? { executablePath: localChromium } : {};

const BASE = 'http://localhost:4173';

/** Most tests use the device-only mode; e2e/account.spec.ts clears this to test sign-in. */
const guest = {
  cookies: [],
  origins: [{ origin: BASE, localStorage: [{ name: 'pj:mode', value: 'guest' }] }],
};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: BASE,
    locale: 'he-IL',
    trace: 'off',
    launchOptions,
    storageState: guest,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], launchOptions } },
    { name: 'mobile', use: { ...devices['Pixel 7'], launchOptions } },
  ],
  // Needs the Auth and Firestore emulators: run through `npm run test:e2e`, which starts them,
  // runs the tests and always shuts them down.
  webServer: {
    command: 'VITE_USE_EMULATORS=1 npm run build && npm run preview -- --port 4173 --strictPort',
    url: BASE,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
