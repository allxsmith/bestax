import { defineConfig } from 'vitest/config';

// The CommonMark conformance check (`test:conformance`), apart from the test
// suite because it downloads the spec's examples. conformance/commonmark.test.ts
// says why they're downloaded rather than committed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['conformance/**/*.test.ts'],
    testTimeout: 60_000,
    // Prints the pass count on a green run too.
    silent: false,
  },
});
