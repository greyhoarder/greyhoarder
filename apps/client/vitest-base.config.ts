import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // More workers run out of memory while the dev servers build the same change: every test then
    // stalls for seconds, and the whole run takes twice as long.
    maxWorkers: '25%',
    // A busy machine must not fail tests of working features; the defaults are 5 s and 10 s.
    testTimeout: 20_000,
    hookTimeout: 30_000,
  },
});
