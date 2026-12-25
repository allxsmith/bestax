import { useCallback, useEffect, useRef } from 'react';
import { useLatestRef } from '../../helpers/useLatestRef';

/**
 * Runs `startOver` once a press of the clear button has emptied the picker,
 * for one that would commit part of what it remembers of the old value, as
 * the time wheels do with the day the calendar is on. An owner that turns
 * the clear down keeps the picker as it was.
 *
 * @returns Call it with each press, before the clear commits.
 */
export function useAfterClear(
  isEmpty: boolean,
  startOver: () => void
): () => void {
  const pressedRef = useRef(false);
  const startOverRef = useLatestRef(startOver);
  useEffect(() => {
    if (isEmpty && pressedRef.current) startOverRef.current();
    pressedRef.current = false;
  }, [isEmpty, startOverRef]);
  return useCallback(() => {
    pressedRef.current = true;
  }, []);
}
