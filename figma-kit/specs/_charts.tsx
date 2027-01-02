// Shared by the chart specs; not a spec itself. Specs and their published copies import it as '../specs/_charts'.
// A chart's svg is redrawn as a clean, named clone that stretches with its frame, its axis ticks are lifted out
// as AxisTick parts, and its tooltip and color scale get the boxes the parts need.
import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import type { CSSProperties, ReactNode } from 'react';
import type { KitSet } from 'kit';
export const W = 400,
  H = 260;
const TEXT = 'var(--bulma-chart-text-color, var(--bulma-text-weak))';
const TICK: Record<string, [number, CSSProperties['textAlign']]> = {
  x: [60, 'center'],
  y: [57, 'right'],
  right: [57, 'left'],
};
/** One value or category on an axis. Its text keeps to one line and to its side, however narrow the chart gets. */
export function AxisTick({
  axis = 'x',
  children,
  style,
}: {
  axis?: string;
  children?: ReactNode;
  style?: CSSProperties;
}) {
  const [w, al] = TICK[axis],
    [pin, side] = {
      x: ['CENTER', { left: '50%', transform: 'translateX(-50%)' }],
      y: ['MAX', { right: 0 }],
      right: ['MIN', { left: 0 }],
    }[axis] as [string, CSSProperties];
  return (
    <span
      className="chart-axis-tick"
      data-kit-pin={
        { x: 'SCALE SCALE', y: 'MIN SCALE', right: 'MAX SCALE' }[axis]
      }
      style={{
        display: 'block',
        position: 'relative',
        width: w,
        height: 18,
        fontSize: 12,
        lineHeight: '18px',
        color: TEXT,
        ...style,
      }}
    >
      <span
        className="text"
        data-kit-pin={pin + ' CENTER'}
        style={{
          position: 'absolute',
          top: 0,
          whiteSpace: 'nowrap',
          textAlign: al,
          ...side,
        }}
      >
        {children}
      </span>
    </span>
  );
}

/** The Bulma name in a chart's CSS color: 'var(--bulma-primary)' is primary. */
export const colorName = (c?: string) =>
  c?.match(/^var\(--bulma-([\w-]+)\)$/)?.[1] ?? 'none';
const NAMES: [string, string][] = [
  ['.recharts-cartesian-grid-horizontal', 'horizontal-lines'],
  ['.recharts-cartesian-grid-vertical', 'vertical-lines'],
  ['.recharts-cartesian-grid', 'grid'],
  ['.recharts-polar-grid', 'grid'],
  ['.recharts-xAxis', 'x-axis'],
  ['.recharts-yAxis', 'y-axis'],
  ['.recharts-polar-angle-axis', 'angle-axis'],
  ['.recharts-polar-radius-axis', 'radius-axis'],
  ['.recharts-line-dots, .recharts-area-dots, .recharts-radar-dots', 'dots'],
  ['.recharts-active-dot', 'active-dot'],
  ['.recharts-label-list', 'labels'],
  ['.recharts-reference-line', 'reference-line'],
  ['.recharts-line', 'line'],
  ['.recharts-area', 'area'],
  ['.recharts-bar', 'bars'],
  ['.recharts-pie', 'pie'],
  ['.recharts-radar', 'series'],
  ['.recharts-radial-bar', 'rings'],
  ['.recharts-funnel', 'funnel'],
  ['.recharts-scatter', 'points'],
  ['.recharts-sankey-links', 'links'],
  ['.recharts-sankey-nodes', 'nodes'],
  ['.recharts-tooltip-cursor', 'cursor'],
];
const SHAPES: [string, string][] = [
  ['.recharts-line-curve', 'curve'],
  ['.recharts-area-area', 'fill'],
  ['.recharts-area-curve', 'edge'],
  ['.recharts-rectangle', 'bar'],
  ['.recharts-dot', 'dot'],
  ['.recharts-sector', 'sector'],
  ['.recharts-trapezoid', 'stage'],
  ['.recharts-symbols', 'point'],
  ['.chart-cell', 'cell'],
  ['rect[data-recharts-item-index]', 'tile'],
  ['.recharts-tooltip-cursor', 'cursor'],
];
let n = 0;
/** color-mix() over the page's background becomes the same color at an opacity, so it stays bound to its variable. */
const MIX =
  /^color-mix\(in oklab, (.+) ([\d.]+)%, var\(--bulma-scheme-main\)\)$/;
