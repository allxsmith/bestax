// INTERNAL: deliberately not exported from src/index.ts.
import { useCallback } from 'react';
import type React from 'react';

/** The focus handlers `useFocusWithin` returns, for the element around a control's parts. */
export interface FocusWithinHandlers<T extends Element> {
  /** Calls the caller's `onFocus` when focus comes in from outside the element. */
  onFocus: React.FocusEventHandler<T>;
  /** Calls the caller's `onBlur` when focus leaves the element for somewhere outside it. */
  onBlur: React.FocusEventHandler<T>;
}

/**
 * Whether a focus event is focus crossing the element's edge: one end of the
 * move is inside the element and the other isn't. React hands the element
 * the events of content a part portals elsewhere too, and a move wholly in
 * there has neither end inside.
 */
const crossesEdge = (event: React.FocusEvent<Element>): boolean =>
  event.currentTarget.contains(event.target) &&
  !event.currentTarget.contains(event.relatedTarget);

/**
 * Turns the focus events of a control's parts into `onFocus` and `onBlur` for
 * the control as a whole: each is called once, as focus enters the element
 * the handlers are on and as it leaves it, and not as it moves between the
 * parts inside.
 *
 * React's `onFocus` and `onBlur` bubble, so a caller's handler put straight
 * on the element around several parts runs for every move between them: for
 * each box of a group of checkboxes, and for each arrow key in a group of
 * radios. A form library marks a field touched and validates it on `onBlur`,
 * so it would do that mid-control. Put what this returns on the element
 * instead of the caller's handlers.
 *
 * A move counts as inside when the element contains the other end of it, the
 * event's `relatedTarget`. A part the control renders somewhere else in the
 * page, through a portal, isn't contained, so focus going to it reads as
 * leaving, and moves inside it call neither handler. The event the caller gets is the part's own: its `target` is the
 * part and its `currentTarget` the element. The browser names no other end
 * when focus leaves or returns to the window, so both are called then, as
 * they are for a single input.
 *
 * It names none for a press on something that takes no focus either, and a
 * `<label>`'s text is that: the press drops focus to the page, and the click
 * then puts it on the label's input. So a click on the text of another part's
 * label reads as leaving and coming back, `onBlur` then `onFocus`, though
 * the pointer never left the element. A click on the input itself, and every
 * move by keyboard, names both ends.
 * `Checkboxes` and `Radios` cancel that press (`form/useChoiceGroupFocus.ts`).
 *
 * @function useFocusWithin
 * @param onFocus - The caller's `onFocus`, or `undefined`.
 * @param onBlur - The caller's `onBlur`, or `undefined`.
 * @returns The handlers to put on the element around the parts.
 */
export function useFocusWithin<T extends Element>(
  onFocus: React.FocusEventHandler<T> | undefined,
  onBlur: React.FocusEventHandler<T> | undefined
): FocusWithinHandlers<T> {
  const handleFocus = useCallback(
    (event: React.FocusEvent<T>) => {
      if (crossesEdge(event)) onFocus?.(event);
    },
    [onFocus]
  );
  const handleBlur = useCallback(
    (event: React.FocusEvent<T>) => {
      if (crossesEdge(event)) onBlur?.(event);
    },
    [onBlur]
  );
  return { onFocus: handleFocus, onBlur: handleBlur };
}
