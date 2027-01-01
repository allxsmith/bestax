import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A box of its own for the column beside a conversation, which moves between
 * the places the widths have for it. What is being written in the column goes
 * with it, and so does the focus.
 */
export function useColumnBox() {
  const [box] = useState(() => {
    const made = document.createElement('div');
    made.style.display = 'contents';
    return made;
  });
  // What has the focus in the box, which it loses as it leaves the page.
  const focusedRef = useRef<HTMLElement | null>(null);
  // Another each time the box is moved, with what to give the focus back to.
  const [move, setMove] = useState<{ held: HTMLElement | null }>();
  useEffect(() => {
    const onFocus = ({ target }: FocusEvent) => {
      focusedRef.current = target as HTMLElement;
    };
    const onBlur = ({ target }: FocusEvent) =>
      // By then a box on the move is in its next place, and has said so.
      queueMicrotask(() => {
        if (focusedRef.current === target && document.activeElement !== target)
          focusedRef.current = null;
      });
    box.addEventListener('focusin', onFocus);
    box.addEventListener('focusout', onBlur);
    return () => {
      box.removeEventListener('focusin', onFocus);
      box.removeEventListener('focusout', onBlur);
    };
  }, [box]);
  const hold = useCallback(
    (place: HTMLElement | null) => {
      if (!place) return;
      setMove({ held: focusedRef.current });
      place.append(box);
    },
    [box]
  );
  // After the drawer a tablet has, which takes the focus as it opens.
  useEffect(() => {
    if (move?.held && box.contains(move.held))
      move.held.focus({ preventScroll: true });
  }, [move, box]);
  return { box, hold };
}
