import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

function useQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => list.removeEventListener('change', onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches
  );
}

/** Whether the window is a phone's. */
export const useIsPhone = () => useQuery('(max-width: 768px)');

/** Whether it's one of the smallest phones. */
export const useIsSmall = () => useQuery('(max-width: 359px)');

/** Whether the window has room for a table of five columns. */
export const useIsDesktop = () => useQuery('(min-width: 1024px)');

/** Whether it has room for a column for each source. */
export const useIsWide = () => useQuery('(min-width: 1216px)');

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Owlbarrow`;
  }, [name]);
}

/** How wide an element is, for a drawing that fills it. */
export function useWidth<E extends HTMLElement>() {
  const ref = useRef<E>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new ResizeObserver(() => setWidth(node.clientWidth));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
export interface Said {
  id: string;
  text: string;
}

export const sayIt = (line: Said) => line.text;

/**
 * For a row of links that scrolls sideways where it doesn't fit: brings the
 * one for `current` into it, without moving the page.
 */
export function useInView(current: string) {
  const rowRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const show = () => {
      const row = rowRef.current;
      const link = row?.querySelector<HTMLElement>('[aria-current]');
      if (!row || !link) return;
      row.scrollLeft =
        link.offsetLeft - (row.clientWidth - link.offsetWidth) / 2;
    };
    show();
    // The fonts change how long the row is when they arrive.
    void document.fonts.ready.then(show);
    // And a window that narrows can make it scroll.
    const observer = new ResizeObserver(show);
    if (rowRef.current) observer.observe(rowRef.current);
    return () => observer.disconnect();
  }, [current]);
  return rowRef;
}

/**
 * For a notice that stays in view at the top: what has the focus when it
 * comes, and what gets it after, scrolls to below it, never under it.
 */
export function keepClearOf(notice: HTMLElement | null) {
  if (!notice) return;
  const { style } = document.documentElement;
  const watch = new ResizeObserver(() => {
    style.scrollPaddingBlockStart = `${notice.offsetHeight + 16}px`;
    const held = document.activeElement;
    if (!held?.closest('main') || held.matches('main')) return;
    const { top, bottom } = held.getBoundingClientRect();
    const clear = notice.getBoundingClientRect().bottom;
    if (top < clear && bottom > 0) held.scrollIntoView({ block: 'nearest' });
  });
  watch.observe(notice);
  return () => {
    watch.disconnect();
    style.scrollPaddingBlockStart = '';
  };
}
