import { useEffect, useId, useRef, type MouseEvent } from 'react';
import { focusIfLost } from '../blocks/lost-focus';
import type { Hours } from '../data/plan';

/**
 * Gives a pressed button the focus, which Safari doesn't. Without it, a button
 * that's still there would count as gone below.
 */
export const holdFocus = ({ currentTarget }: MouseEvent<HTMLElement>) =>
  currentTarget.focus({ preventScroll: true });

/**
 * A press that moves hours can take its own button away. This hands the
 * keyboard's focus to the heading with the id it returns, which says what
 * changed.
 */
export function useFocusKept(hours: Hours) {
  const id = useId();
  const lastRef = useRef(hours);
  useEffect(() => {
    if (lastRef.current === hours) return;
    lastRef.current = hours;
    focusIfLost(document.getElementById(id));
  }, [hours, id]);
  return id;
}
