import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import { focusIfLost } from '../blocks/lost-focus';

const PHONE = '(max-width: 768px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/** Whether the window is a phone's, where a table has room for two columns. */
export const useIsPhone = () =>
  useSyncExternalStore(subscribe, () => window.matchMedia(PHONE).matches);

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Siftmere`;
  }, [name]);
}

/** A line for a StatusRegion. Its id is new each time, so it's read again. */
interface Line {
  id: string;
  text: string;
}

export const sayIt = (line: Line) => line.text;

/** Hands a StatusRegion `text` each time it changes, and nothing at first. */
export function useSaid(text: string): Line[] {
  const [said, setSaid] = useState<Line[]>([]);
  const lastRef = useRef(text);
  useEffect(() => {
    if (lastRef.current === text) return;
    lastRef.current = text;
    setSaid(before => [{ id: String(Number(before[0]?.id ?? 0) + 1), text }]);
  }, [text]);
  return said;
}

/**
 * For a row of links that may be wider than the window, as on a phone: it
 * moves to show the current one, each time `current` changes.
 */
export function useCurrentInView(current: string) {
  const rowRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const row = rowRef.current;
    const on = row?.querySelector<HTMLElement>('[aria-current]');
    if (row && on)
      row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
  }, [current]);
  return rowRef;
}

/**
 * For a button that goes away with what it changes: call what this returns as
 * it's pressed, and once `value` has changed on the page the focus moves to
 * `place`, if it was lost.
 */
export function useFocusAfter(
  place: RefObject<HTMLElement | null>,
  value: unknown
) {
  const pressedRef = useRef(false);
  useEffect(() => {
    if (!pressedRef.current) return;
    pressedRef.current = false;
    focusIfLost(place.current);
  }, [place, value]);
  return () => {
    pressedRef.current = true;
  };
}

/**
 * For a notice that stays in view at the top: what gets the focus scrolls to
 * below it, never under it.
 */
export function keepClearOf(notice: HTMLElement | null) {
  if (!notice) return;
  const { style } = document.documentElement;
  const watch = new ResizeObserver(() => {
    style.scrollPaddingBlockStart = `${notice.offsetHeight + 16}px`;
  });
  watch.observe(notice);
  return () => {
    watch.disconnect();
    style.scrollPaddingBlockStart = '';
  };
}
