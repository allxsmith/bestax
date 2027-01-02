// The kit's own tests. cache/ and out/ can hold copies of the repository, whose tests are not the kit's.
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { include: ['*.test.mjs'] },
});
