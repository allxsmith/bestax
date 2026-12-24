/**
 * Moves the focus to an element once the page has drawn what a press changed,
 * for a press whose own button is gone by then.
 */
export const focusSoon = (id: string) =>
  requestAnimationFrame(() => document.getElementById(id)?.focus());
