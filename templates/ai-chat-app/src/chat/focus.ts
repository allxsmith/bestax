/**
 * Moves the focus on after a press that took its own button off the page,
 * which would leave it nowhere: to the composer, for what comes next, or on
 * a touch screen to the page's scrolling part, where it opens no keyboard.
 */
export function moveFocusOn(
  composer: HTMLElement | null,
  page: HTMLElement | null
) {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  (touch ? page : composer)?.focus({ preventScroll: true });
}

/** Router state for a visit to New chat that should move the focus there. */
export const FOCUS_ON = { focusOn: true };
