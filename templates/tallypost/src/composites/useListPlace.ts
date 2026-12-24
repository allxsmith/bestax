import { useLayoutEffect, useState, type RefCallback } from 'react';

const STORE = 'tallypost-lists';

let places: Record<string, number> | undefined;
function read() {
  if (!places) {
    try {
      places = JSON.parse(sessionStorage.getItem(STORE) ?? '{}');
    } catch {
      // No storage, so the places last until the page is loaded again.
    }
  }
  return (places ??= {});
}

function write() {
  try {
    sessionStorage.setItem(STORE, JSON.stringify(read()));
  } catch {
    // As above.
  }
}

/**
 * Keeps a message list's place under a name of its own, such as "inbox, open".
 * The scroll-memory block keeps a page's one place, which here is the open
 * conversation's. The list sits beside it, stays as conversations come and go,
 * and on a phone leaves the page while one is read, so its place belongs to
 * the list and not to a page: whichever way someone comes back to it, it's
 * where they left it.
 */
export function useListPlace(name: string): RefCallback<HTMLDivElement> {
  // State, since a window made narrower or wider draws another list.
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!element) return;
    element.scrollTo({ top: read()[name] ?? 0, behavior: 'instant' });
    const keep = () => {
      read()[name] = element.scrollTop;
    };
    element.addEventListener('scroll', keep, { passive: true });
    window.addEventListener('pagehide', write);
    return () => {
      element.removeEventListener('scroll', keep);
      window.removeEventListener('pagehide', write);
      write();
    };
  }, [element, name]);
  return setElement;
}
