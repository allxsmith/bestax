import { useEffect, useRef } from 'react';

/** Hands the keyboard to an element of the page, for a button that goes once it's pressed. */
export const focusOn = (id: string) => document.getElementById(id)?.focus();

/**
 * Hands the keyboard to an element when a list gets shorter and the button
 * pressed went with its row, which leaves the page's body with the focus.
 */
export function useFocusAfterRemoval(count: number, id: string) {
  const beforeRef = useRef(count);
  useEffect(() => {
    const shorter = count < beforeRef.current;
    beforeRef.current = count;
    if (shorter && document.activeElement === document.body) focusOn(id);
  }, [count, id]);
}

/** Hands the keyboard to an element when one view takes another's place, with the button that asked for it. */
export function useFocusAfterSwap(view: string, id: string) {
  const beforeRef = useRef(view);
  useEffect(() => {
    const swapped = view !== beforeRef.current;
    beforeRef.current = view;
    if (swapped && document.activeElement === document.body) focusOn(id);
  }, [view, id]);
}
