import { defineConfig } from 'vitest/config';

// The CommonMark conformance check (`test:conformance`), apart from the test
// suite because it downloads the spec's examples. conformance/commonmark.test.ts
// says why they're downloaded rather than committed.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['conformance/**/*.test.ts'],
    // Room for every try of the download, with the waits between them.
    testTimeout: 90_000,
    // Prints the pass count on a green run too.
    silent: false,
  },
});
