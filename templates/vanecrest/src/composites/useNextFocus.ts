import { useEffect, useRef } from 'react';

type Find = () => HTMLElement | null | undefined;

/**
 * Gives the focus somewhere to go when a change takes the button it was on
 * off the page. Call it as the change starts, with what finds the place: it
 * answers nothing until the page has changed. A person who has gone somewhere
 * else by then stays there.
 */
export function useNextFocus(): (find: Find | undefined) => void {
  const findRef = useRef<Find>(undefined);
  useEffect(() => {
    const next = findRef.current?.();
    if (!next) return;
    findRef.current = undefined;
    if (document.activeElement === document.body) {
      next.focus({ preventScroll: true });
    }
  });
  return find => {
    findRef.current = find;
  };
}
