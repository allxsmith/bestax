/**
 * The test suite's globals: Vitest's own (`vi`, `describe`, `expect` and the
 * rest, which `vitest.config.ts` installs with `globals: true`) and the
 * jest-dom matchers its setup file adds to `expect`.
 *
 * Outside `src/` so the build's program, which emits the published
 * declarations, never reads it.
 */
/// <reference types="vitest/globals" />
/// <reference types="@testing-library/jest-dom/vitest" />
