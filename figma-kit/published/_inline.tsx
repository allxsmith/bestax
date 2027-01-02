/** Shared by the inline text components: Strong, Emphasis, Span, Kbd. */
export const PX: Record<string, string> = {
  '48px': '1',
  '40px': '2',
  '32px': '3',
  '24px': '4',
  '20px': '5',
  '16px': '6',
  '12px': '7',
};
export const TEXT_SIZES = [
  'default',
  '1',
  '2',
  '3',
  '4',
  '5',
  '6',
  '7',
] as const;
/** True for an inline element that stands on its own. One inside a sentence stays part of that text, so the sentence can wrap. */
export const alone = (el: Element, box = false) => {
  const s = getComputedStyle(el),
    par = el.parentElement;
  if (!par || !el.textContent?.trim()) return false;
  if (
    s.textTransform !== 'none' ||
    !/^(inline|block|inline-block)$/.test(s.display) ||
    s.position !== 'static' ||
    s.letterSpacing !== 'normal'
  )
    return false;
  if (
    !box &&
    (el.children.length ||
      !(s.fontSize in PX) ||
      Math.abs(parseFloat(s.lineHeight) / parseFloat(s.fontSize) - 1.5) >
        0.02 ||
      s.backgroundColor !== 'rgba(0, 0, 0, 0)' ||
      parseFloat(s.paddingLeft) +
        parseFloat(s.paddingTop) +
        parseFloat(s.borderTopWidth) >
        0 ||
      s.textDecorationLine !== 'none')
  )
    return false;
  if (!/flex|grid/.test(getComputedStyle(par).display))
    for (const c of par.childNodes) {
      if (c === el) continue;
      if (c.nodeType === 3 && c.textContent?.trim()) return false;
      if (
        c.nodeType === 1 &&
        /^(inline|contents)/.test(getComputedStyle(c as Element).display)
      )
        return false;
    }
  if (!box && s.display === 'inline')
    (el as HTMLElement).style.display = 'inline-block'; // the same place, measured with its whole line
  return true;
};
export const label = (el: Element) => el.querySelector('span') ?? el;
export const sizeOf = (p: any, el: Element) => {
  const fs = getComputedStyle(el).fontSize;
  return p.textSize || fs !== '16px' ? PX[fs] : 'default';
};
/** Figma's letters are a hair wider than the browser's, so a box as wide as its one line of text would wrap there. This gives it two pixels more. Always true, to end a `when`. */
export const room = (el: Element) => {
  const r = document.createRange();
  r.selectNodeContents(el);
  const t = r.getBoundingClientRect(),
    w = el.getBoundingClientRect().width;
  if (
    t.width &&
    t.height < parseFloat(getComputedStyle(el).lineHeight) * 1.5 &&
    w - t.width < 1.5
  )
    (el as HTMLElement).style.minWidth = Math.ceil(t.width) + 2 + 'px';
  return true;
};
