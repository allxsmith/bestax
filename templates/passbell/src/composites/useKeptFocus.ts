import { useEffect, useRef } from 'react';
import { focusIfLost } from '../blocks/lost-focus';

/**
 * Hands the focus on when one of `keys` goes, and what had it may have gone
 * too. `find` gives the place for it. A key that's new moves nothing, and nor
 * does a page that's opening, where the first Tab belongs to the link that
 * skips to it.
 */
export function useKeptFocus(
  keys: readonly string[],
  find: () => HTMLElement | null | undefined
) {
  const change = JSON.stringify(keys);
  const seenRef = useRef(keys);
  const nowRef = useRef({ keys, find });
  useEffect(() => {
    nowRef.current = { keys, find };
  });
  useEffect(() => {
    const { keys: here, find: place } = nowRef.current;
    const hasGone = seenRef.current.some(key => !here.includes(key));
    seenRef.current = here;
    if (!hasGone) return;
    // A dialog that has just closed has the focus until the browser next draws,
    // and nothing has it after that.
    const held = document.activeElement;
    if (held instanceof HTMLElement && held.getClientRects().length === 0)
      held.blur();
    focusIfLost(place());
  }, [change]);
}
