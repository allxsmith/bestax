/**
 * Calls `onChange` each time `list` starts or stops matching, and returns
 * the function that stops it. INTERNAL, deliberately not exported from
 * `src/index.ts`.
 *
 * It listens through `addEventListener`, or through the older `addListener`
 * where a browser's media query list has only that. A list with neither,
 * such as a test's bare `matchMedia` mock, isn't followed: the caller keeps
 * what it read from `matches`.
 */
export function onMediaQueryChange(
  list: MediaQueryList,
  onChange: (event: MediaQueryListEvent) => void
): () => void {
  if (typeof list.addEventListener === 'function') {
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }
  if (typeof list.addListener === 'function') {
    list.addListener(onChange);
    return () => list.removeListener(onChange);
  }
  return () => {};
}
