import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'jsdom',
    // A fresh jsdom per file inside a long-lived worker, as bulma-ui runs.
    pool: 'vmForks',
    testTimeout: 30_000,
    // A hook's limit is its own, 10 seconds unless set, and the stylesheet
    // suites compile Sass in theirs.
    hookTimeout: 30_000,
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.{ts,tsx}',
        'src/**/__tests__/**',
        'src/**/*.stories.{ts,tsx}',
        'src/index.ts',
      ],
      reporter: ['text', 'lcov'],
      thresholds: {
        branches: 95,
        functions: 95,
        lines: 95,
        statements: 95,
      },
    },
  },
});