const probe = (c: string) => {
  const e = document.createElement('i');
  e.style.cssText = `display:none;color:${c}`;
  document.body.append(e);
  const cv = document.createElement('canvas').getContext('2d')!;
  cv.fillStyle = getComputedStyle(e).color;
  cv.fillRect(0, 0, 1, 1);
  e.remove();
  return [...cv.getImageData(0, 0, 1, 1).data].slice(0, 3);
};
const fits = new Map<string, number>();
function opacityOf(mix: string, color: string) {
  let o = fits.get(mix);
  if (o === undefined) {
    const m = probe(mix),
      c = probe(color),
      s = probe('var(--bulma-scheme-main)');
    let a = 0,
      b = 0;
    for (let i = 0; i < 3; i++) {
      a += (m[i] - s[i]) * (c[i] - s[i]);
      b += (c[i] - s[i]) ** 2;
    }
    o = b ? Math.round((a / b) * 1000) / 1000 : 1;
    fits.set(mix, o);
  }
  return o;
}
function unmix(root: Element) {
  for (const e of root.querySelectorAll<SVGElement>('*')) {
    const f = e.style.fill || e.getAttribute('fill') || '';
    const m = f.match(MIX);
    if (!m) continue;
    const o = opacityOf(f, m[1]);
    e.style.fill = m[1];
    e.style.fillOpacity = String(o);
  }
}
/** A translucent fill or stroke becomes a translucent layer: Figma keeps a layer's opacity next to a bound color. A shape with both is split in two. */
function layers(c: Element) {
  for (const e of [
    ...c.querySelectorAll<SVGElement>(
      'path, rect, circle, ellipse, polygon, line, polyline'
    ),
  ]) {
    if (e.closest('defs')) continue;
    const s = getComputedStyle(e),
      fo = parseFloat(s.fillOpacity),
      so = parseFloat(s.strokeOpacity),
      o = parseFloat(s.opacity),
      fill = s.fill !== 'none',
      line = s.stroke !== 'none' && parseFloat(s.strokeWidth) > 0;
    for (const [is, at] of [
      [fill, 'fill-opacity'],
      [line, 'stroke-opacity'],
    ] as const)
      if (!is) e.removeAttribute(at);
    const set = (x: SVGElement, v: number) => {
      for (const at of ['fill-opacity', 'stroke-opacity'])
        x.removeAttribute(at);
      x.style.fillOpacity = '1';
      x.style.strokeOpacity = '1';
      if (v < 1) x.style.opacity = String(Math.round(v * 1000) / 1000);
    };
    if (!(fill && fo < 1) && !(line && so < 1)) continue;
    if (fill && line && fo !== so) {
      const f = e.cloneNode(true) as SVGElement;
      f.id = e.id ? e.id + '-fill' : 'fill';
      f.style.stroke = 'none';
      e.before(f);
      e.style.fill = 'none';
      set(f, o * fo);
      set(e, o * so);
    } else set(e, o * (fill ? fo : so));
  }
}
/** A map's shapes are drawn to the size of the picture, so their borders keep their width, and points closer than half a pixel become one. */
function bake(c: SVGSVGElement, w: number, h: number) {
  const [x, y, vw, vh] = (c.getAttribute('viewBox') ?? '')
      .split(/[ ,]+/)
      .map(Number),
    k = Math.min(w / vw, h / vh),
    dx = (w - vw * k) / 2 - x * k,
    dy = (h - vh * k) / 2 - y * k,
    r = (v: number) => Math.round(v * 10) / 10;
  for (const p of c.querySelectorAll('path[vector-effect]')) {
    p.removeAttribute('vector-effect');
    const d = p.getAttribute('d') ?? '';
    if (/[^MLZ\d.,e\s-]/.test(d))
      throw new Error('a map path the kit cannot bake');
    p.setAttribute(
      'd',
      d
        .split('Z')
        .filter(Boolean)
        .map(ring => {
          const pts: string[] = [];
          let px = -9,
            py = -9;
          for (const q of ring.split(/[ML]/).filter(Boolean)) {
            const [a, b] = q.split(',').map(Number),
              u = a * k + dx,
              v = b * k + dy;
            if (Math.hypot(u - px, v - py) < 0.5) continue;
            px = u;
            py = v;
            pts.push(`${r(u)},${r(v)}`);
          }
          return pts.length > 2 ? 'M' + pts.join('L') + 'Z' : '';
        })
        .join('')
    );
    if (!p.getAttribute('d')) p.remove();
  }
  c.setAttribute('viewBox', `0 0 ${w} ${h}`);
}
/** Text drawn over its own outline becomes two layers: Figma draws an outline over the text. */
function halos(c: Element) {
  for (const t of [
    ...c.querySelectorAll<SVGTextElement>('text[paint-order="stroke"]'),
  ]) {
    const h = t.cloneNode(true) as SVGTextElement;
    h.id = 'halo';
    h.dataset.halo = '';
    h.setAttribute('fill', t.getAttribute('stroke')!);
    for (const e of [h, t]) e.removeAttribute('paint-order');
    for (const a of ['stroke', 'stroke-width', 'stroke-linejoin'])
      t.removeAttribute(a);
    t.before(h);
  }
}
/** A label centered on its point gets the same place from its baseline: Figma does not read dominant-baseline. */
function baselines(c: Element) {
  for (const t of c.querySelectorAll<SVGTextElement>(
    'text[dominant-baseline]'
  )) {
    const y = t.getBBox().y;
    t.removeAttribute('dominant-baseline');
    const by = y - t.getBBox().y;
    if (Math.abs(by) < 0.05) continue;
    const own = [...t.querySelectorAll('tspan[y]')];
    for (const e of own.length ? own : [t])
      e.setAttribute(
        'y',
        String(Math.round((Number(e.getAttribute('y') ?? 0) + by) * 100) / 100)
      );
  }
}
/** Text along a curve becomes one straight text, turned to follow it: Figma does not read text on a path. */
function curved(c: Element) {
  for (const q of [...c.querySelectorAll<SVGTextPathElement>('textPath')]) {
    const t = q.closest('text')!,
      id = (q.getAttribute('href') ?? q.getAttribute('xlink:href') ?? '').slice(
        1
      ),
      p = [...c.querySelectorAll<SVGPathElement>('path[id]')].find(
        e => e.id === id
      );
    if (!p) throw new Error('no path for the text ' + q.textContent);
    const w = t.getComputedTextLength(),
      [a, m, z] = [0, w / 2, w].map(v => p.getPointAtLength(v)),
      size = parseFloat(getComputedStyle(t).fontSize),
      r = (v: number) => Math.round(v * 100) / 100;
    const at = [(m.x + (a.x + z.x) / 2) / 2, (m.y + (a.y + z.y) / 2) / 2],
      turn = (Math.atan2(z.y - a.y, z.x - a.x) * 180) / Math.PI;
    const txt = q.textContent,
      fill = q.getAttribute('fill');
    t.replaceChildren(txt ?? '');
    if (fill) t.setAttribute('fill', fill);
    for (const k of ['dominant-baseline', 'offset', 'dx', 'dy'])
      t.removeAttribute(k);
    t.setAttribute('x', '0');
    t.setAttribute('y', String(r(size * 0.355)));
    t.setAttribute('text-anchor', 'middle');
    t.setAttribute(
      'transform',
      `translate(${r(at[0])},${r(at[1])}) rotate(${r(turn)})`
    );
  }
}
/** Cells with no value: the hatching as lines, since Figma has no svg patterns. */
function hatch(c: Element) {
  for (const e of [...c.querySelectorAll<SVGRectElement>('rect')]) {
    const u = e.getAttribute('fill')?.match(/^url\(#(.+)\)$/),
      pat = u && c.querySelector(`pattern[id="${u[1]}"]`);
    if (!pat) continue;
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(a =>
      Number(e.getAttribute(a))
    );
    let d = '';
    for (let i = Math.floor((x + y) / 8.485); ; i++) {
      const m = (6 * i + 0.5) * Math.SQRT2;
      if (m > x + w + y + h) break;
      if (m < x + y) continue;
      const x1 = Math.max(x, m - y - h),
        x2 = Math.min(x + w, m - y);
      if (x2 > x1)
        d += `M${x1.toFixed(1)},${(m - x1).toFixed(1)}L${x2.toFixed(1)},${(m - x2).toFixed(1)}`;
    }
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', 'none');
    p.setAttribute(
      'stroke',
      pat.querySelector('line')!.getAttribute('stroke')!
    );
    p.setAttribute('stroke-width', '1');
    p.id = 'no-data';
    e.before(p);
    e.setAttribute('fill', 'none');
  }
  c.querySelectorAll('pattern').forEach(e => {
    const d = e.closest('defs');
    e.remove();
    if (d && !d.children.length) d.remove();
  });
}
/** A split area is drawn in one gradient that jumps from one color to the other at zero. Figma keeps only the second, so the curve is cut where it crosses zero, into one shape for each side. */
function halves(c: Element) {
  type P = [number, number];
  const r = (v: number) => Math.round(v * 100) / 100,
    mix = (a: P, b: P, t: number): P => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ];
  const cut = (q: P[], t: number) => {
    const [a, b, d] = [
        mix(q[0], q[1], t),
        mix(q[1], q[2], t),
        mix(q[2], q[3], t),
      ],
      e = mix(a, b, t),
      f = mix(b, d, t),
      m = mix(e, f, t);
    return [
      [q[0], a, e, m],
      [m, f, d, q[3]],
    ] as P[][];
  };
  for (const g of [...c.querySelectorAll('linearGradient')]) {
    const st = [...g.querySelectorAll('stop')],
      off = st.map(e => e.getAttribute('offset'));
    if (st.length !== 2 || off[0] !== off[1]) continue;
    const url = `url(#${g.id})`,
      [x1, y1, x2, y2] = ['x1', 'y1', 'x2', 'y2'].map(a =>
        Number(g.getAttribute(a))
      ),
      k = x1 === x2 ? 1 : 0,
      from = k ? y1 : x1,
      zero = from + ((k ? y2 : x2) - from) * Number(off[0]),
      first = (k ? y2 : x2) > from ? -1 : 1;
    const edge = [...c.querySelectorAll('path')].find(
        e => e.getAttribute('stroke') === url
      ),
      fill = [...c.querySelectorAll('path')].find(
        e => e.getAttribute('fill') === url
      );
    if (!edge || !fill) throw new Error('a split area the kit cannot cut');
    const at = (q: P[], t: number) => cut(q, t)[0][3][k] - zero,
      runs: { side: number; q: P[][] }[] = [];
    let pen: P = [0, 0];
    const add = (q: P[]) => {
      const side = at(q, 0.5) < 0 ? -1 : 1,
        last = runs.at(-1);
      if (last?.side === side) last.q.push(q);
      else runs.push({ side, q: [q] });
    };
    for (const [, cmd, rest] of edge
      .getAttribute('d')!
      .matchAll(/([A-Z])([^A-Z]*)/g)) {
      const v = rest.match(/-?[\d.]+(?:e-?\d+)?/g)!.map(Number),
        ps: P[] = [];
      for (let i = 0; i < v.length; i += 2) ps.push([v[i], v[i + 1]]);
      if (cmd === 'M') {
        pen = ps[0];
        continue;
      }
      if (cmd !== 'C' && cmd !== 'L')
        throw new Error('a split area the kit cannot cut: ' + cmd);
      for (let i = 0; i < ps.length; i += cmd === 'C' ? 3 : 1) {
        let q: P[] =
          cmd === 'C'
            ? [pen, ps[i], ps[i + 1], ps[i + 2]]
            : [pen, mix(pen, ps[i], 1 / 3), mix(pen, ps[i], 2 / 3), ps[i]];
        pen = q[3];
        for (let t = 1; t <= 40; t++) {
          if (Math.abs(at(q, 1e-6)) > 1e-3 && at(q, 1e-6) * at(q, t / 40) < 0) {
            let lo = 0,
              hi = t / 40;
            for (let n = 0; n < 40; n++) {
              const m = (lo + hi) / 2;
              if (at(q, 1e-6) * at(q, m) < 0) hi = m;
              else lo = m;
            }
            const [a, b] = cut(q, lo);
            add(a);
            q = b;
            t = 0;
          }
        }
        add(q);
      }
    }
    const path = (q: P[][]) =>
        'M' +
        q[0][0].map(r) +
        q.map(([, a, b, d]) => 'C' + [...a, ...b, ...d].map(r)).join(''),
      base = (q: P): P => (k ? [q[0], zero] : [zero, q[1]]);
    for (const [i, name] of ['above-zero', 'below-zero'].entries()) {
      const own = runs.filter(e => e.side === (i ? -first : first)),
        color = st[i].getAttribute('stop-color')!;
      if (!own.length) continue;
      for (const [el, a] of [
        [fill, 'fill'],
        [edge, 'stroke'],
      ] as const) {
        const e = el.cloneNode(true) as SVGPathElement;
        e.setAttribute(
          'd',
          own
            .map(
              o =>
                path(o.q) +
                (a === 'fill'
                  ? `L${base(o.q.at(-1)![3]).map(r)}L${base(o.q[0][0]).map(r)}Z`
                  : '')
            )
            .join('')
        );
        e.setAttribute(a, color);
        e.dataset.part = `${name}-${a === 'fill' ? 'fill' : 'edge'}`;
        el.before(e);
      }
    }
    fill.remove();
    edge.remove();
    const d = g.closest('defs');
    g.remove();
    if (d && !d.children.length) d.remove();
  }
}
/** Points at a part of a chart, or gives its drawing the keyboard, and waits for the chart to answer. */
export async function point(host: Element, sel: string, i = 0) {
  const e = host.querySelectorAll(sel)[i];
  if (!e)
    throw new Error(
      'nothing to point at: ' + sel + ' in ' + host.innerHTML.slice(0, 1500)
    );
  const r = e.getBoundingClientRect(),
    at = {
      bubbles: true,
      cancelable: true,
      clientX: r.left + r.width / 2,
      clientY: r.top + r.height / 2,
    };
  for (const t of ['mouseover', 'mousemove'])
    e.dispatchEvent(new MouseEvent(t, at));
  await new Promise(f => setTimeout(f, 400));
}
export async function focus(
  host: Element,
  sel: string,
  i = 0,
  ...keys: string[]
) {
  const e = host.querySelectorAll(sel)[i];
  if (!e) throw new Error('nothing to focus: ' + sel);
  e.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
  for (const key of keys) {
    await new Promise(f => setTimeout(f, 100));
    e.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    );
  }
  await new Promise(f => setTimeout(f, 400));
}
const LIFT =
  '.recharts-cartesian-axis-tick text, .recharts-cartesian-axis-tick-value';

