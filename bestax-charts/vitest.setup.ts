import '@testing-library/jest-dom/vitest';

// Recharts animates its marks unless the reader prefers reduced motion, and
// in jsdom an animation never finishes, so the suites ask for reduced motion
// and see every mark at its final size. A test that needs another answer
// replaces `window.matchMedia` itself.
window.matchMedia = (query: string) =>
  ({
    matches: query.includes('prefers-reduced-motion'),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }) as MediaQueryList;
