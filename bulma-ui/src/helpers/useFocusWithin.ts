// INTERNAL: deliberately not exported from src/index.ts.
import { useCallback, useRef } from 'react';
import type React from 'react';

/** The focus handlers `useFocusWithin` returns, for the element around a control's parts. */
export interface FocusWithinHandlers<T extends Element> {
  /** Calls the caller's `onFocus` when focus comes in from outside the element. */
  onFocus: React.FocusEventHandler<T>;
  /** Calls the caller's `onBlur` when focus leaves the element for somewhere outside it. */
  onBlur: React.FocusEventHandler<T>;
}

/** What `useFocusWithin` takes besides the caller's two handlers. */
export interface FocusWithinOptions {
  /** The id of a part of the control that may render outside the element, such as a portaled popover. It counts as inside. */
  portaledId?: string;
  /** The control's field, when the caller's handlers were on it before. Their event reads as the field's own. */
  field?: React.RefObject<Element | null>;
}

/**
 * The event as the control's field would have sent it: the same event, with
 * the field as its `target` and `currentTarget`.
 */
const asField = <T extends Element>(
  event: React.FocusEvent<T>,
  field: React.RefObject<Element | null> | undefined
): React.FocusEvent<T> => {
  const element = field?.current;
  if (!element) return event;
  return Object.create(event, {
    target: { value: element },
    currentTarget: { value: element },
  }) as React.FocusEvent<T>;
};

/**
 * Whether a focus event is focus crossing the element's edge: one end of the
 * move is inside the element and the other isn't. React hands the element
 * the events of content a part portals elsewhere too, and a move wholly in
 * there has neither end inside.
 */
const crossesEdge = (
  event: React.FocusEvent<Element>,
  portaledId: string | undefined
): boolean => {
  const inside = (node: Node | null): boolean =>
    event.currentTarget.contains(node) || isWithinId(node, portaledId);
  return inside(event.target) && !inside(event.relatedTarget);
};

/** Whether a node is the element with this id, or inside it. */
const isWithinId = (node: Node | null, id: string | undefined): boolean => {
  if (!id) return false;
  for (let at = node; at; at = at.parentNode) {
    if ((at as Element).id === id) return true;
  }
  return false;
};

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
 * leaving, and moves inside it call neither handler. A control whose popover
 * may be portaled passes the popover's id as `portaledId`, and the popover
 * then counts as inside wherever it's rendered. The event the caller gets is
 * the part's own: its `target` is the part and its `currentTarget` the element.
 *
 * A part removed while it has focus sends no blur, so when a popover closes
 * under focus and the control takes focus back, that focus names no other
 * end. It's read as focus that never left, and `onFocus` isn't called again.
 *
 * A control whose handlers were its field's before, such as an input with a
 * button beside it, passes that field as `field`. The caller's event then
 * reads as the field's, with the field as its `target` and `currentTarget`
 * whichever part focus crossed the edge at, so a handler that reads
 * `event.target.value` gets the field's value when focus leaves by the button. The browser names no other end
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
 * @param options - `portaledId` and `field`, both optional.
 * @returns The handlers to put on the element around the parts.
 */
export function useFocusWithin<T extends Element>(
  onFocus: React.FocusEventHandler<T> | undefined,
  onBlur: React.FocusEventHandler<T> | undefined,
  { portaledId, field }: FocusWithinOptions = {}
): FocusWithinHandlers<T> {
  // Whether focus came in and hasn't been seen leaving. A part that's removed
  // while it has focus, as a popover's content is when it closes, sends no
  // blur, and the focus the control then takes back names no other end. That
  // one isn't focus arriving.
  const withinRef = useRef(false);
  const handleFocus = useCallback(
    (event: React.FocusEvent<T>) => {
      if (!crossesEdge(event, portaledId)) return;
      const returning = withinRef.current && event.relatedTarget === null;
      withinRef.current = true;
      if (!returning) onFocus?.(asField(event, field));
    },
    [onFocus, portaledId, field]
  );
  const handleBlur = useCallback(
    (event: React.FocusEvent<T>) => {
      if (!crossesEdge(event, portaledId)) return;
      withinRef.current = false;
      onBlur?.(asField(event, field));
    },
    [onBlur, portaledId, field]
  );
  return { onFocus: handleFocus, onBlur: handleBlur };
}
