import { defineConfig, devices } from '@playwright/test';
import { availableParallelism } from 'node:os';

/** Each worker gets one Redis database; index 0 stays with development (ADR-0018). */
const MAX_WORKERS = 15;

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  workers: Math.min(MAX_WORKERS, Math.max(1, Math.floor(availableParallelism() / 2))),
  // Three browsers with a server per worker can stall a busy machine for seconds; the defaults
  // (30 s per test, 5 s per assertion) then fail tests of working features.
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  use: {
    // While something unfolds, a button can move between pressing and releasing the mouse, and the
    // click is lost.
    contextOptions: { reducedMotion: 'reduce' },
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
});
