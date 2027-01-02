/** Puts the children of `el`, but not those that match `skip`, in an element of their own, for a slot React has no element for.
 *  A child that fills its parent, such as a menu item, keeps its width. */
export function wrap(el: Element, name: string, skip: string): Element | null {
  const was = el.querySelector(`:scope > [data-kit-name="${name}"]`);
  if (was) return was;
  const kids = [...el.childNodes].filter(n =>
    n instanceof Element ? !n.matches(skip) : n.textContent?.trim()
  );
  if (!kids.length) return null;
  const els = kids.filter((n): n is HTMLElement => n instanceof HTMLElement),
    wide = els.map(k => k.getBoundingClientRect().width),
    margin = els.map(k => getComputedStyle(k).margin);
  const box = document.createElement('span');
  box.dataset.kitName = name;
  box.style.display = 'inline-flex';
  el.prepend(box);
  box.append(...kids);
  els.forEach((k, i) => {
    if (getComputedStyle(k).margin !== margin[i]) k.style.margin = margin[i];
  }); // a rule for an only child, such as a button's icon
  if (
    els.some(
      (k, i) => Math.abs(k.getBoundingClientRect().width - wide[i]) > 0.5
    )
  ) {
    box.style.display = 'flex';
    box.style.width = '100%';
    els.forEach((k, i) => {
      k.style.width = `${wide[i]}px`;
    });
  }
  return box;
}
/** Whether a part is on the page and can be seen. */
export function shown(el: Element | null | undefined): boolean {
  if (!el) return false;
  const s = getComputedStyle(el);
  return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity > 0.01;
}
