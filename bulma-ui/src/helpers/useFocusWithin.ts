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
  /** The control's field. The caller's event names it as its `target`, whichever part focus crossed the edge at. */
  target?: React.RefObject<Element | null>;
  /** The element the caller's handlers were on before, when that isn't the one these are on. Their event names it as its `currentTarget`. */
  currentTarget?: React.RefObject<Element | null>;
}

/**
 * The event for the caller: the same event, naming the control's field as its
 * `target` and the element the handlers used to be on as its `currentTarget`,
 * where the control gave them. Stopping or cancelling it reaches the event
 * React dispatched.
 */
const forCaller = <T extends Element>(
  event: React.FocusEvent<T>,
  { target, currentTarget }: FocusWithinOptions
): React.FocusEvent<T> => {
  const names: { target?: Element; currentTarget?: Element } = {};
  if (target?.current) names.target = target.current;
  if (currentTarget?.current) names.currentTarget = currentTarget.current;
  if (Object.keys(names).length === 0) return event;
  // A copy with the event's own properties, so it spreads as the event does.
  const copy = Object.assign(
    Object.create(Object.getPrototypeOf(event) as object) as object,
    event,
    names
  ) as React.FocusEvent<T>;
  // Read from the event React dispatched, so it's true once either is cancelled.
  Object.defineProperty(copy, 'defaultPrevented', {
    get: () => event.defaultPrevented,
    enumerable: true,
  });
  copy.preventDefault = () => event.preventDefault();
  copy.isDefaultPrevented = () => event.isDefaultPrevented();
  copy.stopPropagation = () => event.stopPropagation();
  copy.isPropagationStopped = () => event.isPropagationStopped();
  return copy;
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
): boolean =>
  isInside(event, event.target, portaledId) &&
  !isInside(event, event.relatedTarget, portaledId);

/** Whether a node is in the element the handlers are on, or in its portaled part. */
const isInside = (
  event: React.FocusEvent<Element>,
  node: Node | null,
  portaledId: string | undefined
): boolean =>
  event.currentTarget.contains(node) || isWithinId(node, portaledId);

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
 * A part that's still in the page, such as one that was disabled under
 * focus, isn't read that way.
 *
 * A control with a field passes it as `target`, and the caller's event names
 * the field as its `target` whichever part focus crossed the edge at, so a
 * handler that reads `event.target.value` or `event.target.name` gets the
 * field's when focus leaves by a button. One whose handlers were on another
 * element before, its field or its root, passes that as `currentTarget`. The browser names no other end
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
 * @param options - `portaledId`, `target` and `currentTarget`, all optional.
 * @returns The handlers to put on the element around the parts.
 */
export function useFocusWithin<T extends Element>(
  onFocus: React.FocusEventHandler<T> | undefined,
  onBlur: React.FocusEventHandler<T> | undefined,
  { portaledId, target, currentTarget }: FocusWithinOptions = {}
): FocusWithinHandlers<T> {
  // The part that last took focus, until focus is seen leaving. One that's
  // removed while it has focus, as a popover's content is when it closes,
  // sends no blur, and the focus the control then takes back names no other
  // end. That one isn't focus arriving.
  const lastRef = useRef<Element | null>(null);
  const handleFocus = useCallback(
    (event: React.FocusEvent<T>) => {
      // Content of a part that's portaled elsewhere and isn't `portaledId`
      // sends its events here too, and none of it is a part that had focus.
      if (!isInside(event, event.target, portaledId)) return;
      const last = lastRef.current;
      lastRef.current = event.target;
      if (!crossesEdge(event, portaledId)) return;
      const returning =
        event.relatedTarget === null && last !== null && !last.isConnected;
      if (!returning) onFocus?.(forCaller(event, { target, currentTarget }));
    },
    [onFocus, portaledId, target, currentTarget]
  );
  const handleBlur = useCallback(
    (event: React.FocusEvent<T>) => {
      if (!crossesEdge(event, portaledId)) return;
      lastRef.current = null;
      onBlur?.(forCaller(event, { target, currentTarget }));
    },
    [onBlur, portaledId, target, currentTarget]
  );
  return { onFocus: handleFocus, onBlur: handleBlur };
}
