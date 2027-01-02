import { useEffect, useRef } from 'react';

/** The browser tab takes the page's name. */
export function useTitle(name: string) {
  useEffect(() => {
    document.title = `${name} - Tollstamp`;
  }, [name]);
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
  }, [current]);
  return rowRef;
}
