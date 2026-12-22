import { useCallback, useRef } from 'react';

/**
 * The end a range keeps as its start changes, for a picker whose start is
 * turned or typed a step at a time.
 *
 * A new start keeps the end only while the two still make a range, so a
 * start moved past the end clears it. A wheel or a typed value passes through
 * values on its way to where it stops, so the end it cleared is held, with
 * the start that passed it, and comes back if that start returns to before
 * it. The picker forgets it once the edit settles: its popover closes, focus
 * leaves the start, or the end is set. A start that changes from outside
 * forgets it too, since the held end belonged to another range. And it comes
 * back only while `isStillAllowed` takes it: the picker's bounds or blocked
 * times may have changed while it was held.
 */
export function useHeldEnd(
  start: Date | null,
  end: Date | null,
  closesRange: (from: Date, to: Date) => boolean,
  isStillAllowed: (end: Date) => boolean
): {
  /** The end the range has once its start is `next`. */
  endFor: (next: Date | null) => Date | null;
  /** Drops the held end. */
  forgetHeldEnd: () => void;
} {
  const heldRef = useRef<{ end: Date; start: Date } | null>(null);
  const forgetHeldEnd = useCallback(() => {
    heldRef.current = null;
  }, []);
  const endFor = useCallback(
    (next: Date | null): Date | null => {
      if (!next) {
        heldRef.current = null;
        return end;
      }
      const held = heldRef.current;
      const candidate =
        end ??
        (held &&
        held.start.getTime() === start?.getTime() &&
        isStillAllowed(held.end)
          ? held.end
          : null);
      const keepsEnd = !candidate || closesRange(next, candidate);
      heldRef.current = keepsEnd ? null : { end: candidate, start: next };
      return keepsEnd ? candidate : null;
    },
    [start, end, closesRange, isStillAllowed]
  );
  return { endFor, forgetHeldEnd };
}
