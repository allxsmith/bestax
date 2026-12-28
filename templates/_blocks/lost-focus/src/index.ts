/**
 * Moves the focus to `place` when a change has left nothing useful with it,
 * such as the button of a row that was removed. Call it once the page has
 * changed. A field, a button or a dialog the visitor has gone to since keeps
 * the focus.
 *
 * The focus is lost when the page's body has it, or when an element around
 * `place` that only code can focus does. Safari gives a button no focus when
 * it's clicked: the nearest such element around the button takes it, which
 * is often the page's `main` or a drawer, so looking for the body alone
 * misses every click made there.
 */
export function focusIfLost(place: HTMLElement | null | undefined) {
  if (!place) return;
  const held = document.activeElement;
  const isLost =
    !held ||
    held === document.body ||
    (held instanceof HTMLElement &&
      held !== place &&
      held.tabIndex < 0 &&
      held.contains(place));
  if (isLost) place.focus();
}
