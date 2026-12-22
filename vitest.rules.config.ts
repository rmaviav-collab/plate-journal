import { defineConfig } from 'vitest/config';

// Security Rules tests: run inside `firebase emulators:exec` (see the test:rules script).
export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/rules/**/*.test.ts'],
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
