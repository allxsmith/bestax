// What each drawn part looks like in every ready-made theme: the browser shows
// the same elements under each theme's stylesheet, and this puts the colors next
// to the stock ones. 24 looks: every theme in light, then dark.
export const LOOKS = 24;
const colorOf = v =>
  typeof v === 'string' && v[0] === '~' ? v.slice(1).split('|')[0] : null;
const isColor = v =>
  v && typeof v === 'object' && 'l' in v && 'd' in v && 'role' in v;

/** Adds `th`, the 24 colors, to each color of a zipped tree. `raw` is the stock tree in light, `looks` the 24 raw trees. */
export function thread(z, raw, looks, note, path = '') {
  if (!z || typeof z !== 'object') return;
  if (isColor(z)) {
    z.th = looks.map(t => colorOf(t) ?? '-');
    return;
  }
  if (Array.isArray(z)) {
    if (path.endsWith('.g') && Array.isArray(z[0])) return runs(z, looks);
    if (path.endsWith('.fx') && z.every(f => f.t)) return layers(z, looks);
    looks.forEach((t, i) => {
      if (Array.isArray(t) && t.length !== z.length)
        note('parts', path, i, `${z.length} -> ${t.length}`);
    });
    z.forEach((x, i) =>
      thread(
        x,
        raw?.[i],
        looks.map(t =>
          Array.isArray(t) && t.length === z.length ? t[i] : undefined
        ),
        note,
        path + (path.endsWith('.kids') ? `[${x?.n ?? i}]` : '')
      )
    );
    return;
  }
  if (z.k) {
    // a part: what is not a color
    looks.forEach((t, i) => {
      if (t && t.k !== z.k)
        note('kind', path, i, `${z.k} ${z.n ?? ''} -> ${t.k} ${t.n ?? ''}`);
    });
    z.thg = {
      r: looks.map(t => (t ? (t.r ?? 0) : null)),
      bw: looks.map(t => (t ? (t.bw ?? null) : null)),
      st: looks.map(t => t?.st ?? null),
      fx: looks.map(t => t?.fx ?? null),
      ol: looks.map(t => t?.ol ?? null),
      bg: looks.map(t => t?.bg ?? null),
    };
    if (raw?.order) {
      const L = JSON.parse(raw.order.slice(1)).flat(),
        all = looks.map(t =>
          t?.order ? JSON.parse(t.order.slice(1)).flat() : []
        );
      z.thd = {};
      L.forEach((h, i) => {
        if (!h) return;
        const k = h.slice(0, 7),
          v = all.map(a =>
            a.length === L.length && a[i] ? a[i].slice(0, 7) + 'ff' : '-'
          ),
          was = z.thd[k];
        if (!was) z.thd[k] = v;
        else if (was.join() !== v.join())
          note('ink', path, 0, `${k} is two colors: ${was[0]} and ${v[0]}`);
      });
    }
  }
  for (const k of Object.keys(z))
    if (!/^th/.test(k) && z[k] && typeof z[k] === 'object')
      thread(
        z[k],
        raw?.[k],
        looks.map(t => t?.[k]),
        note,
        `${path}.${k}`
      );
}
/** A theme can stack another number of shadows. A layer that stock does not have is added to it, see-through and without a size. */
function layers(z, looks) {
  const has = i => looks.map(t => (t ? t[i] : null)),
    all = looks.every(Boolean),
    n = z.length,
    most = all ? Math.max(...looks.map(t => t.length)) : n;
  for (let i = 0; i < most; i++) {
    const of = has(i);
    z[i] ??= {
      t: 'D',
      x: 0,
      y: 0,
      b: 0,
      s: 0,
      more: 1,
      c: { l: CLEAR, d: CLEAR, role: 'shadow', more: 1 },
    };
    if (z[i].c)
      z[i].c.th = of.map(f =>
        f === null ? '-' : f ? (colorOf(f.c) ?? '-') : CLEAR
      );
    z[i].thn = Object.fromEntries(
      ['x', 'y', 'b', 's'].map(k => [
        k,
        of.map(f => (f === null ? null : (f?.[k] ?? 0))),
      ])
    );
  }
}
const CLEAR = '#00000000';
/** Runs of text can join or part when two colors get equal, so they are matched letter by letter. */
function runs(g, looks) {
  let at = 0;
  for (const [len, s] of g) {
    const of = t => {
      let i = 0;
      for (const q of t ?? []) {
        i += q[0];
        if (i > at) return q[1];
      }
      return null;
    };
    const mine = looks.map(of);
    for (const k of ['c', 'dc'])
      if (isColor(s[k])) s[k].th = mine.map(q => colorOf(q?.[k]) ?? '-');
    s.thf = mine.map(q =>
      q ? [q.w, q.ls ?? 0, q.d ?? '', q.dc ? 1 : 0].join('/') : '-'
    );
    at += len;
  }
}

