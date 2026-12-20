// INTERNAL: deliberately not exported from src/index.ts.
import { getActiveElementInTree } from './shadowDom';

/** Focuses `el`, and says whether it took focus. */
const takesFocus = (el: HTMLElement, options?: FocusOptions) => {
  el.focus(options);
  return getActiveElementInTree(el) === el;
};

/**
 * Moves focus out of parts that are about to hide, when one of them holds
 * it. Without this, the browser drops focus to the page once they hide, and
 * the next Tab starts from the top.
 *
 * Focus goes to `target`, the control that stays, even one that Tab passes
 * over, since it can still take focus. When it can't take any, as a link
 * with no `href` can't, focus goes to `fallback`, given `tabindex="-1"` for
 * as long as it keeps focus, unless it has a `tabindex` of its own. When
 * neither can take focus, it drops as it would have.
 *
 * Call it in a layout effect, in the commit that hides the parts, while
 * focus is still in them.
 *
 * @param hiding - The parts about to hide.
 * @param target - Where focus goes.
 * @param fallback - Where focus goes when `target` can't take it.
 */
export function moveFocusOut(
  hiding: readonly Element[],
  target: HTMLElement | null,
  fallback: HTMLElement | null
): void {
  if (!hiding.some(part => part.contains(getActiveElementInTree(part)))) {
    return;
  }
  if (target && takesFocus(target)) return;
  if (fallback) focusWithoutTabStop(fallback);
}

/** How `focusWithoutTabStop` moves focus. */
export interface FocusWithoutTabStopOptions {
  /** Focuses without scrolling to the element. */
  preventScroll?: boolean;
  /**
   * Draws no focus ring on an element given `tabindex="-1"` here, for as
   * long as it keeps focus, as skip-link scripts do, and puts its own
   * `outline` back after. One with a tabindex of its own keeps its ring.
   */
  noRing?: boolean;
}

/**
 * Focuses `el`, which need not take focus on its own, by giving it
 * `tabindex="-1"` for as long as it keeps focus, unless it has a `tabindex`
 * of its own.
 *
 * @param el - The element to focus.
 * @param options - Whether to scroll to it, and whether it draws a ring.
 * @returns Whether it took focus.
 */
export function focusWithoutTabStop(
  el: HTMLElement,
  { preventScroll, noRing }: FocusWithoutTabStopOptions = {}
): boolean {
  const focusOptions = preventScroll ? { preventScroll } : undefined;
  if (el.hasAttribute('tabindex')) return takesFocus(el, focusOptions);
  el.setAttribute('tabindex', '-1');
  const showRing = noRing ? hideRing(el) : undefined;
  const restore = () => {
    el.removeAttribute('tabindex');
    showRing?.();
  };
  // One that can't take focus either, such as a hidden one, gets no blur to
  // take the tabindex off again, so it goes now.
  if (!takesFocus(el, focusOptions)) {
    restore();
    return false;
  }
  el.addEventListener('blur', restore, { once: true });
  return true;
}

/**
 * Takes `el`'s focus ring away with an inline `outline: none`, and returns
 * what puts its own `outline` back, and takes off a `style` attribute it
 * didn't have.
 */
function hideRing(el: HTMLElement): () => void {
  const { outline } = el.style;
  const hadStyle = el.hasAttribute('style');
  el.style.outline = 'none';
  return () => {
    el.style.outline = outline;
    if (!hadStyle && !el.getAttribute('style')) el.removeAttribute('style');
  };
}
