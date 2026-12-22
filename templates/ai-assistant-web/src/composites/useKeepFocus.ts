import { useEffect, useState } from 'react';

/**
 * Keeps the keyboard's place when a press takes away the thing that had
 * focus, such as a row that was deleted. Call what it returns with places to
 * go, best first, each a CSS selector: once the page has changed, focus
 * moves to the first one still there. Nothing moves while something still
 * has focus.
 */
export function useKeepFocus() {
  const [places, setPlaces] = useState<string[]>([]);
  useEffect(() => {
    const held = document.activeElement;
    if (places.length === 0 || (held && held !== document.body)) return;
    for (const place of places) {
      const next = document.querySelector<HTMLElement>(place);
      if (next) {
        next.focus();
        return;
      }
    }
  }, [places]);
  return (...next: string[]) => setPlaces(next);
}
