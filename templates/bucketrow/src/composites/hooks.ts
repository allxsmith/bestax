import { useEffect, useRef, useState } from 'react';

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Bucketrow`;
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
