import { useEffect, useId, useRef } from 'react';
import { focusIfLost } from '../blocks/lost-focus';
import type { Hours } from '../data/plan';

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