const ON = (v: string) =>
  /^var\(--bulma-([\w-]+-invert|white|black)\)$/.test(v);
/** Labels and rings on a colored shape go in a drawing of their own. The kit keeps one dark color for each light one in a drawing, and white is the page (dark in dark mode) as well as the text on primary (still white). */
function onColor(c: SVGSVGElement) {
  const of = (t: SVGElement) => [
      t.getAttribute('fill') ||
        t.style.fill ||
        t.querySelector('tspan')?.getAttribute('fill') ||
        '',
      t.getAttribute('stroke') || t.style.stroke || '',
    ],
    is = ON;
  const ts = [
    ...c.querySelectorAll<SVGElement>('text, rect, path, circle'),
  ].filter(t => of(t).some(is));
  if (!ts.length) return null;
  const white = ts.some(t => of(t).includes('var(--bulma-white)'));
  ts.forEach(t => t.setAttribute('data-on-color', ''));
  const l = c.cloneNode(true) as SVGSVGElement;
  ts.forEach(t => t.remove());
  for (const e of [...l.querySelectorAll('*')])
    if (!e.closest('[data-on-color]') && !e.querySelector('[data-on-color]'))
      e.remove();
  for (const e of l.querySelectorAll('rect, path, circle')) e.id = 'focus-ring';
  const box = document.createElement('div');
  box.dataset.kitName = 'labels';
  box.setAttribute('data-kit-pin', c.dataset.kitPin!);
  for (const p of ['position', 'left', 'top', 'width', 'height'] as const)
    box.style[p] = c.style[p];
  l.style.left = l.style.top = '0';
  if (!white) l.classList.add('is-primary');
  c.after(box);
  box.append(l);
  return l;
}
/** Names the layers and drops the groups that hold nothing of their own. */
function tidy(c: SVGSVGElement) {
  c.querySelectorAll<SVGElement>('[data-part]').forEach(e => {
    e.id = e.dataset.part!;
  });
  c.querySelectorAll('.chart-region').forEach(e => {
    e.id = (e.getAttribute('aria-label') ?? 'region')
      .split(':')[0]
      .replace(/[^\w]+/g, '-');
  });
  for (const [s, name] of NAMES)
    c.querySelectorAll(s).forEach(e => {
      if (e.tagName === 'g' && !e.id) e.id = name;
    });
  for (const [s, name] of SHAPES)
    c.querySelectorAll(s).forEach(e => {
      if (e.tagName !== 'g' && !e.id) e.id = name;
    });
  for (const g of [...c.querySelectorAll('g')].reverse()) {
    if (!g.children.length) {
      g.remove();
      continue;
    }
    if (
      (g.id && g.children.length > 1) ||
      [
        'transform',
        'opacity',
        'fill',
        'stroke',
        'mask',
        'filter',
        'font-size',
        'text-anchor',
      ].some(a => g.hasAttribute(a)) ||
      /fill|stroke|opacity|transform/.test(g.getAttribute('style') ?? '')
    )
      continue;
    if (
      !g.id ||
      (g.children.length === 1 && g.firstElementChild!.tagName === 'g')
    ) {
      if (
        g.id &&
        g.firstElementChild!.id !== g.id &&
        !/^(line|area|bars)$/.test(g.id)
      ) {
        /* the inner name says more */
      } else if (g.id) g.firstElementChild!.id = g.id;
      g.replaceWith(...g.children);
    }
  }
  for (const name of new Set([...c.querySelectorAll('g[id]')].map(g => g.id))) {
    const gs = [...c.querySelectorAll('g')].filter(g => g.id === name);
    if (gs.length > 1)
      gs.forEach((g, i) => {
        g.id = `${name}-${i + 1}`;
      });
  }
}
/** A box that moves with the plot when it gets wider or narrower, for what must keep its own shape. */
function anchor(
  plot: Element,
  name: string,
  x: number,
  y: number,
  w: number,
  h: number,
  pin: string,
  child: HTMLElement | SVGSVGElement
) {
  const a = document.createElement('div');
  a.dataset.kitName = name;
  a.dataset.kitPin = 'SCALE SCALE';
  const r = (v: number) => Math.round(v * 100) / 100;
  a.style.cssText = `position:absolute;left:${r(x)}px;top:${r(y)}px;width:${r(w)}px;height:${r(h)}px;margin:0`;
  child.setAttribute('data-kit-pin', pin);
  a.append(child);
  plot.append(a);
  return a;
}
/** Takes one shape or text out of a drawing, into a small drawing of its own in the same place. */
function cutOut(c: SVGSVGElement, els: SVGElement[], q: DOMRect) {
  const s = c.cloneNode(false) as SVGSVGElement,
    o = c.getBoundingClientRect(),
    v = (c.getAttribute('viewBox') ?? '').split(/[ ,]+/).map(Number),
    r = (n: number) => Math.round(n * 100) / 100;
  for (const e of els) {
    let k: Element = e.cloneNode(true) as Element;
    for (
      let p = e.parentElement as Element | null;
      p && p !== c;
      p = p.parentElement
    ) {
      const g = p.cloneNode(false) as Element;
      g.append(k);
      k = g;
    }
    s.append(k);
  }
  s.setAttribute(
    'viewBox',
    [q.left - o.left + v[0], q.top - o.top + v[1], q.width, q.height]
      .map(r)
      .join(' ')
  );
  s.style.cssText = `display:block;position:absolute;left:0;top:0;width:${r(q.width)}px;height:${r(q.height)}px;margin:0;outline:none;overflow:visible`;
  els.forEach(e => e.remove());
  return s;
}
/** Dots and points keep their shape: a wider chart moves them apart and no more. Names beside a shape stay beside it, and what stands by an axis stays by it. */
function loose(c: SVGSVGElement, plot: HTMLElement, box: HTMLElement) {
  const o = plot.getBoundingClientRect(),
    b = box.getBoundingClientRect(),
    own = (e: SVGElement, a: 'fill' | 'stroke') =>
      e.style[a] || e.getAttribute(a) || 'none';
  for (const e of [
    ...c.querySelectorAll<SVGGraphicsElement>('circle, .recharts-symbols'),
  ]) {
    if (e.closest('defs')) continue;
    const s = getComputedStyle(e),
      q = e.getBoundingClientRect(),
      line = own(e, 'stroke') === 'none' ? 0 : parseFloat(s.strokeWidth) || 0,
      active = e.closest('.recharts-active-dot');
    let child: HTMLElement | SVGSVGElement,
      d = q.width;
    if (
      e.tagName === 'circle' ||
      /^M[\d.]+,0A/.test(e.getAttribute('d') ?? '')
    ) {
      d =
        (e.tagName === 'circle'
          ? 2 * Number(e.getAttribute('r'))
          : e.getBBox().width) + line;
      child = document.createElement('div');
      child.dataset.kitName = 'circle';
      child.style.cssText = `position:absolute;left:0;top:0;width:${d}px;height:${d}px;box-sizing:border-box;border-radius:9999px;background:${own(e, 'fill') === 'none' ? 'transparent' : own(e, 'fill')};${line ? `border:${line}px solid ${own(e, 'stroke')};` : ''}${parseFloat(s.opacity) < 1 ? `opacity:${s.opacity}` : ''}`;
      const x = q.left + q.width / 2,
        y = q.top + q.height / 2;
      e.remove();
      anchor(
        plot,
        active ? 'active-dot' : 'dot',
        x - d / 2 - o.left,
        y - d / 2 - o.top,
        d,
        d,
        'CENTER CENTER',
        child
      );
    } else {
      child = cutOut(c, [e], q);
      anchor(
        plot,
        'point',
        q.left - o.left,
        q.top - o.top,
        q.width,
        q.height,
        'CENTER CENTER',
        child
      );
    }
  }
  for (const t of [...c.querySelectorAll<SVGTextElement>('text')]) {
    if (t.dataset.halo !== undefined || t.hasAttribute('data-kit-center'))
      continue;
    const h = t.previousElementSibling as SVGElement | null,
      els = h?.dataset.halo !== undefined ? [h!, t] : [t];
    const q = t.getBoundingClientRect(),
      an = getComputedStyle(t).textAnchor,
      mid = q.left + q.width / 2,
      name = (t.textContent ?? '').trim(),
      out = mid < o.left - 1 ? 'MIN' : mid > o.right + 1 ? 'MAX' : '';
    if (!q.width || (!out && an !== 'middle' && q.height > 24)) continue;
    const on = [
        own(t, 'fill'),
        ...[...t.querySelectorAll<SVGElement>('tspan')].map(e =>
          own(e, 'fill')
        ),
      ].filter(ON),
      s = cutOut(c, els, q);
    s.dataset.kitName = name;
    if (on.length && !on.includes('var(--bulma-white)'))
      s.classList.add('is-primary');
    if (out) {
      s.dataset.kitPin = out + ' SCALE';
      s.style.left = q.left - b.left + 'px';
      s.style.top = q.top - b.top + 'px';
      box.append(s);
    } else
      anchor(
        plot,
        'label',
        q.left - o.left,
        q.top - o.top,
        q.width,
        q.height,
        ({ end: 'MAX', middle: 'CENTER' }[an] ?? 'MIN') + ' CENTER',
        s
      );
  }
  for (const g of [...c.querySelectorAll('g')].reverse())
    if (!g.children.length) g.remove();
}
/** What is drawn around a center keeps its shape and stays in the middle, and so does a map. */
const ROUND = '.recharts-sector, .recharts-radar, path[vector-effect]';
function redraw(svg: SVGSVGElement) {
  const box = svg.parentElement!,
    r = svg.getBoundingClientRect(),
    b = box.getBoundingClientRect();
  const c = svg.cloneNode(true) as SVGSVGElement;
  const k = 'k' + n++;
  if (getComputedStyle(box).position === 'static')
    box.style.position = 'relative';
  if (!box.matches('.recharts-wrapper')) box.style.height = b.height + 'px';
  svg.after(c);
  svg.style.setProperty('display', 'none', 'important');
  c.style.cssText += `;display:block;position:absolute;left:${r.left - b.left}px;top:${r.top - b.top}px;width:${r.width}px;height:${r.height}px;margin:0;outline:none`;
  const round = !!svg.querySelector(ROUND);
  if (round) box.dataset.round = '';
  c.setAttribute('data-kit-pin', round ? 'CENTER CENTER' : 'STRETCH STRETCH');
  const clip = round ? null : svg.querySelector('clipPath rect'),
    [ax, aw] = clip
      ? [Number(clip.getAttribute('x')), Number(clip.getAttribute('width'))]
      : [0, r.width];
  if (!c.getAttribute('viewBox'))
    c.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  if (c.querySelector('path[vector-effect]')) bake(c, r.width, r.height);
  curved(c);
  baselines(c);
  halos(c);
  hatch(c);
  halves(c);
  c.querySelectorAll('[clip-path]').forEach(e =>
    e.removeAttribute('clip-path')
  );
  c.querySelectorAll('clipPath').forEach(e => e.remove());
  const defs = new Map<string, string>();
  c.querySelectorAll('defs [id]').forEach(e => {
    defs.set(e.id, `${k}-${defs.size}`);
    e.id = defs.get(e.id)!;
  });
  for (const e of c.querySelectorAll<SVGElement>('*')) {
    for (const a of ['fill', 'stroke', 'mask']) {
      const u = e.getAttribute(a)?.match(/^url\(["']?#(.+?)["']?\)$/);
      if (u && defs.has(u[1])) e.setAttribute(a, `url(#${defs.get(u[1])})`);
    }
    if (!e.closest('defs')) e.removeAttribute('id');
  }
  // a group's variable color goes to its shapes: Figma cannot read a svg with a CSS variable left in it
  for (const g of c.querySelectorAll('g'))
    for (const a of ['stroke', 'fill']) {
      const v = g.getAttribute(a);
      if (!v?.startsWith('var(')) continue;
      for (const e of g.children) if (!e.hasAttribute(a)) e.setAttribute(a, v);
      g.removeAttribute(a);
      if (g.closest('.recharts-bar') && g.children.length > 1) g.id = 'candle';
    }
  unmix(c);
  for (const e of c.querySelectorAll<SVGElement>('line, polyline, path')) {
    const bb = (e as SVGGraphicsElement).getBBox?.();
    if (
      e.tagName !== 'path' ||
      (e.matches('.recharts-tooltip-cursor') && (!bb?.width || !bb.height)) ||
      (!e.getAttribute('fill') && !e.style.fill)
    )
      e.style.fill = 'none';
  }
  layers(c);
  let plot = box;
  if (aw > 1 && aw < r.width - 1) {
    /* the part between the axes: it stretches, and the axes keep their room */ plot =
      document.createElement('div');
    plot.dataset.kitName = 'plot';
    plot.dataset.plot = '';
    plot.dataset.kitPin = 'STRETCH STRETCH';
    plot.style.cssText = `position:absolute;left:${r.left - b.left + ax}px;top:${r.top - b.top}px;width:${aw}px;height:${r.height}px;margin:0`;
    c.after(plot);
    plot.append(c);
    c.style.left = c.style.top = '0';
    c.style.width = aw + 'px';
    c.style.overflow = 'visible';
    c.setAttribute('viewBox', `${ax} 0 ${aw} ${r.height}`);
    c.setAttribute('width', String(aw));
  }
  if (c.querySelector('.recharts-pie'))
    for (const t of c.querySelectorAll('text.recharts-label'))
      if (
        !t.closest(
          '.recharts-label-list, .recharts-pie-labels, .recharts-reference-line'
        )
      )
        t.setAttribute('data-kit-center', '');
  // ticks become parts of their own
  const ticks: { axis: string; t: string; x: number; y: number }[] = [];
  for (const t of c.querySelectorAll<SVGTextElement>(LIFT)) {
    if (
      t.tagName !== 'text' ||
      t.querySelectorAll('tspan').length > 1 ||
      t.getAttribute('transform')
    )
      continue;
    const q = t.getBoundingClientRect(),
      an = getComputedStyle(t).textAnchor,
      axis = an === 'middle' ? 'x' : an === 'end' ? 'y' : 'right',
      w = TICK[axis][0];
    if (!q.width || q.width > w + 0.5) continue;
    ticks.push({
      axis,
      t: t.textContent ?? '',
      x:
        (axis === 'x'
          ? q.left + q.width / 2 - w / 2
          : axis === 'y'
            ? q.right - w
            : q.left) - b.left,
      y: q.top + q.height / 2 - 9 - b.top,
    });
    t.remove();
  }
  if (!round) loose(c, plot, box);
  const top = onColor(c);
  for (const q of top ? [c, top] : [c]) tidy(q);
  for (const q of plot.querySelectorAll<SVGSVGElement>(
    '[data-kit-name=label] > svg, [data-kit-name=point] > svg'
  ))
    tidy(q);
  for (const [at, ts] of [
    [plot, ticks.filter(t => t.axis === 'x')],
    [box, ticks.filter(t => t.axis !== 'x')],
  ] as const) {
    if (!ts.length) continue;
    const o = at.getBoundingClientRect(),
      layer = document.createElement('div');
    layer.style.display = 'contents';
    at.append(layer);
    flushSync(() =>
      createRoot(layer).render(
        <>
          {ts.map((t, i) => (
            <AxisTick
              key={i}
              axis={t.axis}
              style={{
                position: 'absolute',
                left: Math.round((t.x + b.left - o.left) * 100) / 100,
                top: Math.round((t.y + b.top - o.top) * 100) / 100,
              }}
            >
              {t.t}
            </AxisTick>
          ))}
        </>
      )
    );
  }
  return c;
}
/** A svg text as an HTML span in the same place, so it can be a text property. */
export function liftText(c: SVGSVGElement, sel: string, name: string) {
  const t = c.querySelector<SVGTextElement>(sel);
  if (!t) return;
  const q = t.getBoundingClientRect(),
    b = c.parentElement!.getBoundingClientRect(),
    s = getComputedStyle(t);
  const e = document.createElement('span');
  const lh = Math.round(parseFloat(s.fontSize) * 1.5),
    w = Math.ceil(Math.max(q.width, 0)) + 2;
  e.textContent = t.textContent;
  e.className = name;
  e.dataset.kitPin = 'CENTER CENTER';
  e.style.cssText = `position:absolute;display:block;white-space:nowrap;text-align:center;left:${q.left + q.width / 2 - w / 2 - b.left}px;top:${q.top + q.height / 2 - lh / 2 - b.top}px;width:${w}px;font-size:${s.fontSize};font-weight:${s.fontWeight};line-height:${lh}px;color:${s.fill}`;
  t.remove();
  c.after(e);
}

/** Puts a tooltip's rows in a box of their own. The widest one sets the width, and every value ends at the right. */
export function tooltips(host: Element) {
  // the box leaves the wrapper recharts keeps moving, and hangs 10px from its point, as it does on a page
  for (const q of host.querySelectorAll<HTMLElement>(
    '.chart-plot .chart-tooltip'
  )) {
    if (q.dataset.kitPin) continue;
    let t = q.parentElement!;
    while (!/absolute/.test(getComputedStyle(t).position)) {
      if (t.matches('.chart-plot'))
        throw new Error('a tooltip with no place of its own');
      t = t.parentElement!;
    }
    const box = t.parentElement!,
      round = box.dataset.round !== undefined,
      plot = round
        ? box
        : (box.querySelector<HTMLElement>(':scope > [data-plot]') ?? box),
      r = q.getBoundingClientRect(),
      o = plot.getBoundingClientRect(),
      x = r.left - o.left,
      y = r.top - o.top;
    if (round) {
      q.dataset.kitPin = 'CENTER CENTER';
      box.append(q);
    } else
      anchor(
        plot,
        'tooltip',
        x - 10,
        y,
        r.width + 10,
        r.height,
        'MIN MIN',
        q
      ).style.zIndex = '2';
    q.style.cssText += `;position:absolute;z-index:2;margin:0;width:max-content;max-width:none;left:${round ? x : 10}px;top:${round ? y : 0}px`;
    t.style.display = 'none';
  }
  for (const t of host.querySelectorAll<HTMLElement>('.chart-tooltip')) {
    if (t.querySelector('.chart-tooltip-rows')) continue;
    const rows = [...t.querySelectorAll<HTMLElement>('.chart-tooltip-row')];
    if (!rows.length) continue;
    const title = t.querySelector<HTMLElement>('.chart-tooltip-title');
    if (title) title.style.width = 'max-content';
    const d = document.createElement('div');
    d.className = 'chart-tooltip-rows';
    if (t.dataset.kitPin) d.style.width = '100%';
    rows[0].before(d);
    rows.forEach(r => {
      spread(r);
      d.append(r);
    });
  }
}
/** A tooltip row's name and value stand at its ends, with the gap between them kept on the value. */
export function spread(r: HTMLElement) {
  const v = r.lastElementChild as HTMLElement,
    gap =
      parseFloat(getComputedStyle(r).columnGap) +
      parseFloat(getComputedStyle(v).paddingLeft);
  const set = (e: HTMLElement, s: Record<string, string>) => {
    for (const [k, x] of Object.entries(s))
      e.style.setProperty(k, x, 'important');
  };
  set(r, {
    'justify-content': 'space-between',
    'flex-wrap': 'nowrap',
    gap: '0',
    'white-space': 'nowrap',
  });
  set(v, { 'margin-left': '0', 'padding-left': gap + 'px' });
}
/** A color scale's strip, with its values as text layers. */
export function scales(host: Element) {
  for (const s of host.querySelectorAll<HTMLElement>('.chart-scale')) {
    const svg = [...s.children].find(e => e.tagName === 'svg') as
      SVGSVGElement | undefined;
    if (!svg || s.querySelector('.chart-scale-strip')) continue;
    const c = svg.cloneNode(true) as SVGSVGElement;
    const box = document.createElement('div');
    box.className = 'chart-scale-strip';
    box.style.cssText = 'position:relative;width:200px;height:30px;flex:none';
    svg.after(box);
    svg.style.display = 'none';
    box.append(c);
    c.style.cssText += ';position:absolute;left:0;top:0';
    unmix(c);
    layers(c);
    s.querySelectorAll<SVGElement>('.chart-scale > span svg path').forEach(
      e => {
        e.style.fill = 'none';
        /* the browser cuts the hatching at the swatch's edge */ e.setAttribute(
          'd',
          'M0.5,2.5L2.5,0.5M0.5,11.5L11.5,0.5M9.5,11.5L11.5,9.5'
        );
      }
    );
    for (const r of c.querySelectorAll('rect')) {
      r.setAttribute('width', '5');
      r.id = 'step';
    }
    const ts = [...c.querySelectorAll('text')];
    c.setAttribute('height', '12');
    c.setAttribute('viewBox', '0 0 200 12');
    ts.forEach((t, i) => {
      const e = document.createElement('span'),
        at = t.getAttribute('text-anchor') ?? 'start';
      e.className = at === 'start' ? 'min' : at === 'middle' ? 'mid' : 'max';
      e.textContent = t.textContent;
      e.style.cssText = `position:absolute;top:13px;${at === 'start' ? 'left:0' : at === 'middle' ? 'left:70px' : 'right:0'};width:60px;text-align:${at === 'start' ? 'left' : at === 'middle' ? 'center' : 'right'};font-size:12px;line-height:18px;white-space:nowrap;color:${TEXT}`;
      box.append(e);
      t.remove();
      void i;
    });
    for (const e of s.querySelectorAll<HTMLElement>(':scope > span')) {
      /* as high as the strip, so the row can wrap in Figma too */ e.style.height =
        '30px';
      if (e.querySelector('svg')) {
        e.classList.add('chart-scale-empty');
        continue;
      }
      const t = document.createElement('span');
      t.append(...e.childNodes);
      e.append(t);
      e.classList.add('chart-scale-title');
      e.style.display = 'flex';
      e.style.alignItems = 'center';
    }
    if (
      s.parentElement?.matches('.chart') &&
      !s.parentElement.matches('.chart-legend-box')
    ) {
      const w = document.createElement('div');
      w.className = 'chart-legend-box';
      s.before(w);
      w.append(s);
      w.style.cssText = `padding:${s.classList.contains('mb-2') ? '0 0 8px' : '8px 0 0'}`;
      s.style.setProperty('margin', '0', 'important');
    }
  }
}
/** Runs after a chart has settled: every chart spec's `act`. */
export function prep(host: Element) {
  // recharts sizes these by script; here they fill the chart, as they do on a page
  for (const w of host.querySelectorAll<HTMLElement>(
    '.recharts-responsive-container > div, .recharts-responsive-container .recharts-wrapper'
  ))
    w.style.width = '100%';
  // a caption only screen readers get is a hidden part, styled as it would be if it were shown
  for (const l of host.querySelectorAll<HTMLElement>(
    '.chart-label.is-sr-only'
  )) {
    l.classList.remove('is-sr-only');
    l.classList.add('has-text-weight-semibold');
    l.style.display = 'none';
  }
  // the gap under the caption belongs to it, so it goes when the caption does
  for (const l of host.querySelectorAll<HTMLElement>('.chart-label.mb-2')) {
    l.style.setProperty('margin-bottom', '0', 'important');
    l.style.paddingBottom = '8px';
  }
  for (const t of host.querySelectorAll('.chart-table'))
    (t.closest('.table-container') ?? t).setAttribute('data-kit-raw', '');
  for (const p of host.querySelectorAll('.chart-plot')) {
    if (p.querySelector('[data-kit-pin]')) continue;
    for (const s of p.querySelectorAll<SVGSVGElement>('svg'))
      if (!s.closest('.chart-tooltip') && !s.parentElement?.closest('svg')) {
        const c = redraw(s);
        liftText(c, '[data-kit-center]', 'center-label');
      }
  }
  tooltips(host);
  scales(host);
}
/** What every chart's own sets share. */
export const chart: Pick<
  KitSet,
  'width' | 'settle' | 'act' | 'text' | 'show' | 'slots' | 'expose' | 'code'
> = {
  expose: false,
  width: W,
  settle: 1500,
  act: prep,
  text: { label: '.chart-label' },
  show: {
    showLabel: { sel: '.chart-label', def: false },
    hasLegend: '.chart-legend',
  },
  slots: { legend: '.chart-legend' },
  /** The legend comes from the series or the data, and a chart opens its tooltip by itself. */
  code: (_v, p) => ({ tooltipProps: undefined, ...p.none('legend') }),
};
/** A chart whose legend is a color scale, and one with no legend. */
export const scaled = {
  ...chart,
  show: { ...chart.show, hasLegend: '.chart-legend-box' },
  slots: { legend: '.chart-legend-box' },
};
export const bare = {
  ...chart,
  show: { showLabel: chart.show!.showLabel },
  slots: undefined,
};
/** An instance stands for a chart only when it draws the same data. */
export const same = (...ds: unknown[]) => {
  const k = ds.map(d => JSON.stringify(d));
  return (p: any) => k.includes(JSON.stringify(p.data));
};
/** Props that open the tooltip on one category. */
export const open = (on: boolean, i = 2) =>
  on ? { tooltipProps: { defaultIndex: i, active: true } } : {};
export const hovered = (p: any) => ({
  state: p.tooltipProps?.active ? 'hovered' : 'default',
});
