import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useSearchParams } from 'react-router';

const QUERIES = {
  phone: '(max-width: 768px)',
  desktop: '(min-width: 1024px)',
} as const;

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

/** Whether the window is a phone's, where a chart writes fewer names. */
export const useIsPhone = () => useQuery(QUERIES.phone);

/** Whether the window has room for a campaign on one line. */
export const useIsDesktop = () => useQuery(QUERIES.desktop);

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Pennantry`;
  }, [name]);
}

/**
 * What the visitor picked, kept in the address, so a reload or a shared link
 * opens the same figures. A null takes a key out. The page follows at once, so
 * a sum typed quickly keeps every digit.
 */
export function usePicked() {
  const [params, setParams] = useSearchParams();
  const pick = useCallback(
    (changes: Record<string, string | null>) =>
      setParams(
        before => {
          const next = new URLSearchParams(before);
          for (const [key, value] of Object.entries(changes))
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

/**
 * Writes an address so it takes the split of what's left along, which the
 * visitor would otherwise lose on the way to another page.
 */
export function useKeepSplit() {
  const [params] = useSearchParams();
  const kept = params.get('split');
  return (address: string) =>
    kept === null
      ? address
      : `${address}${address.includes('?') ? '&' : '?'}split=${encodeURIComponent(kept)}`;
}

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
export interface Said {
  id: string;
  text: string;
}

export const sayIt = (line: Said) => line.text;

/** Hands a StatusRegion `text` each time it changes, and nothing at first. */
export function useSaid(text: string): Said[] {
  const [said, setSaid] = useState<Said[]>([]);
  const lastRef = useRef(text);
  useEffect(() => {
    if (lastRef.current === text) return;
    lastRef.current = text;
    setSaid(before => [{ id: String(Number(before[0]?.id ?? 0) + 1), text }]);
  }, [text]);
  return said;
}
