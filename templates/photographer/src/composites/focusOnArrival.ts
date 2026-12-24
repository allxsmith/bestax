/**
 * Moves the keyboard to what replaced a form, when it's first drawn. Give it
 * as the `ref` of something with `tabIndex={-1}`.
 */
export const focusOnArrival = (node: HTMLElement | null) => node?.focus();
