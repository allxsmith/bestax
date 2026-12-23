import { useCallback } from 'react';
import type React from 'react';
import { getActiveElementInTree } from '../helpers/shadowDom';
import { useFocusWithin } from '../helpers/useFocusWithin';
import type { FocusWithinHandlers } from '../helpers/useFocusWithin';

// What a press inside a label can land on that takes focus itself.
const TAKES_FOCUS = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * Keeps focus where it is through a press on the text or the drawn box of a
 * choice's `<label>` inside the group the handler is on. Internal.
 *
 * A label takes no focus, so the browser drops focus to the page at the
 * press, and the click then puts it on the label's input. To the group that
 * reads as focus leaving and coming back, on every click from one choice to
 * the next, since a choice's input has no size and the pointer always lands
 * on its label. Cancelling the press keeps focus on the choice that has it
 * until the click moves it, so the move names both ends. The click still
 * checks the choice. What it costs is starting a text selection on the label.
 *
 * A press on something in the label that takes focus itself, such as a link
 * in a card's content, is left alone. So is every press while focus is
 * outside the group: that press has to take focus from wherever it is, and a
 * browser that doesn't focus a checkbox or a radio on a click would
 * otherwise leave it there.
 */
export function keepFocusOnLabelPress(
  event: React.MouseEvent<HTMLElement>
): void {
  const group = event.currentTarget;
  if (!group.contains(getActiveElementInTree(group))) return;
  const target = event.target as Element;
  const label = target.closest('label');
  if (!label || !group.contains(label)) return;
  const focusable = target.closest(TAKES_FOCUS);
  if (focusable && label.contains(focusable)) return;
  event.preventDefault();
}

/** The handlers `useChoiceGroupFocus` returns, for the group element. */
export interface ChoiceGroupFocusHandlers<
  T extends HTMLElement,
> extends FocusWithinHandlers<T> {
  /** Calls the caller's `onMouseDown`, then keeps focus through a press on a label while the group reports focus. */
  onMouseDown: React.MouseEventHandler<T>;
}

/**
 * The focus wiring `Checkboxes` and `Radios` share: `onFocus` and `onBlur`
 * for the group as a whole, through `useFocusWithin`, and, while the caller
 * set either, `keepFocusOnLabelPress`, so a click from one choice to the next
 * fires neither. A group given neither handler keeps every press as the
 * browser has it. Internal.
 *
 * @function useChoiceGroupFocus
 * @param onFocus - The caller's `onFocus`, or `undefined`.
 * @param onBlur - The caller's `onBlur`, or `undefined`.
 * @param onMouseDown - The caller's `onMouseDown`, which runs first and can
 *   cancel the press itself.
 * @returns The handlers to put on the group element.
 */
export function useChoiceGroupFocus<T extends HTMLElement>(
  onFocus: React.FocusEventHandler<T> | undefined,
  onBlur: React.FocusEventHandler<T> | undefined,
  onMouseDown: React.MouseEventHandler<T> | undefined
): ChoiceGroupFocusHandlers<T> {
  const focusHandlers = useFocusWithin(onFocus, onBlur);
  const reportsFocus = Boolean(onFocus || onBlur);
  const handleMouseDown = useCallback(
    (event: React.MouseEvent<T>) => {
      onMouseDown?.(event);
      if (reportsFocus) keepFocusOnLabelPress(event);
    },
    [onMouseDown, reportsFocus]
  );
  return { ...focusHandlers, onMouseDown: handleMouseDown };
}
