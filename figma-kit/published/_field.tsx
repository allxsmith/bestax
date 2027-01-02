// What a text field shows, as two text properties: `value` in the states that have something typed or picked in them, and
// `placeholder` in all the others, where it holds whatever shows. Each variant has a layer for one of them.
type Box = HTMLInputElement | HTMLTextAreaElement;
const box = (el: Element): Box | null =>
  el.matches('input, textarea')
    ? (el as Box)
    : el.querySelector<Box>('input, textarea');
/** The field is drawn in its filled state: it holds something, and no other state goes before that one. */
export const typed = (_el: Element, i: Box) =>
  !!i.value &&
  !i.disabled &&
  !i.closest('.is-loading') &&
  !i.matches('.is-focused, .is-hovered');
export const words = (filled: (el: Element, i: Box) => boolean = typed) => ({
  placeholder: (el: Element) => {
    const i = box(el);
    return i && !filled(el, i) ? i : null;
  },
  value: (el: Element) => {
    const i = box(el);
    return i && filled(el, i) ? i : null;
  },
});
/** The same for a field with a start and an end. */
export const ends = (k: 'start' | 'end') => {
  const at = (el: Element) =>
      el.querySelectorAll('input')[k === 'start' ? 0 : 1] ?? null,
    full = (el: Element) =>
      [...el.querySelectorAll('input')].some(i => typed(el, i));
  return {
    [k]: (el: Element) => (full(el) ? null : at(el)),
    [k + 'Value']: (el: Element) => (full(el) ? at(el) : null),
  };
};
