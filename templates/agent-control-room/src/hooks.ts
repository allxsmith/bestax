import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router';

const subscribeTo = (query: string) => (onChange: () => void) => {
  const list = window.matchMedia(query);
  list.addEventListener('change', onChange);
  return () => list.removeEventListener('change', onChange);
};

const wide = '(min-width: 1216px)';
const desktop = '(min-width: 1024px)';
const onWide = subscribeTo(wide);
const onDesktop = subscribeTo(desktop);

/** Whether the line fits lying down. */
export const useIsWide = () =>
  useSyncExternalStore(onWide, () => window.matchMedia(wide).matches);

/** Whether tables and two columns fit. */
export const useIsDesktop = () =>
  useSyncExternalStore(onDesktop, () => window.matchMedia(desktop).matches);

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Clackbox`;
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
