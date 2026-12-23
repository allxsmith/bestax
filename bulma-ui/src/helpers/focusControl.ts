import {
  focusStopInside,
  holdsFocus,
  isTabbableKind,
  tookFocus,
} from './useFocusTrap';

/**
 * Moves focus to a form control through its ref, whatever element the ref holds, such as the first field with an error after a failed submit.
 *
 * Most controls forward their ref to the element that takes focus, and
 * `ref.current.focus()` is enough for those. A few hand the ref an element
 * around the parts that do: a `Combobox` given `data`, `Calendar` and
 * `ColorPicker`. The element around a group of choices, a `Checkboxes` or a
 * `Radios`, is the same shape. `focusControl` covers them all. It focuses
 * the element when it's one that takes focus (a form element, a link, or
 * anything with a `tabindex`), and otherwise the first tab stop inside it, which is where Tab would land coming into the control: the
 * checked radio of a group, and the first one when none is checked. A
 * disabled, hidden or inert part is passed over, as Tab passes it.
 *
 * Focus that's already on the element or inside it stays where it is, so a
 * user who submits from a part of the control isn't sent back to its start.
 *
 * It returns `false` and leaves focus alone when nothing took it: the element
 * is `null`, as an unmounted control's ref is, or the control is disabled or
 * hidden. That goes for an element marked `aria-disabled="true"` too, as a
 * disabled `Rate` is, though a script could still focus it. An `inline` date
 * or time picker hands its ref nothing, so wrap one in an element of your own
 * and pass that.
 *
 * @function
 * @param element - The element a control's ref holds, or any element around
 *   the control. `null` and `undefined` do nothing.
 * @returns Whether focus is now on the control: it took focus, or had it
 *   already.
 *
 * @example
 * const colorRef = useRef<HTMLDivElement>(null);
 * const onInvalid = () => focusControl(colorRef.current);
 * return <ColorPicker ref={colorRef} aria-label="Accent color" />;
 */
export function focusControl(element: HTMLElement | null | undefined): boolean {
  if (!element || element.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  if (holdsFocus(element)) return true;
  // An element around the parts gets its turn after them: some browsers let
  // a script focus one that scrolls, though it has no `tabindex`, and focus
  // would stop on the box instead of the control in it.
  const takesFocusItself =
    isTabbableKind(element) || element.hasAttribute('tabindex');
  return (
    (takesFocusItself && tookFocus(element)) ||
    focusStopInside(element) ||
    (!takesFocusItself && tookFocus(element))
  );
}
