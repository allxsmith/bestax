import { useEffect, useRef } from 'react';
import { useLatestRef } from '../../helpers/useLatestRef';

/**
 * Runs `startOver` each time a `clearable` picker is emptied, for one that
 * would commit part of what it remembers of the old value, as the time
 * wheels do with the day the calendar is on. It goes by the value rather
 * than the press, so an owner can turn the clear down or answer it late. An
 * open popover keeps its place until it closes.
 */
export function useStartOver(params: {
  clearable: boolean;
  isEmpty: boolean;
  /** Whether the popover is open. */
  open: boolean;
  startOver: () => void;
}): void {
  const { clearable, isEmpty, open, startOver } = params;
  const startOverRef = useLatestRef(startOver);
  // Whether the picker has held a value since it last started over.
  const heldRef = useRef(false);
  useEffect(() => {
    if (!isEmpty) heldRef.current = true;
    else if (clearable && !open && heldRef.current) {
      heldRef.current = false;
      startOverRef.current();
    }
  }, [clearable, isEmpty, open, startOverRef]);
}
