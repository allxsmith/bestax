// Places each example in its panel on a documentation frame, once it has its final size: a banner or an overlay fills
// the panel to its edges, and something small stands in the middle.
const clear = (c: string) => /, 0\)$|^transparent$/.test(c);
type Box = { l: number; t: number; r: number; b: number };
const ALL: Box = { l: -1e9, t: -1e9, r: 1e9, b: 1e9 };
/** What an element paints itself, without its children. */
function paints(e: Element, panel: string) {
  const s = getComputedStyle(e);
  if (s.visibility === 'hidden' || s.display === 'none' || +s.opacity === 0)
    return '';
  if (/^(img|video|canvas|svg)$/i.test(e.tagName)) return 'picture';
  if (s.backgroundImage !== 'none') return 'fill';
  if (!clear(s.backgroundColor) && s.backgroundColor !== panel) return 'fill';
  if (s.boxShadow !== 'none') return 'shadow';
  const sides = ['Top', 'Right', 'Bottom', 'Left'].filter(
    q =>
      parseFloat((s as any)[`border${q}Width`]) > 0 &&
      !clear((s as any)[`border${q}Color`])
  ).length;
  return sides === 4
    ? 'line'
    : sides
      ? 'edge'
      : clear(s.backgroundColor)
        ? ''
        : 'same';
}
function ink(panel: Element, color: string): Box | null {
  const o: Box = { l: 1e9, t: 1e9, r: -1e9, b: -1e9 };
  const within = (r: DOMRect, c: Box): Box => ({
    l: Math.max(r.left, c.l),
    t: Math.max(r.top, c.t),
    r: Math.min(r.right, c.r),
    b: Math.min(r.bottom, c.b),
  });
  const add = (r: DOMRect, c: Box) => {
    const q = within(r, c);
    if (q.r - q.l < 1 || q.b - q.t < 1) return;
    o.l = Math.min(o.l, q.l);
    o.t = Math.min(o.t, q.t);
    o.r = Math.max(o.r, q.r);
    o.b = Math.max(o.b, q.b);
  };
  const go = (e: Element, seen: Box) => {
    const s = getComputedStyle(e);
    if (s.display === 'none' || s.visibility === 'hidden') return;
    const how = paints(e, color),
      box = e.getBoundingClientRect();
    if (how && how !== 'same') add(box, seen);
    if (e.tagName.toLowerCase() === 'svg') return;
    // what a scrolling box cuts off takes no room
    const cut = s.overflowX === 'visible' ? seen : within(box, seen);
    for (const c of e.childNodes) {
      if (c.nodeType === 3 && (c as Text).data.trim()) {
        const r = document.createRange();
        r.selectNodeContents(c);
        for (const q of r.getClientRects()) add(q, cut);
      } else if (c.nodeType === 1) go(c as Element, cut);
    }
  };
  for (const c of panel.children) go(c, ALL);
  return o.r < 0 ? null : o;
}
export function arrange(
  panel: HTMLElement,
  how?: 'fill' | 'center' | 'start'
): string {
  const s = getComputedStyle(panel),
    color = s.backgroundColor;
  const pad = parseFloat(s.paddingLeft),
    line = parseFloat(s.borderLeftWidth),
    p = panel.getBoundingClientRect();
  const L = p.left + line + pad,
    R = p.right - line - pad,
    T = p.top + line + pad,
    B = p.bottom - line - pad;
  const near = (a: number, b: number) => Math.abs(a - b) < 1.5;
  /** A piece of a page that an example stands on. */
  const page = (e: HTMLElement) =>
    /^(page|screen|stage)$/.test(e.dataset.kitName ?? '');
  const wide = [...panel.querySelectorAll<HTMLElement>('*')].filter(e => {
    const r = e.getBoundingClientRect();
    return near(r.left, L) && near(r.right, R) && near(r.top, T);
  });
  const edge = wide.find(e => {
    const k = paints(e, color),
      r = e.getBoundingClientRect(),
      c = getComputedStyle(e);
    if (!k || k === 'same' || k === 'edge') return false;
    if (parseFloat(c.borderRadius) > 0 && !page(e)) return false;
    return near(r.bottom, B) || (e.matches('nav,header') && r.height > 40);
  });
  if (how === 'fill' || (!how && edge)) {
    panel.style.padding = '0';
    panel.style.overflow = 'hidden';
    if (edge && paints(edge, color) === 'line') edge.style.borderWidth = '0';
    if (edge && page(edge)) edge.style.borderRadius = '0';
    return 'fill';
  }
  const q = ink(panel, color);
  if (!q || how === 'start') return 'start';
  if (how !== 'center' && q.r - q.l > (R - L) * 0.92) return 'start';
  const w = q.r - q.l;
  if (panel.children.length === 1) {
    const root = panel.firstElementChild as HTMLElement,
      was = [
        panel.style.display,
        panel.style.flexDirection,
        panel.style.alignItems,
      ];
    Object.assign(panel.style, {
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
    });
    const same = () => {
      const a = ink(panel, color)!;
      return (
        Math.abs(a.r - a.l - w) < 1.5 &&
        Math.abs(a.b - a.t - (q.b - q.t)) < 1.5 &&
        Math.abs((a.l + a.r) / 2 - (p.left + p.right) / 2) < 2
      );
    };
    if (same()) return 'center';
    // what sticks out on one side, or room that an example keeps there, moves the middle: the panel's own padding evens it out
    const b = ink(panel, color)!,
      off = (b.l + b.r) / 2 - (p.left + p.right) / 2,
      side = off > 0 ? 'paddingRight' : 'paddingLeft';
    panel.style[side] = pad + Math.round(2 * Math.abs(off)) + 'px';
    if (same()) return 'center, offset';
    panel.style[side] = pad + 'px';
    const width = root.style.width;
    root.style.width = Math.ceil(w) + 'px';
    if (same()) return 'center, width';
    root.style.width = width;
    [panel.style.display, panel.style.flexDirection, panel.style.alignItems] =
      was;
  }
  // several things beside or under each other, or something placed freely: even room on both sides
  const room = Math.floor((p.width - 2 * line - w) / 2),
    move = room - (q.l - p.left - line);
  if (move < 1) return 'start';
  panel.style.paddingLeft = pad + move + 'px';
  panel.style.paddingRight = Math.max(0, pad + move - 2) + 'px';
  const a = ink(panel, color)!;
  if (Math.abs(a.r - a.l - w) < 1.5 && Math.abs(a.b - a.t - (q.b - q.t)) < 1.5)
    return 'center, room';
  panel.style.paddingLeft = panel.style.paddingRight = '';
  panel.style.padding = pad + 'px';
  return 'start';
}
