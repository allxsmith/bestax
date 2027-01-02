import { useEffect, useRef } from 'react';
import { focusIfLost } from '../blocks/lost-focus';

/**
 * Hands the focus on when a change took away what had it. `find` gives the
 * place for it. Nothing happens as a page opens, where the first Tab belongs to
 * the link that skips to it.
 */
export function useKeptFocus(
  change: string,
  find: () => HTMLElement | null | undefined
) {
  const seenRef = useRef(change);
  const findRef = useRef(find);
  useEffect(() => {
    findRef.current = find;
  });
  useEffect(() => {
    if (seenRef.current === change) return;
    seenRef.current = change;
    // A dialog that has just closed has the focus until the browser next draws,
    // and nothing has it after that.
    const held = document.activeElement;
    if (held instanceof HTMLElement && held.getClientRects().length === 0)
      held.blur();
    focusIfLost(findRef.current());
  }, [change]);
}
