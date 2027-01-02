import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useSearchParams } from 'react-router';

/** Whether the window is at least so wide, as it changes. */
function useIsAtLeast(width: number) {
  const query = `(min-width: ${width}px)`;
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

/** Whether tables, piles side by side and two columns fit. */
export const useIsDesktop = () => useIsAtLeast(1024);

/** Whether the whole shelf fits standing up. */
export const useIsWide = () => useIsAtLeast(1216);

/** An element's width as it changes, and a guess before it's measured. */
export function useWidth<T extends HTMLElement>(guess: number) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(guess);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const watcher = new ResizeObserver(([entry]) =>
      setWidth(entry!.contentRect.width)
    );
    watcher.observe(element);
    return () => watcher.disconnect();
  }, []);
  return [ref, width] as const;
}

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Tallshelf`;
  }, [name]);
}

/** What's picked on a page, kept in its address. A null takes a key out. */
export function usePicked() {
  const [params, setParams] = useSearchParams();
  const pick = useCallback(
    (picked: Record<string, string | null>) =>
      setParams(
        before => {
          const next = new URLSearchParams(before);
          for (const [key, value] of Object.entries(picked))
            if (value === null) next.delete(key);
            else next.set(key, value);
          return next;
        },
        { replace: true, preventScrollReset: true, flushSync: true }
      ),
    [setParams]
  );
  return [params, pick] as const;
}

/** Something kept in this browser, under a name of the template's own. */
export function useKept<T>(name: string, start: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const kept = localStorage.getItem(name);
      return kept === null ? start : (JSON.parse(kept) as T);
    } catch {
      return start;
    }
  });
  const keep = useCallback(
    (next: T) => {
      setValue(next);
      try {
        localStorage.setItem(name, JSON.stringify(next));
      } catch {
        // Storage is blocked, so it lasts until the page is loaded again.
      }
    },
    [name]
  );
  return [value, keep] as const;
}
