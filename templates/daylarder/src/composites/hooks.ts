import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useSearchParams } from 'react-router';

const PHONE = '(max-width: 768px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Whether the window is a phone's, where a chart writes fewer names. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Daylarder`;
  }, [name]);
}

/**
 * What the visitor picked, kept in the address, so a reload or a shared link
 * opens the same figures. A null takes a key out. The page follows at once, so
 * a second press works from the first one's result.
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
 * Writes an address so it takes tonight's start of the ovens along, which the
 * visitor would otherwise lose on the way to another page.
 */
export function useKeepOvens() {
  const [params] = useSearchParams();
  const kept = params.get('ovens');
  return (address: string) =>
    kept === null
      ? address
      : `${address}${address.includes('?') ? '&' : '?'}ovens=${encodeURIComponent(kept)}`;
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