/** Collects, per variable, the looks it is asked to have. More than one means the stock colors hid that two things differ. */
export class Seen {
  constructor() {
    this.colors = {};
    this.shapes = {};
    this.notes = {};
    this.where = '';
  }
  color(name, c, n) {
    let th = c.th ?? n?.thd?.[c.l.slice(0, 7)];
    if (!th) {
      (this.notes['no looks for ' + name] ??= []).push(this.where);
      return;
    }
    if (c.l.endsWith('01') && c.d.endsWith('01'))
      th = th.map(h => (h === '-' ? h : h.slice(0, 7) + '01'));
    const k = th.join(),
      o = ((this.colors[name] ??= {
        l: c.l,
        d: c.d,
        role: c.role,
        looks: {},
      }).looks[k] ??= { n: 0, at: [] });
    o.n++;
    const at = `${this.where} ${n?.n ?? ''}`;
    if (o.at.length < 3 && !o.at.includes(at)) o.at.push(at);
  }
  shape(n) {
    // one drawn part's radius, line, shadow and outline, when a theme changes them
    const t = n.thg;
    if (!t) return;
    const geo = {
      r: [n.r ?? 0, t.r],
      w: [n.st ? n.st.w : 0, t.st.map(s => (s ? s.w : 0))],
      fx: [fxs(n.fx), t.fx.map(fxs)],
      ol: [n.ol ? [n.ol.w, n.ol.o] : 0, t.ol.map(o => (o ? [o.w, o.o] : 0))],
      bg: [n.bg ? 1 : 0, t.bg.map(b => (b ? 1 : 0))],
    };
    for (const [k, [stock, looks]] of Object.entries(geo)) {
      const s = JSON.stringify(stock),
        v = looks.map(x => JSON.stringify(x));
      if (v.every(x => x === s)) continue;
      const key = s + ' > ' + v.join(' '),
        o = ((this.shapes[k] ??= {})[key] ??= { n: 0, at: [] });
      o.n++;
      const at = `${this.where} ${n.n}`;
      if (o.at.length < 3 && !o.at.includes(at)) o.at.push(at);
    }
  }
  note(kind, path, i, what) {
    const k = `${kind} ${what}`;
    const a = (this.notes[k] ??= []);
    if (a.length < 4) a.push(`look ${i} ${this.where}${path}`);
  }
  json() {
    return {
      colors: Object.fromEntries(
        Object.entries(this.colors).map(([n, o]) => [
          n,
          {
            ...o,
            looks: Object.entries(o.looks)
              .sort((a, b) => b[1].n - a[1].n)
              .map(([k, v]) => ({ k, ...v })),
          },
        ])
      ),
      shapes: this.shapes,
      notes: this.notes,
    };
  }
}
const fxs = a => (a ?? []).map(f => [f.t, f.x ?? 0, f.y ?? 0, f.b, f.s ?? 0]);
export const each = (n, f) => {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) {
    for (const x of n) each(x, f);
    return;
  }
  if (n.k) f(n);
  for (const k of ['kids', 'sl', 'alt', 'lines'])
    if (n[k]) each(k === 'sl' ? Object.values(n[k]) : n[k], f);
};
