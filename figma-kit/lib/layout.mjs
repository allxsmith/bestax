// Turns the walked tree (light and dark zipped) into the node tree runtime/build.js draws:
// auto layout inferred from geometry, sizing from CSS, colors as variable names.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT } from './css.mjs';
import { Sizes } from './sizes.mjs';
import { fits, join24, looks, pack, shared, unpack } from './themes.mjs';

const near = (a, b, e = 0.8) => Math.abs(a - b) <= e;
const r2 = v => Math.round(v * 100) / 100;

// ---------- zip light and dark ----------
export function zip(a, b, warn) {
  if (typeof a === 'string') {
    if (a[0] === '~') {
      const [l, role, hue] = a.slice(1).split('|');
      const d =
        typeof b === 'string' && b[0] === '~' ? b.slice(1).split('|')[0] : l;
      return { l, d, role, hue };
    }
    return a;
  }
  if (Array.isArray(a)) {
    if (!Array.isArray(b) || a.length !== b.length) {
      warn(
        'light and dark trees differ; dark colors of one part copied from light'
      );
      return a.map(x => zip(x, x, warn));
    }
    return a.map((x, i) => zip(x, b[i], warn));
  }
  if (a && typeof a === 'object') {
    const o = {};
    for (const k of Object.keys(a))
      o[k] =
        k === 'svg'
          ? a[k]
          : zip(a[k], b?.[k] ?? (k === 'order' ? a[k] : undefined), warn);
    if (a.order && b?.order) {
      const L = JSON.parse(a.order.slice(1)).flat(),
        D = JSON.parse(b.order.slice(1)).flat();
      o.dark = {};
      if (L.length === D.length)
        L.forEach((h, i) => {
          if (h)
            o.dark[h.slice(0, 7)] ??= D[i] ? D[i].slice(0, 7) : h.slice(0, 7);
        });
      delete o.order;
    }
    return o;
  }
  return a;
}

// ---------- colors ----------
const tokens = JSON.parse(readFileSync(join(KIT, 'cache/tokens.json'), 'utf8'));
const full = h => (h.length === 7 ? h + 'ff' : h);
const SEM = new Map(),
  PRIM = new Map();
for (const v of tokens.vars) {
  if (v.c === 'Semantic') {
    const k = v.hex.map(full).join();
    if (!SEM.has(k)) SEM.set(k, []);
    SEM.get(k).push(v.n);
  }
  if (v.c === 'Primitives' && !v.n.includes('/on/')) {
    const k = full(v.v[0]);
    if (!PRIM.has(k)) PRIM.set(k, []);
    PRIM.get(k).push(v.n);
  }
}
const val = (n, i) =>
  full(tokens.vars.find(v => v.c === 'Semantic' && v.n === n)?.hex[i] ?? '#');
const PREF = {
  text: ['text/', 'link/text', 'code/', 'scheme/'],
  icon: ['text/', 'link/text', 'scheme/'],
  bg: ['scheme/', 'surface/', 'border/', 'text/'],
  grad: ['scheme/', 'surface/'],
  border: ['border/', 'scheme/', 'surface/', 'text/'],
  shadow: ['shadow/'],
};
const LOOK = looks(),
  SHARED = shared(),
  FIXED = /^Color(Input|Picker|Swatch|ModeS)/; // these show a color somebody picked
const AVOID = [
  'text/label',
  'text/strong',
  'surface/body',
  'surface/arrow',
  'surface/loading',
  'code/pre',
  'surface/skeleton',
];
export class Colors {
  constructor(component) {
    this.comp = component;
    this.file = join(KIT, 'registry', component + '.vars.json');
    this.own = existsSync(this.file)
      ? JSON.parse(readFileSync(this.file, 'utf8'))
      : [];
    this.used = new Map();
    this.ctx = {};
    this.list = [];
    this.sizes = new Sizes(component);
  }
  /** index into the payload's variable table, or null for fully transparent */
  ref(c, node) {
    if (!c) return null;
    const l = full(c.l),
      d = full(c.d);
    if (
      l.endsWith('00') &&
      d.endsWith('00') &&
      !(c.more && c.th?.some(h => !/00$|^-$/.test(h)))
    )
      return null;
    return this.named(this.match(l, d, c, node));
  }
  /** The index of a variable in the payload's list. */
  named(name) {
    if (!this.used.has(name)) {
      this.used.set(name, this.list.length);
      this.list.push(name);
    }
    return this.used.get(name);
  }
  /** What the color is in each theme, or null when nobody saw it. A spec that wrote the stock color into a style tells nothing either. */
  seen(l, d, c, node) {
    let th = c.th ?? node?.thd?.[c.l.slice(0, 7)];
    if (!th || th.every(h => h === '-')) return null;
    if (/01$/.test(l) && /01$/.test(d))
      th = th.map(h => (h === '-' ? h : h.slice(0, 7) + '01'));
    return !FIXED.test(this.comp) &&
      th.every((h, i) => h === '-' || h === (i < 12 ? l : d))
      ? null
      : th;
  }
  /** A variable several components have, from registry/shared.json or made up of two tokens. */
  common(l, d, n, th, al, ad, role) {
    if (!this.own.some(x => x.n === n))
      this.own.push({
        k: l + d + 'shared',
        n,
        l,
        d,
        al,
        ad,
        role,
        ...(th ? { th: pack(th) } : {}),
      });
    else if (th) this.own.find(x => x.n === n).th = pack(th);
    return 'Semantic|' + n;
  }
  match(l, d, c, node) {
    const th = this.seen(l, d, c, node);
    const hue = c.hue || this.ctx.hue || '';
    const g = hue === 'text' ? 'text-color' : hue;
    let cand = c.one
      ? [...SEM]
          .filter(([k]) => k.split(',')[c.one === 'l' ? 0 : 1] === l)
          .flatMap(x => x[1])
      : (SEM.get(l + ',' + d) ?? []).filter(n => fits(th, LOOK[n])); // a part seen in one scheme only
    const sh =
      !cand.length &&
      SHARED.find(
        x =>
          full(x.l) === l && full(x.d) === d && (!th || fits(th, unpack(x.th)))
      );
    if (sh) {
      const { th: t, ...o } = sh;
      if (!this.own.some(x => x.n === sh.n))
        this.own.push({ k: l + d + 'shared', ...o, th: t });
      return 'Semantic|' + sh.n;
    }
    if (!cand.length && this.docs) cand = SEM.get(l + ',' + d) ?? []; // some looks of a documentation frame are another moment's
    if (cand.length) {
      const score = n => {
        let s = 0;
        if (g && n.startsWith(g + '/')) s -= 50;
        const p = (PREF[c.role] ?? []).findIndex(x => n.startsWith(x));
        s += p < 0 ? 20 : p;
        if (AVOID.includes(n)) s += n === 'surface/arrow' ? 60 : 15;
        if (
          /^(primary|link|info|success|warning|danger)\//.test(n) &&
          !n.startsWith(g + '/')
        )
          s += 8;
        return s;
      };
      return 'Semantic|' + [...cand].sort((a, b) => score(a) - score(b))[0];
    }
    // has-text-<color>: the base color on light, the lighter on-scheme one on dark. One shared variable per color.
    const tc = ['primary', 'link', 'info', 'success', 'warning', 'danger'].find(
      h =>
        val(h + '/base', 0) === l &&
        val(h + '/on-scheme', 1) === d &&
        fits(th, both(h))
    );
    if (tc)
      return this.common(
        l,
        d,
        tc + '/text-color',
        both(tc),
        PRIM.get(l)?.find(x => x.startsWith(tc + '/')) ?? null,
        PRIM.get(d)?.find(x => x.startsWith(tc + '/')) ?? null,
        'text'
      );
    // a grey that is the same in light and dark is one shared variable, like has-text-grey
    const grey =
      l === d &&
      (!th || th.every(h => h === '-' || h === l)) &&
      /^(text|icon)$/.test(c.role) &&
      !c.hue &&
      PRIM.get(l)?.find(x => /^(grey|text)\//.test(x));
    if (grey)
      return this.common(
        l,
        d,
        'text-color/' + grey.replace('/', '-'),
        Array(24).fill(l),
        grey,
        grey,
        'text'
      );
    const key = l + d + c.role;
    const mine = x => x.k === key && fits(th, x.th && unpack(x.th));
    const lent = this.lent(this.from).find(mine);
    if (lent) return 'Semantic|' + lent.n;
    let o =
      this.own.find(mine) ??
      (this.docs ? this.own.find(x => x.k === key) : null);
    if (o && this.docs) {
      if (th && !o.th) o.th = pack(th);
      return 'Semantic|' + o.n;
    }
    if (o) {
      if (th) o.th = pack(join24(o.th && unpack(o.th), th));
      return 'Semantic|' + o.n;
    }
    const st =
      this.ctx.state && this.ctx.state !== 'default'
        ? '-' + this.ctx.state
        : '';
    const part = (node?.n ?? '').replace(/[^\w-]/g, '').toLowerCase();
    const role =
      {
        text: 'text',
        icon: 'icon',
        bg: 'background',
        border: 'border',
        shadow: 'shadow',
        grad: 'gradient',
      }[c.role] ?? c.role;
    const comp = this.comp.toLowerCase();
    let base = `component/${comp}/${hue || 'default'}${st}-${role}`;
    if (this.own.some(x => x.n === base))
      base = `component/${comp}/${hue || 'default'}${st}-${part || 'part'}-${role}`;
    let n = base,
      i = 2;
    while (this.own.some(x => x.n === n)) n = `${base}-${i++}`;
    const al = h => {
      const p = PRIM.get(h);
      return p
        ? (p.find(x => hue && x.startsWith(hue + '/')) ??
            p.find(x => /^(grey|text)\//.test(x)) ??
            (hue ? null : p[0]))
        : null;
    };
    o = {
      k: key,
      n,
      l,
      d,
      al: al(l),
      ad: al(d),
      role: c.role,
      ...(th ? { th: pack(th) } : {}),
    };
    this.own.push(o);
    return 'Semantic|' + n;
  }
  /** The colors of a component used inside this one, by set name, so its instances keep its own variables. */
  lent(set) {
    if (!set) return [];
    return ((this.lends ??= {})[set] ??= (() => {
      const dir = join(KIT, 'registry');
      const f = readdirSync(dir).find(
        x =>
          x.endsWith('.set.json') &&
          set in (JSON.parse(readFileSync(join(dir, x), 'utf8')).sets ?? {})
      );
      const v = f && join(dir, f.replace('.set.json', '.vars.json'));
      return v && v !== this.file && existsSync(v)
        ? JSON.parse(readFileSync(v, 'utf8'))
        : [];
    })());
  }
  save() {
    writeFileSync(this.file, JSON.stringify(this.own, null, 1));
    this.sizes.save();
  }
}

const both = h =>
  LOOK[h + '/base'] && [
    ...LOOK[h + '/base'].slice(0, 12),
    ...LOOK[h + '/on-scheme'].slice(12),
  ];

// ---------- text styles ----------
const WN = {
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'Semi Bold',
  700: 'Bold',
  800: 'Extra Bold',
  900: 'Black',
};
const styleFor = (f, w, s, lh) =>
  tokens.text.find(
    t =>
      t.fam === f &&
      t.st === WN[w] &&
      near(t.size, s, 0.05) &&
      near(t.lh, (lh / s) * 100, 0.6)
  )?.n;

// ---------- layout ----------
const gone = n => !n;
const even = (a, b) => (a < 0 ? [0, b + a] : b < 0 ? [a + b, 0] : [a, b]); // letters taller than their line stick out on both sides; the box keeps its size
const end = (k, d) => (d === 'H' ? k.x + k.w : k.y + k.h);
const st = (k, d) => (d === 'H' ? k.x : k.y);
const inline = n => /^inline/.test(n.css?.display ?? '');
/** The columns of a grid as written: true for one that shares the room. */
const tracks = t =>
  (t ?? '')
    .replace(/repeat\((\d+), ((?:[^()]|\([^()]*\))+)\)/g, (_, n, x) =>
      Array(+n).fill(x).join(' ')
    )
    .match(/(?:[^\s()]|\([^()]*\))+/g)
    ?.map(x => /fr\b/.test(x)) ?? [];
const plain = n =>
  n.bg === undefined &&
  !n.gr &&
  !n.st &&
  !n.fx &&
  !n.ol &&
  !n.o &&
  !n.over &&
  !n.img &&
  !n.r &&
  !n.rot;

function needs(n, axis, cap) {
  // the size its content asks for
  if (n.k !== 'f' || !n.kids?.length) return axis === 'H' ? n.w : n.h;
  const fl = n.kids.filter(k => !k.abs);
  if (!fl.length) return axis === 'H' ? n.w : n.h;
  const d = axis === 'H' ? 'H' : 'V';
  const row =
    fl.length > 1 &&
    near(
      fl[0].y + fl[0].h / 2,
      fl[1].y + fl[1].h / 2,
      Math.max(fl[0].h, fl[1].h) / 2
    );
  const pad =
    axis === 'H'
      ? n.pd[1] + n.pd[3] + (n.bw?.[1] ?? 0) + (n.bw?.[3] ?? 0)
      : n.pd[0] + n.pd[2] + (n.bw?.[0] ?? 0) + (n.bw?.[2] ?? 0);
  if ((axis === 'H') === row)
    return (
      pad +
      Math.max(...fl.map(k => end(k, d))) -
      Math.min(...fl.map(k => st(k, d)))
    );
  return (
    pad +
    Math.max(
      ...fl.map(k =>
        cap && axis === 'H'
          ? Math.min(needs(k, axis, cap), k.w)
          : needs(k, axis)
      )
    )
  ); // a button's icon reaches into its padding
}

/** How tall a frame is when it hugs: less than it is where a least height or a stretched row holds it open. */
function tall(n) {
  const fl = n.kids?.filter(k => !k.abs) ?? [];
  if (n.k !== 'f' || !fl.length) return n.h;
  const pad = n.pd[0] + n.pd[2] + (n.bw?.[0] ?? 0) + (n.bw?.[2] ?? 0),
    room = n.h - pad;
  const top = Math.min(...fl.map(k => k.y));
  return (
    pad +
    Math.max(
      ...fl.map(
        k =>
          k.y -
          top +
          (near(k.h, room, 1) && k.au?.height === 'auto' ? tall(k) : k.h)
      )
    )
  );
}

/** Figma draws a text in whole pixels: how much taller a stack of them gets. */
const rounds = n => {
  const t = n.kids?.filter(k => !k.abs) ?? [];
  return t.length > 1 && t[1].y > t[0].y + 1
    ? t
        .map(k =>
          k.k === 'f' && plain(k) && k.kids?.length === 1 ? k.kids[0] : k
        )
        .filter(k => k.k === 't')
        .reduce((a, k) => a + Math.ceil(k.h - 0.01) - k.h, 0)
    : 0;
};

/** The same for a drawn layer with all that is in it. */
const grown = (o, fill) => {
  if (fill && o.sv === 'L') o = { ...o, sv: 'H' };
  if (o.k === 't') return o.T || o.sv !== 'H' ? 0 : Math.ceil(o.h - 0.01) - o.h;
  if (o.k !== 'f' || o.sv !== 'H' || !o.L || o.L.w) return 0;
  const q = o.kids.filter(k => !k.A);
  return o.L.d === 'V'
    ? q.reduce((a, k) => a + grown(k), 0)
    : Math.max(
        0,
        ...q.map(
          k =>
            grown(k, fill !== undefined && fill) -
            Math.max(0, o.h - o.L.p[0] - o.L.p[2] - k.h)
        )
      );
};

/** `fluid` is a pattern, which designers put into a page of their own: at another width its parts share the room, its lines wrap and its boxes grow.
 * What CSS lets shrink fills the row, up to its own width (`mw`), and the widest has no such limit. Figma takes the room from the widest first, as caps do.
 * `mh` is the least height of a box that its content does not fill. */
/** About how narrow a drawn layer gets before something in it runs over. */
const floor = o => {
  const long = t => Math.max(...t.split(/\s+/).map(q => q.length)),
    sum = a => a.reduce((x, y) => x + y, 0);
  if (!o || o.A || /^(g|i|v)$/.test(o.k))
    return !o || o.A || o.sh === 'L' ? 0 : o.w;
  if (o.sh === 'F') return o.w;
  if (o.k === 't')
    return o.sh === 'H'
      ? o.w
      : o.tr
        ? 24
        : Math.min(o.w, long(o.t) * o.g[0][1].s * 0.6);
  if (o.k === 'k') {
    if (o.sh !== 'L') return o.w;
    const sl = Object.values(o.sl ?? {}),
      words = Object.values(o.tx ?? {}).filter(Boolean);
    return Math.min(
      o.w,
      sl.length
        ? Math.max(...sl.map(q => floor(q) + o.w - q.w))
        : words.length && /(Title|Paragraph|Span|Strong)$/.test(o.set)
          ? Math.max(...words.map(long)) *
            (o.h > 30 && o.h < 60 && !/Paragraph/.test(o.set) ? 20 : 9.5)
          : 48
    );
  }
  if (!o.L) return o.sh === 'L' ? 0 : o.w;
  const q = o.kids.filter(k => !k.A && k.n !== 'spacer'),
    pad = o.L.p[1] + o.L.p[3];
  if (!q.length) return pad;
  return Math.min(
    o.sh === 'L' ? o.w : Infinity,
    pad +
      (o.L.d === 'H' && !o.L.w
        ? sum(q.map(floor)) +
          o.L.g * (q.length - 1) * (o.L.m !== 'SPACE_BETWEEN')
        : Math.max(...q.map(floor)))
  );
};

/** The padding at the left and right of what Figma draws for a part. */
const inset = k => {
  if (k.k === 'k')
    return (
      (/(Table|DataTable)\/(Header)?Cell/.test(k.set)
        ? k.v.isNarrow === 'true'
          ? 16
          : 24
        : k.set === 'Elements/Notification'
          ? k.v.hasDelete === 'true'
            ? 72
            : 48
          : /^Elements\/Button\/|\/Segment$/.test(k.set)
            ? ({ small: 24, medium: 40, large: 48 }[k.v.size] ?? 32)
            : 0) +
      (k.set === 'Elements/Box'
        ? inset(Object.values(k.sl ?? {})[0] ?? { k: 'g' })
        : 0) +
      (k.dp ? k.dp[1] + k.dp[3] : 0)
    );
  return k.L
    ? k.L.p[1] +
        k.L.p[3] +
        (k.st && !k.L.ns
          ? Array.isArray(k.st.w)
            ? k.st.w[1] + k.st.w[3]
            : 2 * k.st.w
          : 0)
    : 0;
};
/** Figma gives each filling part of a row its own padding first and shares the rest. A plain column around a padded part keeps the shares equal.
 *  In a table, and for a few pixels, the part with the widest content goes without a limit and the others keep theirs. */
const level = o => {
  const all = o.kids.filter(k => !k.A),
    q = all.filter(k => k.sh === 'L');
  if (
    q.length < 2 ||
    q.some(k => k.n === 'spacer') ||
    o.w -
      o.L.p[1] -
      o.L.p[3] -
      o.L.g * (all.length - 1) -
      all.reduce((a, k) => a + k.w, 0) >
      2
  )
    return;
  const pads = q.map(inset),
    most = Math.max(...q.map((k, i) => k.w - pads[i]));
  if (q.every((k, i) => k.mw || k.w - pads[i] > most - 0.6)) return;
  const say = (k, t) =>
    process.env.KIT_LOW && console.log('LEVEL', o.n, r2(o.w), k.n, k.w, t);
  if (
    Math.max(...pads) - Math.min(...pads) > 12 &&
    !q.some(k => /^(t[dh]|(Header)?Cell)$/.test(k.n))
  ) {
    q.forEach((k, i) => {
      if (pads[i] < 1) return;
      const box =
          k.k === 'k'
            ? Object.values(k.sl ?? {}).find(s => near(s.h, k.h, 1))
            : k,
        w = {
          k: 'f',
          n: 'column',
          sh: 'L',
          sv: k.sv,
          w: k.w,
          h: k.h,
          ...(k.mw ? { mw: k.mw } : {}),
          ...(k.mn ? { mn: k.mn } : {}),
          L: { d: 'V', g: 0, p: [0, 0, 0, 0], m: 'MIN', c: 'MIN' },
          kids: [k],
        };
      delete k.mw;
      delete k.mn;
      if (k.sv === 'L' && box && asks(box) > k.h - 1.5) k.sv = 'H';
      o.kids[o.kids.indexOf(k)] = w;
      say(k, 'in a column, ' + k.sv);
    });
    return;
  }
  if (q.some(k => k.n === 'empty')) return;
  q.forEach((k, i) => {
    const top = k.w - pads[i] > most - 0.6,
      had = k.mw;
    if (top && k.mw && near(k.mw, k.w, 1.5)) delete k.mw;
    else if (!top && !k.mw) k.mw = r2(k.w);
    if (had !== k.mw) say(k, `${had} -> ${k.mw}`);
  });
};

/** How tall a drawn box is by what is in it. */
const asks = k =>
  k.sv !== 'L' || k.k !== 'f' || !k.L
    ? k.h
    : k.L.p[0] +
      k.L.p[2] +
      (k.st && !k.L.ns
        ? Array.isArray(k.st.w)
          ? k.st.w[0] + k.st.w[2]
          : 2 * k.st.w
        : 0) +
      (k.L.d === 'H'
        ? Math.max(0, ...k.kids.filter(q => !q.A).map(asks))
        : k.kids.filter(q => !q.A).reduce((a, q) => a + asks(q), 0) +
          k.L.g * Math.max(0, k.kids.filter(q => !q.A).length - 1));

/** `screen` is a template's page: there a part keeps a height its content would not give it, also where a single word broke in two. */
export function makeLayout({
  colors,
  warn,
  icons,
  deps,
  images,
  screen,
  fluid,
}) {
  const col = (c, n) => colors.ref(c, n);
  function refs(n, o) {
    if (n.mk?.length) o.mk = n.mk;
    if (n.mode) o.mode = n.mode;
    if (n.tm) o.tm = n.tm;
    if (n.alt) o.alt = draw(n.alt, o.sh, o.sv);
  }
  function deco(n, o) {
    if (n.bg) {
      const c = col(n.bg, n);
      if (c !== null) o.bg = c;
    }
    const clear = c => c.l.endsWith('00') && c.d.endsWith('00'); // a see-through stop has its neighbour's color: Figma would fade to white
    if (n.gr)
      o.gr = n.gr.map(g => ({
        a: g.ang,
        s: g.stops.map(([p, c], i) => {
          if (!clear(c)) return [p, col(c, n)];
          const by = g.stops
            .map((q, j) => [Math.abs(j - i), q[1]])
            .filter(q => !clear(q[1]))
            .sort((a, b) => a[0] - b[0])[0]?.[1];
          if (!by) return [p, -1];
          const l = by.l.slice(0, 7) + '00',
            d = by.d.slice(0, 7) + '00';
          return [
            p,
            l === d
              ? l
              : col(
                  { ...by, l: l.slice(0, 7) + '01', d: d.slice(0, 7) + '01' },
                  n
                ),
          ]; /* a clear color gets no variable, this one does */
        }),
      }));
    if (n.st && n.st.w.some(Boolean)) {
      const c = col(n.st.c, n);
      if (c !== null)
        o.st = {
          c,
          w: n.st.w.every(x => x === n.st.w[0])
            ? r2(n.st.w[0])
            : n.st.w.map(r2),
          ...(n.st.d ? { d: n.st.d } : {}),
        };
    }
    if (n.st2) {
      const c = col(n.st2.c, n);
      if (c !== null) o.st2 = { c, w: n.st2.w.map(r2) };
    }
    if (n.r) o.r = n.r;
    if (n.o) o.o = n.o;
    if (n.cl) o.cl = 1;
    if (screen && n.fx && n.st && n.st.w.every(v => v > 0 && v === n.st.w[0]))
      for (const x of n.fx)
        if (x.t === 'I' && x.s > 0 && !x.b && !x.in) {
          x.s += n.st.w[0];
          x.in = 1;
        } // a ring inside a border starts where the border ends
    const g = colors.docs ? null : n.thg,
      S = colors.sizes,
      v = {};
    if (colors.docs && n.fx) n.fx = n.fx.filter(f => !f.more);
    const tie = (k, i) => {
      if (i !== undefined) v[k] = i;
    };
    const solid = n.bg || n.gr,
      outer = !solid && n.fx?.find(f => f.more);
    if (outer) {
      const f = n.fx[0];
      if (f.c?.th && f.thn) {
        f.c.th = f.c.th.map((h, i) =>
          outer.c.th[i] === '#00000000' ? h : outer.c.th[i]
        );
        f.thn.s = f.thn.s.map((s, i) => Math.max(s ?? 0, outer.thn.s[i] ?? 0));
      }
      n.fx = n.fx.filter(f => !f.more);
    } // without a fill a ring is a line, and one line shows the outer ring
    if (n.fx) {
      const f = n.fx
        .map(x =>
          x.t === 'B'
            ? { t: 'B', b: r2(x.b) }
            : {
                t: x.t,
                x: r2(x.x),
                y: r2(x.y),
                b: r2(x.b),
                s: r2(x.s),
                c: col(x.c, n),
                ...layer(x, n),
              }
        )
        .filter(x => x.c !== null);
      if (f.length) {
        const sh = colors.list;
        const dflt =
          f.length === 2 &&
          sh[f[0].c] === 'Semantic|shadow/ambient' &&
          sh[f[1].c] === 'Semantic|shadow/edge' &&
          f[0].y === 8 &&
          f[0].b === 16;
        if (dflt) o.fxs = 'Shadow/default';
        else o.fx = f;
      }
    }
    function layer(x, n) {
      const [f, e] = n.fx;
      if (n.fx.length === 2 && f.y === 8 && f.b === 16 && e.s === 1) return {};
      /* the shadow style has them */ const ring = !x.x && !x.y && !x.b,
        q = Object.entries(colors.docs ? {} : (x.thn ?? {}))
          .map(([k, t]) => [
            k,
            S.of(ring ? 'ring' : 'shadow', x[k] ?? 0, t, n.n),
          ])
          .filter(q => q[1] >= 0);
      return q.length ? { tv: Object.fromEntries(q) } : {};
    }
    if (g && !images?.template) {
      if (o.r !== undefined || g.r.some(x => x))
        tie('r', S.four('radius', n.r ?? 0, g.r, n.n));
      if (o.st)
        tie(
          'w',
          S.four(
            'line',
            n.st.w,
            g.st.map(s => (s ? s.w : null)),
            n.n
          )
        );
      else if (!n.st && g.st[11]?.w.some(Boolean) && !colors.from) {
        o.st = { c: edge(g.st, n), w: 0 };
        tie(
          'w',
          S.four(
            'line',
            0,
            g.st.map(s => (s ? s.w : 0)),
            n.n
          )
        );
      }
    }
    function edge(st, n) {
      const at = i => st[i]?.c?.slice(1).split('|')[0];
      const t =
        ['border/border', 'text/text', 'text/text-strong'].find(
          t => LOOK[t][11] === at(11) && LOOK[t][23] === at(23)
        ) ?? 'border/border';
      return n.T ? null : colors.named('Semantic|' + t);
    }
    if (n.ol) {
      const c = col(n.ol.c, n);
      if (c !== null) {
        o.ol = { w: n.ol.w, o: n.ol.o, c };
        if (g) {
          const w = S.of(
              'line',
              n.ol.w,
              g.ol.map(q => (q ? q.w : null)),
              n.n
            ),
            s = S.of(
              'ring',
              n.ol.w + n.ol.o,
              g.ol.map(q => (q ? q.w + q.o : null)),
              n.n
            );
          if (w >= 0 || s >= 0) o.ol.tv = [w ?? -1, s ?? -1];
        }
      }
      // build.js draws this outline as a shadow under the gap's. A shadow is not hollow as an outline is, so a see-through gap needs the page's color under it
      const at =
        o.ol && o.fx && (n.bg || n.gr)
          ? o.fx.findIndex(
              (f, i) =>
                f.t === 'D' &&
                !f.b &&
                f.s > 0 &&
                f.s >= n.ol.o - 0.5 &&
                !/ff$/.test(n.fx[i]?.c?.l ?? 'ff')
            )
          : -1;
      if (at >= 0)
        o.fx.splice(at + 1, 0, {
          t: 'D',
          x: 0,
          y: 0,
          b: 0,
          s: n.ol.o,
          c: colors.named('Semantic|surface/body'),
        });
    }
    if (Object.keys(v).length) o.tv = v;
    if (n.over) o.over = n.over;
    if (n.img) {
      o.img = n.img;
      images.add(n.img);
    }
    if (n.fitimg) o.fit = n.fitimg;
  }
  function text(n, sh) {
    if (
      sh === 'H' &&
      ((n.T.ln > 1 && (screen || !n.abs)) ||
        (screen && n.tw && n.w - n.tw > 1.5 && n.T.al !== 'L'))
    )
      sh = 'F'; // wrapped text keeps its width, and so does a centered one in a wider box
    if (screen && n.T.tr && sh === 'H') sh = 'F'; // cut off where the browser cuts it
    if (screen && n.T.bal && sh === 'F' && (n.tw ?? n.w) < n.w + 2)
      n = { ...n, w: (n.tw ?? n.w) + 2 }; // lines of even length: as wide as the longest
    const t = n.T;
    const g = t.g.map(([len, s]) => {
      const lh = t.lh;
      const sty = !s.nt && styleFor(s.f, s.w, s.s, lh);
      const c = col(s.c, n);
      return [
        len,
        {
          f: s.f,
          w: s.w,
          s: r2(s.s),
          ...(s.nt ? { nt: 1 } : {}),
          c: c === null ? -1 : c,
          ...(sty ? { y: sty } : {}),
          ...(s.i ? { i: 1 } : {}),
          ...(s.d ? { d: s.d } : {}),
          ...(s.uo ? { uo: s.uo } : {}),
          ...(s.dc && col(s.dc, n) !== null ? { dc: col(s.dc, n) } : {}),
          ...(s.ls ? { ls: s.ls } : {}),
          ...(s.tc ? { tc: s.tc } : {}),
        },
      ];
    });
    const o = {
      k: 't',
      n: n.n,
      sh,
      sv: 'H',
      w: r2(n.w),
      h: r2(n.h),
      t: t.t,
      g,
      ...(t.in ? { in: t.in } : {}),
      lh: r2(screen && g.length > 1 && t.ln < 2 && n.h > t.lh + 1 ? n.h : t.lh),
      al: t.al,
      ...(t.tr
        ? { tr: t.ln }
        : fluid && t.cl && sh === 'L' && n.w - (n.tw ?? n.w) > 8
          ? { tr: 1 }
          : {}),
    };
    const fx = (t.fx ?? [])
      .map(x => ({
        t: 'D',
        x: r2(x.x),
        y: r2(x.y),
        b: r2(x.b),
        s: 0,
        c: col(x.c, n),
      }))
      .filter(x => x.c !== null);
    if (fx.length) o.fx = fx;
    refs(n, o);
    return o;
  }
  const absPos = (n, P) => ({ x: r2(n.x - P.x), y: r2(n.y - P.y) });
  /** One row that CSS lets wrap, with room to spare: it wraps in Figma when it gets narrower. Not a slot: what goes in there often fits to the pixel, and would wrap by accident. */
  function mayWrap(n, flow, bw) {
    if (n.kw)
      return {
        g: parseFloat(n.css.columnGap) || 0,
        cg: parseFloat(n.css.rowGap) || 0,
      };
    const gx = flow.slice(1).map((k, i) => k.x - flow[i].x - flow[i].w),
      hs = flow.map(k => k.h),
      e = flow[flow.length - 1],
      room = n.w - bw[1] - bw[3] - n.pd[1] - n.pd[3] - (e.x + e.w - flow[0].x);
    const free = flow.every(
      k =>
        !(parseFloat(k.css?.flexGrow) > 0) &&
        k.au?.['margin-left'] !== 'auto' &&
        k.au?.['margin-right'] !== 'auto'
    );
    if (
      fluid &&
      flow.length > 1 &&
      free &&
      flow.every(k => k.k !== 't' || k.T.ln < 2) &&
      ((n.tight && room > 2) ||
        (/space-between/.test(n.css.justifyContent ?? '') &&
          room > -0.5 &&
          Math.min(...gx) > (parseFloat(n.css.columnGap) || 0) + 3))
    )
      return {
        g: n.tight ? Math.min(...gx) : parseFloat(n.css.columnGap) || 0,
        cg: parseFloat(n.css.rowGap) || 0,
      };
    return flow.length > 1 &&
      free &&
      Math.max(...gx) - Math.min(...gx) < 1 &&
      Math.max(...hs) - Math.min(...hs) < 1 &&
      room > Math.max(4, n.w * 0.03)
      ? { g: gx[0], cg: parseFloat(n.css.rowGap) || 0 }
      : null;
  }
  function constraint(n, P) {
    if (n.pin) return n.pin;
    const ax = (a, b, s, z, lo, hi) => {
      const c = n[s] + n[z] / 2 - (P[s] + P[z] / 2);
      const l = n[s] - P[s],
        r = P[s] + P[z] - n[s] - n[z];
      if (!screen && n.k === 'k' && s === 'x' && n.w > 40) {
        if (n.w > P.w + 2 && /%/.test(n.au?.width ?? '')) return 'SCALE';
        /* an event over several days, not a menu under its button */ if (
          l >= 0 &&
          r >= 0 &&
          l + r < P.w * 0.05
        )
          return 'STRETCH';
      }
      if (
        near(n[z], P[z], 2.2) ||
        (a && b && a !== 'auto' && b !== 'auto' && n.au?.[lo] === 'auto')
      )
        return 'STRETCH';
      if (Math.abs(c) < 1) return 'CENTER';
      if (a && a !== 'auto' && (!b || b === 'auto')) return 'MIN';
      if (b && b !== 'auto' && (!a || a === 'auto')) return 'MAX';
      return r < l ? 'MAX' : 'MIN';
    };
    return [
      ax(n.au?.left, n.au?.right, 'x', 'w', 'width'),
      ax(n.au?.top, n.au?.bottom, 'y', 'h', 'height'),
    ];
  }
  /** Draws `n` with the sizing its parent gave it. */
  function draw(n, sh, sv) {
    if (fluid && n.sc) {
      fluid = 0;
      try {
        return draw(n, sh, sv);
      } finally {
        fluid = 1;
      }
    } // a picture of a phone keeps its size
    if (n.k === 't') return text(n, sh);
    if (
      n.k === 'f' &&
      sv === 'H' &&
      n.h > 1 &&
      !n.cl &&
      !/auto|scroll|hidden|clip/.test(n.css?.overflowY ?? '') &&
      !/^table/.test(n.css?.display ?? '') &&
      n.kids?.some(
        k =>
          !k.abs &&
          (k.k === 'f' || k.k === 'k') &&
          (k.y + k.h > n.y + n.h + 0.6 || k.y < n.y - 0.6) &&
          (!screen ||
            (n.kids.length === 1 &&
              k.y > n.y - 0.6 &&
              k.y + k.h < n.y + n.h + 2.5))
      )
    )
      sv =
        'F'; /* a part with a negative margin reaches out of it, such as a tab over the line below */
    const base = {
      ...(n.sc ? { sc: n.sc } : {}),
      k: n.k,
      n: n.n,
      sh,
      sv,
      w: r2(Math.max(n.w, 0.01)),
      h: r2(Math.max(n.h, 0.01)),
    };
    refs(n, base);
    if (n.rot) base.rot = n.rot;
    if (n.k === 'i') {
      icons.add(n.i);
      return { ...base, i: n.i, c: col(n.c, n), sh: 'F', sv: 'F' };
    }
    if (n.k === 'v') {
      const o = {
        ...base,
        svg: n.svg,
        sh: fluid && sh === 'L' ? 'L' : 'F',
        sv: 'F',
      };
      if (n.rnd) o.r = n.rnd;
      if (n.fit) o.fit = n.fit;
      if (n.o) o.o = n.o;
      if (n.ink) {
        const c = col(n.ink, n);
        if (c === null) return null;
        o.ink = c;
      } else if (n.inks?.length) {
        o.inks = n.inks.map(([h, role]) => [
          h,
          role,
          col({ l: h, d: n.dark?.[h] ?? h, role, hue: n.hue }, n),
        ]);
      }
      return o;
    }
    if (n.k === 'k') {
      deps.add(n.set);
      for (const i of Object.values(n.sw)) icons.add(i);
      const o = { ...base, set: n.set, v: n.v, tx: n.tx, vis: n.sh, sw: n.sw };
      if (n.op !== undefined) o.o = n.op;
      if (n.cl) o.cl = 1;
      if (n.bm) o.bm = n.bm;
      if (n.nb) o.nb = 1;
      if (n.nl) o.nl = 1;
      if (n.hb) o.hb = 1;
      if (n.dp) o.dp = n.dp;
      if (n.mid) o.mid = 1;
      if (n.fx)
        o.fx = n.fx
          .map(x => ({
            t: x.t,
            x: r2(x.x),
            y: r2(x.y),
            b: r2(x.b),
            s: r2(x.s),
            c: col(x.c, n),
          }))
          .filter(x => x.c !== null);
      if (n.se) o.se = n.se;
      if (n.sz && o.sv === 'H') o.sv = 'F';
      if (n.rad) o.r = n.rad;
      if (n.no) o.no = n.no;
      if (n.ts && Object.keys(n.ts).length) o.ts = n.ts;
      colors.from = n.set;
      const oc = Object.entries(n.ovc ?? {})
        .map(([k, c]) => [k, col(c, n)])
        .filter(x =>
          x[1] === null ? screen && /^@(bg|line)$/.test(x[0]) : x[1] >= 0
        );
      if (oc.length) o.oc = oc;
      colors.from = null;
      const sl = Object.entries(n.sl ?? {});
      if (sl.length)
        o.sl = Object.fromEntries(
          sl.map(([k, w]) => {
            w.inSlot = 1;
            const [sv, mh] = rise(
                w,
                screen && w.k === 'f' && Math.abs(tall(w) - w.h) > 1 ? 'F' : 'H'
              ),
              t = draw(w, w.shrink ? 'H' : 'L', sv);
            if (mh && t?.sv === 'H') t.mh = mh;
            if (
              fluid &&
              t?.k === 'f' &&
              t.sv === 'F' &&
              t.L &&
              !w.end &&
              t.kids.some(c => !c.A) &&
              near(asks({ ...t, sv: 'L' }), t.h, 0.6)
            )
              t.sv = 'H';
            if (w.end && t) t.end = 1;
            if (screen && t) {
              t.sx = r2(w.x - n.x);
              if (t.k === 'f' && t.sh !== 'H' && t.kids?.length) {
                const q = t.kids.filter(c => !c.A),
                  s = q.map(c => c.w);
                if (
                  !t.L ||
                  !q.length ||
                  Math.abs(
                    t.L.p[1] +
                      t.L.p[3] +
                      (t.L.d === 'H'
                        ? s.reduce((a, b) => a + b, t.L.g * (s.length - 1))
                        : Math.max(...s)) -
                      t.w
                  ) > 1.5
                )
                  t.fw = 1;
              }
            }
            /* as wide as the page makes it, not its parts */ return [k, t];
          })
        );
      return o;
    }
    if (n.k === 'g') {
      const o = { ...base, sh: sh === 'H' ? 'F' : sh, sv: 'F' };
      deco(n, o);
      return o;
    }
    return frame(n, base);
  }
  function synth(kids, name, dir) {
    const x = Math.min(...kids.map(k => k.x)),
      y = Math.min(...kids.map(k => k.y));
    return {
      k: 'f',
      n: name,
      x,
      y,
      w: Math.max(...kids.map(k => k.x + k.w)) - x,
      h: Math.max(...kids.map(k => k.y + k.h)) - y,
      css: { display: dir === 'H' ? 'flex' : 'block' },
      au: { width: 'auto', height: 'auto' },
      pd: [0, 0, 0, 0],
      bw: [0, 0, 0, 0],
      kids,
      synth: 1,
    };
  }
  /** CSS paint order: negative z, then static boxes, then positioned ones, then positive z. */
  const rank = k => {
    const z = k.z ?? 0;
    return z < 0
      ? -1
      : z > 0
        ? 1 + z
        : k.abs || (k.css?.position && k.css.position !== 'static')
          ? 1
          : 0;
  };
  const over = (a, b) =>
    Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) *
    Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  /** A row wider than its box by its negative margins (Bulma's columns) is as wide as the box: its parts give up that much of their padding. */
  function inset(k, a, b) {
    a = Math.max(0, a);
    b = Math.max(0, b);
    if (a + b < 0.8 || k.k !== 'f' || !plain(k) || k.cl || k.w - a - b < 1)
      return k;
    const cut = (q, l, r) => ({
      ...q,
      x: q.x + l,
      w: q.w - l - r,
      au: {
        ...q.au,
        ...(/px$/.test(q.au?.width ?? '') ? { width: q.w - l - r + 'px' } : {}),
      },
    });
    if (k.pd[3] > a - 0.5 && k.pd[1] > b - 0.5)
      return {
        ...cut(k, a, b),
        pd: [
          k.pd[0],
          Math.max(0, k.pd[1] - b),
          k.pd[2],
          Math.max(0, k.pd[3] - a),
        ],
      };
    if (fluid && k.kids.some(q => !q.abs)) {
      const in1 = q => q.x > k.x + a - 0.5 && q.x + q.w < k.x + k.w - b + 0.5,
        kids = k.kids.map(q =>
          q.abs || in1(q)
            ? q
            : inset(q, k.x + a - q.x, q.x + q.w - k.x - k.w + b)
        );
      if (kids.every(q => q.abs || in1(q))) return { ...cut(k, a, b), kids };
    }
    if (
      !k.kids.length ||
      !k.kids.every(
        q =>
          q.k === 'f' &&
          !q.abs &&
          plain(q) &&
          !q.cl &&
          !q.alt &&
          q.pd[3] > a - 0.5 &&
          q.pd[1] > b - 0.5
      )
    )
      return k;
    return {
      ...cut(k, a, b),
      kids: k.kids.map(q => ({
        ...cut(q, a, b),
        pd: [
          q.pd[0],
          Math.max(0, q.pd[1] - b),
          q.pd[2],
          Math.max(0, q.pd[3] - a),
        ],
      })),
    };
  }
  /** Columns kept apart by their paddings get a gap, so that equal ones stay equal when they fill the row. */
  function gutters(f) {
    if (
      f.length < 2 ||
      !f.every(k => k.k === 'f' && plain(k) && !k.cl && !k.alt)
    )
      return f;
    const q = f.slice(1).map((k, i) => f[i].pd[1] + k.pd[3]);
    if (
      q[0] < 1 ||
      q.some(
        (v, i) => !near(v, q[0], 0.5) || !near(f[i + 1].x, f[i].x + f[i].w, 0.5)
      ) ||
      f.some((k, i) => k.w - (i && k.pd[3]) - (i < f.length - 1 && k.pd[1]) < 1)
    )
      return f;
    return f.map((k, i) =>
      inset(k, i ? k.pd[3] : 0, i < f.length - 1 ? k.pd[1] : 0)
    );
  }
  /** The same for columns on more than one line, whose first ones all start at the left. */
  function lines(rs) {
    const f = rs[0],
      e = f.length - 1,
      v = f.slice(1).map((k, i) => f[i].pd?.[1] + k.pd?.[3]);
    if (
      !e ||
      !(v[0] > 1) ||
      v.some(q => !near(q, v[0], 0.5)) ||
      rs.some(
        r =>
          r.length > f.length ||
          r.some(
            (k, i) =>
              k.k !== 'f' ||
              !plain(k) ||
              k.cl ||
              k.alt ||
              !near(k.pd[1], f[i].pd[1], 0.5) ||
              !near(k.pd[3], f[i].pd[3], 0.5)
          )
      )
    )
      return null;
    const q = rs.map(r =>
      r.map((k, i) => inset(k, i ? k.pd[3] : 0, i < e ? k.pd[1] : 0))
    );
    return q.every((r, j) =>
      r.every((k, i) =>
        near(
          k.w,
          rs[j][i].w - (i && rs[j][i].pd[3]) - (i < e && rs[j][i].pd[1]),
          0.5
        )
      )
    )
      ? q
      : null;
  }
  /** A plain box around one part of its own size, such as a grid's cell, is that part. */
  function solo(k) {
    const c = k.kids?.[0];
    if (
      k.k !== 'f' ||
      k.kids.length !== 1 ||
      !plain(k) ||
      k.cl ||
      k.mode ||
      k.alt ||
      k.mk?.length ||
      c.abs ||
      c.rot ||
      !/[fk]/.test(c.k) ||
      !['x', 'y', 'w', 'h'].every(q => near(c[q], k[q], 0.5))
    )
      return k;
    const s = k.css ?? {};
    return solo({
      ...c,
      z: c.z ?? k.z,
      au: {
        ...k.au,
        height: /px$/.test(c.au?.height ?? '') ? c.au.height : 'auto',
        'min-height': c.au?.['min-height'],
      },
      css: {
        ...c.css,
        flexGrow: s.flexGrow,
        flexBasis: s.flexBasis,
        alignSelf: s.alignSelf,
        justifySelf: s.justifySelf,
      },
    });
  }
  const words = k =>
    k.k === 'k' &&
    /^(Elements\/(Title|SubTitle|Paragraph|Span|Strong|Emphasis|IconText|Link)|Form\/(Checkbox|Radio|Switch\/Solid))$/.test(
      k.set
    ) &&
    !/[CRJ]/.test(k.ts?.children?.al ?? '');
  const holds = k =>
    k.k === 'k' &&
    k.h > 60 &&
    Object.values(k.sl ?? {}).some(w => w.k === 'f' && w.h > k.h * 0.6); // a card, a box
  /** A box that is taller than what is in it hugs it with that least height. */
  const rise = (k, sv) =>
    fluid &&
    sv === 'F' &&
    k.k === 'f' &&
    /^(auto|100%)$/.test(k.au?.height ?? 'auto') &&
    k.kids?.some(q => !q.abs) &&
    tall(k) < k.h + 1
      ? ['H', r2(k.h)]
      : [sv];
  /** A plain box whose row hangs out of it by the same negative margins, such as a navbar's container, is as wide as the row. */
  function outset(k, P) {
    const fl = k.kids?.filter(q => !q.abs) ?? [];
    if (
      k.k !== 'f' ||
      fl.length < 2 ||
      !plain(k) ||
      k.cl ||
      fl.some((q, i) => i && q.x < fl[i - 1].x + fl[i - 1].w - 1)
    )
      return k;
    const l = Math.max(0, k.x - fl[0].x),
      e = fl[fl.length - 1],
      r = Math.max(0, e.x + e.w - k.x - k.w);
    if (l + r < 0.8 || k.x - l < P.x - 0.5 || k.x + k.w + r > P.x + P.w + 0.5)
      return k;
    return {
      ...k,
      x: k.x - l,
      w: k.w + l + r,
      au: {
        ...k.au,
        ...(/px$/.test(k.au?.width ?? '') ? { width: k.w + l + r + 'px' } : {}),
      },
    };
  }
  /** A navbar whose ends hang out of it by their negative margins is as wide as they are. */
  function hangs(k) {
    if (k.k !== 'k' || !/\/Navbar$/.test(k.set) || !k.sl) return k;
    const q = Object.values(k.sl).filter(w => w.w > 1);
    if (!q.length) return k;
    const l = Math.max(0, k.x - Math.min(...q.map(w => w.x))),
      r = Math.max(0, Math.max(...q.map(w => w.x + w.w)) - k.x - k.w);
    return l + r < 0.8 || l > 16 || r > 16
      ? k
      : { ...k, x: k.x - l, w: k.w + l + r, wide: 1 };
  }
  /** The letters of a link reach out of its line, and its line does not. */
  const tuck = n => {
    const k = n.kids?.[0],
      t = k?.kids?.[0],
      v = k ? n.y - k.y : 0;
    return n.k === 'f' &&
      n.kids.length === 1 &&
      v > 0.8 &&
      v < 2.5 &&
      k.k === 'f' &&
      !k.abs &&
      plain(k) &&
      k.css?.display === 'inline' &&
      k.kids.length === 1 &&
      t.k === 't' &&
      t.T.ln === 1 &&
      near(k.y + k.h - n.y - n.h, v, 0.6)
      ? {
          ...n,
          kids: [{ ...k, y: n.y, h: n.h, kids: [{ ...t, y: n.y, h: n.h }] }],
        }
      : n;
  };
  const lineBox = k => {
    const q = k.kids?.filter(c => !c.abs) ?? [];
    if (
      k.k !== 'f' ||
      !plain(k) ||
      k.cl ||
      k.mk?.length ||
      k.alt ||
      k.mode ||
      k.rot ||
      k.pd.some(Boolean) ||
      !q.some(c => c.k === 't' && c.T.ln === 1 && c.h > k.h + 1)
    )
      return k;
    const t = Math.min(k.y, ...q.map(c => c.y)),
      b = Math.max(k.y + k.h, ...q.map(c => c.y + c.h));
    return { ...k, y: t, h: b - t };
  };
  function frame(n, o) {
    n.kids.forEach((k, i) => {
      k.ord ??= i;
    });
    for (const k of n.kids)
      if (k.abs) {
        let above = 0,
          below = 0;
        for (const q of n.kids)
          if (!q.abs) {
            const a = over(k, q);
            if (rank(q) > rank(k) || (rank(q) === rank(k) && q.ord > k.ord))
              above += a;
            else below += a;
          }
        if (above > below) k.under = 1;
      }
    deco(n, o);
    const bw = n.bw ?? [0, 0, 0, 0];
    let flow = n.kids.filter(k => !k.abs),
      abs = n.kids.filter(k => k.abs);
    // optional icons laid over a control's padding move into its flow, so its text moves when they are switched off
    const field = k =>
      k?.k === 'f' && k.kids?.length === 1 && k.kids[0].k === 't';
    const inner =
      flow.length === 1 && flow[0].k === 'f'
        ? flow[0].kids?.filter(k => !k.abs)
        : null; // a select sits one box deeper than an input
    if (
      flow.length === 1 &&
      (field(flow[0]) || (inner?.length === 1 && field(inner[0])))
    ) {
      const W = field(flow[0]) ? null : flow[0],
        F = W ? inner[0] : flow[0],
        t = F.kids[0],
        fb = F.bw ?? [0, 0, 0, 0],
        base = r2(t.T.fs * 0.75);
      const over = abs.filter(
        k =>
          k.mk?.some(m => m.kind === 'show') &&
          k.y > F.y - 1 &&
          k.y + k.h < F.y + F.h + 1
      );
      const L = over.find(
          k => k.x < t.x && k.x + k.w <= F.x + F.pd[3] + fb[3] + 2
        ),
        R = over.find(k => k.x > t.x && k.x >= F.x + F.w - F.pd[1] - fb[1] - 2);
      if (L || R) {
        const box = (k, x, w) => ({
          k: 'f',
          n: k.n,
          x,
          y: k.y,
          w,
          h: k.h,
          css: {},
          au: { width: w + 'px', height: k.h + 'px' },
          pd: [0, 0, 0, 0],
          bw: [0, 0, 0, 0],
          mk: k.mk,
          kids: [{ ...k, mk: undefined, abs: 1, au: {} }],
        });
        const kids = [t];
        const pd = [...F.pd];
        const mid = F.y + F.h / 2;
        if (L) {
          const w = F.pd[3] + fb[3] - base;
          kids.unshift({ ...box(L, F.x + base, w), y: mid - L.h / 2 });
          pd[3] = base - fb[3];
        }
        if (R) {
          const w = F.pd[1] + fb[1] - base;
          kids.push({
            ...box(R, F.x + F.w - fb[1] - F.pd[1], w),
            y: mid - R.h / 2,
          });
          pd[1] = base - fb[1];
        }
        for (const k of kids)
          if (k !== t) {
            const h = Math.min(k.h, t.h);
            k.kids[0].y = mid - k.h / 2;
            k.y = mid - h / 2;
            k.h = h;
            k.au.height = h + 'px';
          }
        const made = {
          ...F,
          pd,
          kids,
          css: { ...F.css, display: 'flex', alignItems: 'center' },
        };
        flow = [
          W ? { ...W, kids: W.kids.map(k => (k === F ? made : k)) } : made,
        ];
        abs = abs.filter(k => k !== L && k !== R);
      }
    }
    // and so does a button before the last one, such as the one that clears a field: while it is off, the words have its room
    const words = k =>
      k?.k === 't' ||
      (k?.k === 'f' && k.kids?.length === 1 && k.kids[0].k === 't');
    if (
      !screen &&
      flow.length === 1 &&
      flow[0].k === 'f' &&
      words(flow[0].kids?.at(-1))
    ) {
      const F = flow[0],
        x = F.x + F.w - F.pd[1] - (F.bw?.[1] ?? 0),
        R = abs.find(
          k =>
            k.mk?.some(m => m.kind === 'show') &&
            near(k.x, x, 2) &&
            abs.some(
              q => q !== k && q.x > k.x + k.w - 2 && q.x + q.w < F.x + F.w + 1
            )
        );
      if (R) {
        const t = F.kids.at(-1),
          h = Math.min(R.h, t.h),
          y = t.y + t.h / 2 - h / 2;
        flow = [
          {
            ...F,
            pd: F.pd.map((v, i) => (i === 1 ? v - R.w : v)),
            css: { ...F.css, display: 'flex', alignItems: 'center' },
            kids: [
              ...F.kids,
              {
                k: 'f',
                n: R.n,
                x,
                y,
                w: R.w,
                h,
                css: {},
                au: { width: R.w + 'px', height: h + 'px' },
                pd: [0, 0, 0, 0],
                bw: [0, 0, 0, 0],
                mk: R.mk,
                kids: [{ ...R, mk: undefined, abs: 1, au: {} }],
              },
            ],
          },
        ];
        abs = abs.filter(k => k !== R);
      }
    }
    flow = flow
      .filter(k => k.w > 0.3 || k.h > 0.3)
      .filter(
        k =>
          !(
            k.k === 'f' &&
            !k.kids?.length &&
            plain(k) &&
            !k.mk?.length &&
            (k.w < 0.5 || k.h < 0.5)
          )
      );
    // a spec asks a box to fill one that hugs it. Figma can't do both, so the two become one: it grows with its words, and a wider copy is wider all the way
    if (
      o.sh === 'H' &&
      flow.length === 1 &&
      flow[0].k === 'f' &&
      flow[0].kf &&
      plain({ ...n, r: 0 }) &&
      !n.cl &&
      !n.mode &&
      !n.alt &&
      !flow[0].mode &&
      !flow[0].alt &&
      ['x', 'y', 'w', 'h'].every(d => near(flow[0][d], n[d], 0.6))
    ) {
      const { mk, kf, ...k } = flow[0];
      if (mk?.length) o.mk = [...(o.mk ?? []), ...mk];
      o.sv = k.au?.height === 'auto' ? 'H' : 'F';
      return frame({ ...k, n: n.n, kids: [...k.kids, ...abs] }, o);
    }
    // next to a part that can be switched off, a negative margin is a narrower box its content hangs out of
    if (n.kids.some(k => k.mk?.some(m => m.kind === 'show')))
      flow = flow.map(k => {
        const ml = Math.min(0, k.mg?.[3] ?? 0),
          mr = Math.min(0, k.mg?.[1] ?? 0);
        if (
          ml + mr > -0.5 ||
          k.w + ml + mr < 1 ||
          k.k !== 'f' ||
          !plain({ ...k, o: 0 })
        )
          return k;
        return {
          ...k,
          x: k.x - ml,
          w: k.w + ml + mr,
          mg: [0, 0, 0, 0],
          au: { ...k.au, width: k.w + ml + mr + 'px' },
          pd: [0, 0, 0, 0],
          kids: k.kids.map(q => ({ ...q, abs: 1, au: {} })),
        };
      });
    if (screen)
      flow = flow.map(k =>
        outset(
          inset(
            (k = hangs(k)),
            n.x + bw[3] + n.pd[3] - k.x,
            k.x + k.w - n.x - n.w + bw[1] + n.pd[1]
          ),
          n
        )
      );
    if (fluid) flow = flow.map(tuck);
    if (fluid && flow.length === 1) {
      flow = flow.map(lineBox);
      const k = flow[0];
      if (
        o.sh === 'L' &&
        n.n === 'li' &&
        k.k === 'f' &&
        !plain(k) &&
        (k.x < n.x - 2 || k.x + k.w > n.x + n.w + 2)
      ) {
        abs.push({ ...k, abs: 1, con: ['SCALE', 'MIN'] });
        flow = [];
      }
    } // a bar that runs on into the next cell grows with its own
    // a rotated part keeps its place inside an upright box
    flow = flow.map(k => {
      if (!k.rot || k.k === 'k') return k;
      const a = (k.rot * Math.PI) / 180,
        W = Math.abs(k.w * Math.cos(a)) + Math.abs(k.h * Math.sin(a)),
        H = Math.abs(k.w * Math.sin(a)) + Math.abs(k.h * Math.cos(a));
      const cx = k.x + k.w / 2,
        cy = k.y + k.h / 2;
      return {
        k: 'f',
        n: k.n + '-box',
        x: cx - W / 2,
        y: cy - H / 2,
        w: W,
        h: H,
        css: {},
        au: {},
        pd: [0, 0, 0, 0],
        kids: [{ ...k, abs: 1, au: {} }],
      };
    });
    // kids painted over one another come out of the flow, but not a row of parts pulled together by a negative margin, such as avatars
    const pulled = k =>
      /flex/.test(n.css?.display ?? '') &&
      (/column/.test(n.css.flexDirection ?? '') ? k.mg?.[0] : k.mg?.[3]) < -0.5;
    const keep = [];
    for (const k of flow) {
      const hit =
        !pulled(k) &&
        keep.find(
          q =>
            Math.min(q.x + q.w, k.x + k.w) - Math.max(q.x, k.x) >
              0.5 * Math.min(q.w, k.w) &&
            Math.min(q.y + q.h, k.y + k.h) - Math.max(q.y, k.y) >
              0.5 * Math.min(q.h, k.h)
        );
      if (hit) {
        if (k.w * k.h > hit.w * hit.h) {
          keep[keep.indexOf(hit)] = k;
          abs.push({ ...hit, abs: 1 });
          if (screen && k.T?.in)
            for (const q of [...keep])
              if (q !== k && over(q, k) > 0.5 * q.w * q.h) {
                keep.splice(keep.indexOf(q), 1);
                abs.push({ ...q, abs: 1 });
              } /* all that stands before a text's first line */
        } else abs.push({ ...k, abs: 1 });
      } else keep.push(k);
    }
    flow = keep;
    // the only part starts beside its box and ends somewhere else, by a negative margin or a moved strip: it stays at its own place
    if (screen && flow.length === 1) {
      const k = flow[0],
        L = n.x - k.x,
        R = k.x + k.w - n.x - n.w;
      if ((L > 0.8 && !near(L, R, 1.6)) || (n.y - k.y > 0.8 && k.h > n.h + 1)) {
        abs.push({ ...k, abs: 1 });
        flow = [];
      }
    }
    for (const k of n.keep ?? []) {
      if (k === 'least-width') {
        o.mn = r2(n.w);
        o.sh = 'H';
      }
      if (k === 'least-height') o.mh = r2(n.h);
    } // and it grows with what is in it
    if (!flow.length) {
      if (o.sh === 'H') o.sh = 'F';
      if (o.sv === 'H') o.sv = 'F';
      o.kids = kidsAbs(abs, n);
      return o;
    }
    // rows
    const ord = [...flow];
    const rows = [];
    for (const k of ord) {
      const R = rows.find(r => {
        const t = Math.min(...r.map(q => q.y)),
          b = Math.max(...r.map(q => q.y + q.h));
        return (
          Math.min(b, k.y + k.h) - Math.max(t, k.y) > 0.5 * Math.min(b - t, k.h)
        );
      });
      if (R) R.push(k);
      else rows.push([k]);
    }
    rows.forEach(r => r.sort((a, b) => a.x - b.x));
    rows.sort((a, b) => a[0].y - b[0].y);
    let dir,
      wrap = null;
    if (flow.length === 1) {
      dir =
        (screen && flow[0].y < n.y - 0.8) || (flow[0].kf && o.sh === 'H')
          ? 'V'
          : /* only across its direction can a box in Figma be as wide as its part, and the part as wide as the box */ (/flex/.test(
                n.css.display
              ) &&
                !/column/.test(n.css.flexDirection)) ||
              inline(n) ||
              (flow[0].k === 't' &&
                flow[0].T.ln === 1 &&
                n.css.display !== 'block')
            ? 'H'
            : 'V';
      if (n.kw && dir === 'H') wrap = mayWrap(n, flow, bw);
    } else if (rows.length === 1) {
      dir = 'H';
      flow = rows[0];
      if (
        (!screen ||
          (fluid &&
            !(
              /baseline/.test(n.css.alignItems ?? '') &&
              flow.some(k => !near(k.h, flow[0].h, 1))
            ))) &&
        n.css.flexWrap === 'wrap' &&
        o.sh !== 'H' &&
        o.sv === 'H' &&
        (n.n === 'chart-legend' ||
          n.kw ||
          fluid ||
          (!n.inSlot && !n.mk?.some(m => m.kind === 'slot')))
      )
        wrap = mayWrap(n, flow, bw);
    } else if (rows.every(r => r.length === 1)) {
      dir = 'V';
      flow = rows.map(r => r[0]);
    } else {
      const gx = rows.flatMap(r =>
          r.slice(1).map((k, i) => k.x - r[i].x - r[i].w)
        ),
        gy = rows
          .slice(1)
          .map(
            (r, i) =>
              Math.min(...r.map(k => k.y)) -
              Math.max(...rows[i].map(k => k.y + k.h))
          );
      const same = a => !a.length || Math.max(...a) - Math.min(...a) < 1;
      const heights = flow.map(k => k.h);
      if (
        same(gx) &&
        same(gy) &&
        (n.css.flexWrap === 'wrap' || !/flex|grid|table/.test(n.css.display)) &&
        Math.max(...heights) - Math.min(...heights) < 1 &&
        o.sh !== 'H'
      ) {
        dir = 'H';
        wrap = { g: gx[0] ?? 0, cg: gy[0] ?? 0 };
        flow = rows.flat();
      } else {
        dir = 'V';
        flow = rows.map(r =>
          r.length === 1
            ? r[0]
            : Object.assign(synth(r, 'row', 'H'), {
                cells: /grid/.test(n.css.display ?? ''),
                x: n.x + bw[3] + n.pd[3],
                w: n.w - bw[1] - bw[3] - n.pd[1] - n.pd[3],
                justify: n.css.justifyContent,
              })
        );
      }
    }
    if (fluid && wrap) {
      const e = lines(rows);
      if (e) {
        flow = e.flat();
        wrap = { ...wrap, g: wrap.g + rows[0][0].pd[1] + rows[0][1].pd[3] };
      }
    }
    if (fluid && dir === 'H' && !wrap && o.sh !== 'H') {
      flow = gutters(flow).map(solo);
      const z = flow[flow.length - 1],
        v = z.pd?.[1] ?? 0;
      if (
        flow.length > 1 &&
        z.k === 'f' &&
        plain(z) &&
        v > 0.8 &&
        z.w - v > 1 &&
        flow.some(k => k !== z && near(k.w, z.w - v, 1)) &&
        !flow.some(k => k !== z && near(k.w, z.w, 1))
      ) {
        flow = [...flow.slice(0, -1), inset(z, 0, v)];
        n = { ...n, pd: [n.pd[0], n.pd[1] + v, ...n.pd.slice(2)] };
      }
    }
    const H = dir === 'H';
    let hugM = (H ? o.sh : o.sv) === 'H';
    const hugC = (H ? o.sv : o.sh) === 'H';
    const S = H ? 'x' : 'y',
      Z = H ? 'w' : 'h',
      CS = H ? 'y' : 'x',
      CZ = H ? 'h' : 'w';
    const pM = H ? [n.pd[3], n.pd[1]] : [n.pd[0], n.pd[2]],
      pC = H ? [n.pd[0], n.pd[2]] : [n.pd[3], n.pd[1]];
    const bM = H ? [bw[3], bw[1]] : [bw[0], bw[2]],
      bC = H ? [bw[0], bw[2]] : [bw[3], bw[1]];
    const m0 = n[S] + bM[0] + pM[0],
      m1 = n[S] + n[Z] - bM[1] - pM[1],
      c0 = n[CS] + bC[0] + pC[0],
      c1 = n[CS] + n[CZ] - bC[1] - pC[1];
    const first = flow[0],
      last = flow[flow.length - 1];
    let lead = first[S] - m0,
      trail = m1 - last[S] - last[Z];
    if (wrap) {
      const xe = Math.max(...flow.map(k => k.x + k.w));
      trail = m1 - xe;
      lead = Math.min(...flow.map(k => k.x)) - m0;
    }
    // content that starts before its box by a negative margin is held at the other end, or at the middle
    const out =
      screen && !wrap && lead < -pM[0] - 0.8
        ? near(trail, 0, 1)
          ? 'MAX'
          : 'CENTER'
        : '';
    if (out && hugM) {
      if (H) o.sh = 'F';
      else o.sv = 'F';
      hugM = false;
    }
    if (
      fluid &&
      hugM &&
      !H &&
      !wrap &&
      lead > -0.5 &&
      trail > -0.5 &&
      lead + trail > 0.8
    ) {
      hugM = false;
      o.mh = r2(n.h);
    }
    const gaps = wrap
      ? []
      : flow.slice(1).map((k, i) => k[S] - flow[i][S] - flow[i][Z]);
    const jc = n.css.justifyContent ?? '';
    let m = 'MIN',
      g = wrap ? wrap.g : 0,
      pad = [pM[0], pM[1]];
    const extra = flow.map(() => 0),
      spacer = new Set();
    const autoBefore = i =>
      !hugM &&
      (flow[i].au?.[H ? 'margin-left' : 'margin-top'] === 'auto' ||
        flow[i - 1]?.au?.[H ? 'margin-right' : 'margin-bottom'] === 'auto');
    if (hugM) {
      pad =
        (!screen &&
          !H &&
          trail < -0.5 &&
          /auto|scroll/.test(
            n.css.overflowY ?? ''
          )) /* it scrolls in the browser */ ||
        o.mn
          ? [...pM]
          : even(pM[0] + lead, pM[1] + trail);
      if (/center/.test(jc)) m = 'CENTER';
      else if (/end|right/.test(jc)) m = 'MAX';
      else if (
        !screen &&
        H &&
        /space-between/.test(jc) &&
        flow.length > 1 &&
        flow.slice(1).every((k, i) => near(k[S], flow[i][S] + flow[i][Z]))
      )
        m =
          'SPACE_BETWEEN'; /* its ends stay at the ends when it fills a wider box */
    } else if (
      /space-between/.test(n.synth ? (n.justify ?? '') : jc) &&
      flow.length > 1 &&
      near(lead, 0) &&
      near(trail, 0)
    )
      m = 'SPACE_BETWEEN';
    else if (lead > 0.8 && near(lead, trail, 1.6)) m = 'CENTER';
    else if (lead > 0.8 && near(trail, 0)) m = 'MAX';
    else if (/center/.test(jc) && near(lead, trail, 1.6)) m = 'CENTER';
    else if (Math.abs(lead) > 0.4) pad[0] += lead;
    const side = fluid
      ? { right: 'MAX', end: 'MAX', center: 'CENTER' }[n.css.textAlign]
      : 0;
    if (
      side &&
      H &&
      !hugM &&
      m === 'MIN' &&
      flow.length === 1 &&
      near(lead, 0) &&
      near(trail, 0) &&
      !/flex|grid/.test(n.css.display ?? '') &&
      (first.k === 't' || inline(first))
    )
      m = side;
    if (out) {
      m = out;
      if (out === 'CENTER')
        pad = [Math.max(0, lead - trail), Math.max(0, trail - lead)];
    } else if (screen && !hugM && !wrap && trail < -0.8) {
      if (m === 'CENTER') pad[0] = Math.max(0, pad[0] + lead);
      pad[1] = Math.max(0, pad[1] + trail);
    }
    /* it runs over the padding at the end, or at both */ if (
      gaps.length &&
      m !== 'SPACE_BETWEEN'
    ) {
      const real = gaps.filter((_, i) => !autoBefore(i + 1));
      g = real.length ? Math.min(...real) : 0;
      if (Math.max(...(real.length ? real : [0])) - g < 0.8)
        g = real.length ? real.reduce((a, b) => a + b, 0) / real.length : 0;
      if (screen) g = Math.min(g, ...gaps); // an automatic margin with no room left
      gaps.forEach((v, i) => {
        if (autoBefore(i + 1) && !(screen && v < 2 * g + 1))
          spacer.add(i + 1); /* a spacer costs a gap on both sides */
        else if (
          fluid &&
          H &&
          v - g > 40 &&
          v > 2 * g + 1 &&
          !/grid|table/.test(n.css.display ?? '')
        )
          spacer.add(i + 1);
        else if (v - g > 0.8) extra[i + 1] = v - g;
      });
    }
    if (
      screen &&
      spacer.size &&
      !hugM &&
      lead > 0.8 &&
      first.au?.[H ? 'margin-left' : 'margin-top'] === 'auto'
    ) {
      spacer.add(0);
      if (m === 'MIN') pad[0] -= lead;
      m = 'MIN';
    }
    const ends =
      screen &&
      !hugM &&
      !wrap &&
      m === 'MIN' &&
      trail > 0.8 &&
      last.au?.[H ? 'margin-right' : 'margin-bottom'] === 'auto' &&
      spacer.has(flow.length - 1);
    if (
      screen &&
      !hugM &&
      !wrap &&
      !ends &&
      m === 'MIN' &&
      trail > 0.8 &&
      spacer.size
    )
      pad[1] += trail; // the spacer takes all the room there is, so the space after the last part has to be padding
    const twice = new Set(
      screen && spacer.size > 1
        ? [...spacer].filter(
            i =>
              i &&
              flow[i].au?.[H ? 'margin-left' : 'margin-top'] === 'auto' &&
              flow[i - 1].au?.[H ? 'margin-right' : 'margin-bottom'] === 'auto'
          )
        : []
    ); // two auto margins take two shares of the room
    if (fluid && H && !hugM && !wrap && !ends && !twice.size) {
      const take = i => {
          const k = flow[i],
            t = k.k === 'f' ? collapse(k) : k;
          return t.k === 't'
            ? t.T.al === 'L' && (t.T.cl || (!t.T.nw && !t.T.tr))
            : words(k) ||
                (k.k === 'f' && plain(k) && !k.cl && !k.alt && !k.mode);
        },
        more = (i, v) => {
          flow[i] = { ...flow[i], w: flow[i].w + v, take: 1 };
        };
      for (const i of [...spacer])
        if (i && take(i - 1) && gaps[i - 1] - g > 1) {
          more(i - 1, gaps[i - 1] - g);
          spacer.delete(i);
        }
      for (const i of [...spacer]) {
        const k = flow[i],
          v = i && gaps[i - 1] - g;
        if (
          i &&
          v > 1 &&
          k.k === 'f' &&
          plain(k) &&
          !k.cl &&
          !k.alt &&
          !k.mode &&
          k.kids.filter(q => !q.abs).length > 1 &&
          /flex/.test(k.css?.display ?? '') &&
          !/column/.test(k.css.flexDirection ?? '') &&
          collapse(k) === k
        ) {
          flow[i] = { ...k, x: k.x - v, w: k.w + v, take: 1 };
          spacer.delete(i);
        }
      }
      if (
        (m === 'SPACE_BETWEEN' ||
          (m === 'MIN' &&
            /space-between/.test(jc) &&
            trail < -0.5 &&
            near(lead, 0))) &&
        flow.length === 2 &&
        take(0) &&
        gaps[0] - (parseFloat(n.css.columnGap) || 0) > 1
      ) {
        g = parseFloat(n.css.columnGap) || 0;
        more(0, gaps[0] - g);
        m = 'MIN';
      }
      // a row at the end that CSS lets wrap gets a hair of room, or it would wrap at once
      flow.forEach((k, i) => {
        const t = flow[i - 1],
          q = k.kids?.filter(c => !c.abs) ?? [];
        if (
          t?.take &&
          t.w > 40 &&
          k.k === 'f' &&
          k.css?.flexWrap === 'wrap' &&
          q.length > 1 &&
          k.w > 160 &&
          q.every(c => near(c.y + c.h / 2, q[0].y + q[0].h / 2, 1))
        ) {
          flow[i - 1] = { ...t, w: t.w - 3 };
          flow[i] = {
            ...k,
            x: k.x - 3,
            w: k.w + 3,
            tight: 1,
            au: { ...k.au, width: '100%' },
          };
        }
      });
    }
    // cross axis
    let o1 = flow.map(k => k[CS] - c0),
      o2 = flow.map(k => c1 - k[CS] - k[CZ]);
    let cpad = [...pC];
    const covers =
      !screen &&
      H &&
      hugC &&
      o.st &&
      bw[2] > 0 &&
      /flex/.test(n.css.display ?? '') &&
      Math.min(...o1) > -0.1 &&
      Math.min(...o2) + pC[1] < -0.6; // a tab over the line below its row
    if (
      fluid &&
      H &&
      hugC &&
      Math.min(...o1) > -0.5 &&
      Math.min(...o2) > -0.5 &&
      Math.min(...o1) + Math.min(...o2) > 0.8
    )
      o.mh = r2(n.h);
    else if (hugC) {
      const a = Math.min(...o1),
        b = Math.min(...o2);
      cpad = even(pC[0] + a, pC[1] + b);
      o1 = o1.map(v => v - a);
      o2 = o2.map(v => v - b);
    }
    const was = flow.map((_, i) => near(o1[i], 0) && near(o2[i], 0));
    let hang = 0;
    if (screen && !hugC && !wrap) {
      const a = Math.max(-pC[0], Math.min(0, ...o1)),
        b = Math.max(-pC[1], Math.min(0, ...o2));
      if (a < -0.8 || b < -0.8) {
        hang = 1;
        cpad = [pC[0] + a, pC[1] + b];
        o1 = o1.map(v => v - a);
        o2 = o2.map(v => v - b);
      }
    }
    const cls = flow.map((_, i) =>
      near(o1[i], 0) && near(o2[i], 0)
        ? 'f'
        : near(o1[i], o2[i], 1.6)
          ? 'c'
          : near(o1[i], 0)
            ? 's'
            : near(o2[i], 0)
              ? 'e'
              : 'x'
    );
    if (
      fluid &&
      !H &&
      !hugC &&
      /flex/.test(n.css.display ?? '') &&
      /column/.test(n.css.flexDirection ?? '') &&
      /center/.test(n.css.alignItems ?? '')
    )
      flow.forEach((k, i) => {
        if (cls[i] === 'x' && near(o1[i], o2[i], Math.max(3, k.w * 0.03)))
          cls[i] = 'c';
      }); // words measured wider than they are
    if (
      screen &&
      !H &&
      !hugC &&
      flow.length === 1 &&
      cls[0] === 'e' &&
      flow[0].k === 't' &&
      flow[0].T.al === 'L' &&
      !/flex|grid/.test(n.css.display ?? '')
    )
      cls[0] = 'x'; // an indent, not the right side
    // a block with side margins fills what they leave
    const indent = new Set(
      H || hugC || wrap
        ? []
        : flow.filter(
            (k, i) =>
              (k.k === 'f' || (!screen && k.k === 'k' && k.wide)) &&
              k.au?.width === 'auto' &&
              !(
                screen &&
                k.au['margin-left'] === 'auto' &&
                k.au['margin-right'] === 'auto'
              ) &&
              /^(block|flex|grid|list-item|flow-root)$/.test(
                k.css?.display ?? ''
              ) &&
              k.mg &&
              (k.mg[1] > 0.4 || k.mg[3] > 0.4) &&
              near(o1[i], k.mg[3], 0.6) &&
              near(o2[i], k.mg[1], 0.6)
          )
    );
    if (hang && !H)
      flow.forEach((k, i) => {
        if (was[i]) indent.add(k);
      });
    flow.forEach((k, i) => {
      if (indent.has(k)) cls[i] = 'x';
    });
    let c = 'MIN';
    if (wrap) {
      c = /center/.test(n.css.alignItems ?? '')
        ? 'CENTER'
        : fluid && /end/.test(n.css.alignItems ?? '')
          ? 'MAX'
          : 'MIN';
      if (!hugC) cpad = [pC[0] + Math.min(...o1), pC[1]];
    } else if (
      H &&
      /baseline/.test(n.css.alignItems ?? '') &&
      cls.some(x => x !== 'c' && x !== 'f') &&
      flow.every(
        k => k.k === 't' || (k.kids && (!fluid || collapse(k).k === 't'))
      )
    )
      c = 'BASELINE';
    else if (
      cls.every(x => x === 'f') &&
      /flex/.test(n.css.display ?? '') &&
      /column/.test(n.css.flexDirection ?? '') !== H &&
      /center|end/.test(n.css.alignItems ?? '')
    )
      c = /center/.test(n.css.alignItems) ? 'CENTER' : 'MAX';
    else if (cls.every(x => x === 'f' || x === 'c') && cls.includes('c'))
      c = 'CENTER';
    else if (cls.every(x => x === 'f' || x === 'e') && cls.includes('e'))
      c = 'MAX';
    else if (
      !hugC &&
      cls.every(x => x === 'x') &&
      o1.every(v => near(v, o1[0])) &&
      (!indent.size ||
        (indent.size === flow.length && o2.every(v => near(v, o2[0]))))
    ) {
      cpad[0] += o1[0];
      if (indent.size) cpad[1] += o2[0];
      o1 = o1.map(() => 0);
      cls.fill('s');
    } else if (
      cls.every(x => 'fsx'.includes(x)) === false &&
      cls.filter(x => x === 'c').length > flow.length / 2
    )
      c = 'CENTER';
    if (
      side &&
      !H &&
      !hugC &&
      c === 'MIN' &&
      cls.every(x => x === 'f') &&
      flow.every(k => k.k !== 't' && inline(k)) &&
      !/flex|grid/.test(n.css.display ?? '')
    )
      c = side;
    if (covers) {
      o.sv = 'F';
      c = 'MIN';
    }
    const P = H
      ? [cpad[0], pad[1], cpad[1], pad[0]]
      : [pad[0], cpad[1], pad[1], cpad[0]];
    // Bulma takes the border out of a control's padding; count it back in when that lands on the spacing scale
    const scale = a =>
      a.filter(v => [4, 8, 12, 16, 24, 48].includes(r2(v))).length;
    const Q = P.map((v, i) => v + bw[i]);
    const ns = o.st && bw.some(Boolean) && scale(Q) > scale(P);
    o.L = {
      d: dir,
      g: r2(g),
      p: (ns || (!o.st && bw.some(Boolean)) ? Q : P).map(v =>
        r2(Math.max(0, v))
      ),
      m,
      c,
      ...(ns ? { ns: 1 } : {}),
      ...(wrap ? { w: 1, cg: r2(wrap.cg) } : {}),
    };
    const past = (k, R) =>
      k.kids?.some(q =>
        q.abs ? q.k === 'k' && q.x + q.w > R + 8 : past(q, R)
      );
    if (!screen && H && flow.slice(0, -1).some(k => past(k, k.x + k.w)))
      o.L.z = 1; // an event over several days lies on top of the days after its first
    if (
      !screen &&
      !H &&
      flow
        .slice(0, -1)
        .some(
          (k, i) =>
            k.fx &&
            k.css?.position === 'relative' &&
            flow[i + 1].css?.position === 'static' &&
            flow[i + 1].bg !== undefined &&
            near(k.y + k.h, flow[i + 1].y, 1)
        )
    )
      o.L.z = 1; // the head of a dialog throws its shadow on what comes after it
    // children sizing
    const cw = n.w - bw[1] - bw[3] - n.pd[1] - n.pd[3],
      ch = n.h - bw[0] - bw[2] - n.pd[0] - n.pd[2];
    const hugW = o.sh === 'H',
      hugH = o.sv === 'H';
    const grows = k =>
        parseFloat(k.css?.flexGrow) > 0 && /flex/.test(n.css.display),
      most = Math.max(...flow.filter(grows).map(k => k[Z])),
      roomy =
        screen &&
        !wrap &&
        m !== 'SPACE_BETWEEN' &&
        !spacer.size &&
        m1 - m0 - (last[S] + last[Z] - first[S]) > 1.5; // Figma gives growing parts equal shares of all there is
    const sides = k =>
        H
          ? (k.pd?.[1] ?? 0) + (k.pd?.[3] ?? 0)
          : (k.pd?.[0] ?? 0) + (k.pd?.[2] ?? 0),
      uneven = flow
        .filter(grows)
        .some((k, i, a) => Math.abs(sides(k) - sides(a[0])) > 1); // it shares out what their paddings leave
    let widest = null;
    if (hugW && !H)
      widest = [...flow].sort(
        (a, b) => !!a.kf - !!b.kf || needs(b, 'H') - needs(a, 'H')
      )[0];
    // cells of a grid or a table, and equal flex parts, share what a wider box gives them; in a table of uneven columns the last one takes it
    const disp = n.css.display ?? '',
      full =
        !screen &&
        H &&
        !hugW &&
        !wrap &&
        m === 'MIN' &&
        !spacer.size &&
        flow.length > 1 &&
        /^(grid|table-row)$/.test(disp) &&
        near(first[S], m0, 1.5) &&
        near(last[S] + last[Z], m1, 1.5),
      equal = full && flow.every(k => near(k[Z], first[Z], 1)),
      cols = full && !equal && disp === 'grid' ? tracks(n.au?.cols) : [],
      rest =
        n.au?.more && cols.length && cols.length < flow.length
          ? flow.slice(cols.length).forEach(() => cols.push(true))
          : 0,
      some =
        cols.length === flow.length &&
        flow
          .filter((k, i) => cols[i])
          .every((k, i, a) => near(k[Z], a[0][Z], 1));
    const shares = k =>
      full &&
      (k.k === 'f' || k.k === 'k') &&
      (equal ||
        (disp === 'table-row' && k === last) ||
        (some && cols[flow.indexOf(k)]));
    const size = k => {
        const [a, b] = sized(k);
        return [shares(k) || (k.kf && !H && !hugW) ? 'L' : a, b];
      },
      sized = k => {
        const aw = k.au?.width,
          ah =
            fluid &&
            k.au?.height === '100%' &&
            near(k.h, ch, 1) &&
            !Object.values(k.sl ?? {}).some(w => w.h > k.h + 2)
              ? 'auto'
              : k.au?.height;
        const grow =
          grows(k) && !(screen && (roomy || most - k[Z] > 1.5 || uneven));
        let sh, sv;
        const fullW = near(k.w, cw, 1),
          fullH = near(k.h, ch, 1);
        const kit = k.k === 'k';
        if (k.k === 't') {
          if (k.T.tr && k.T.ln === 1 && hugW) {
            k.T.tr = 0;
            return ['H', 'H'];
          }
          sh =
            k.T.ln > 1 || k.T.tr || k.fillw
              ? hugW
                ? 'F'
                : 'L'
              : !H && !hugW
                ? 'L'
                : 'H';
          if (k.T.ln > 1 && hugW) sh = 'F';
          if (
            screen &&
            k.T.ln === 1 &&
            !k.T.tr &&
            !k.T.cl &&
            !hugW &&
            k.w > cw + 0.8
          )
            sh = 'H';
          /* a word longer than its line runs over */ if (
            screen &&
            !H &&
            sh === 'L' &&
            k.T.ln === 1 &&
            k.T.al === 'L' &&
            c !== 'MIN' &&
            !k.T.tr &&
            !k.T.cl &&
            !k.fillw &&
            k.w < cw - 1.5
          )
            sh = 'H';
          /* its column centers it */ if (k.T.cl && sh === 'L') k.T.tr = 1;
          /* it would be cut, not wrapped, if the words were longer */ return [
            sh,
            'H',
          ];
        }
        if (
          screen &&
          H &&
          !grow &&
          !hugW &&
          aw === 'auto' &&
          (grows(k) || /^[1-9][\d.]*(px|%)$/.test(k.css?.flexBasis ?? '')) &&
          k.k === 'f'
        )
          sh = 'F'; /* a share of the row */
        else if (!H)
          sh =
            indent.has(k) && !hugW
              ? 'L'
              : !hugW && fullW && !(kit && inline(k))
                ? 'L'
                : hugW &&
                    fullW &&
                    (k !== widest ||
                      (!screen &&
                        /space-between/.test(k.css?.justifyContent ?? ''))) &&
                    !(
                      needs(k, 'H') > k.w * 0.97 &&
                      k.kids?.length === 1 &&
                      k.kids[0].k === 't'
                    )
                  ? 'L'
                  : aw === 'auto' || (aw === undefined && kit)
                    ? 'H'
                    : /fit-content|max-content/.test(aw ?? '')
                      ? 'H'
                      : 'F';
        else
          sh =
            grow && !hugW
              ? 'L'
              : flow.length === 1 && fullW && !hugW && !inline(k)
                ? 'L'
                : (aw === 'auto' || /fit-content|max-content/.test(aw ?? '')) &&
                    !/table-cell/.test(k.css?.display ?? '')
                  ? near(needs(k, 'H', !screen), k.w, 1.5) || kit
                    ? 'H'
                    : 'F'
                  : k.synth
                    ? 'H'
                    : 'F';
        const stretch =
          H &&
          !/start|end|center|baseline/.test(
            k.css?.alignSelf === 'auto'
              ? (n.css.alignItems ?? '')
              : (k.css?.alignSelf ?? '')
          ) &&
          /flex|grid|table/.test(n.css.display);
        if (H)
          sv =
            (ah === 'auto' || ah === undefined) &&
            stretch &&
            fullH &&
            (!hugH ||
              (fluid && (k.k === 'f' || holds(k))) ||
              needs(k, 'V') < k.h - 1)
              ? 'L'
              : ah === 'auto' || k.synth
                ? 'H'
                : 'F';
        else
          sv =
            grow && /column/.test(n.css.flexDirection ?? '') && !hugH
              ? 'L'
              : ah === 'auto' || (ah === undefined && kit) || k.synth
                ? 'H'
                : 'F';
        if (
          screen &&
          sh === 'H' &&
          ((wrap && /grid/.test(n.css.display)) ||
            ((n.cells || (H && /grid/.test(n.css.display ?? ''))) &&
              k.k === 'f'))
        )
          return ['F', sv]; // a cell of a grid is as wide as its column
        if (k.k === 'f' && !k.kids?.some(q => !q.abs)) {
          if (sh === 'H') sh = 'F';
          if (sv === 'H') sv = 'F';
        }
        if (
          screen &&
          sv === 'H' &&
          k.k === 'f' &&
          (Math.abs(tall(k) - k.h) > 1 ||
            rounds(k) > 0.9 ||
            k.kids.some(
              q => q.k === 't' && q.T.ln > 1 && !/\s/.test(q.T.t.trim())
            ))
        )
          sv = 'F';
        if (kit) {
          if (sh === 'F' && (aw === undefined || aw === 'auto')) sh = 'H';
          if (sv === 'F' && ah === 'auto') sv = 'H';
          if (k.wide && sh === 'H')
            sh =
              !screen &&
              !H &&
              !hugW &&
              c === 'CENTER' &&
              k.ts?.children?.al === 'C'
                ? 'L'
                : 'F'; /* a centered title may take the whole width, and wraps there */
        }
        return [sh, sv];
      };
    let tail = 0;
    const low = [],
      plan = fluid ? flow.map(size) : null,
      most1 = [],
      easy = new Set(),
      px = v => (/px$/.test(v ?? '') ? parseFloat(v) : 0);
    if (plan && !hugW) {
      const cell = H && (n.cells || /grid|table/.test(disp));
      const soft = flow.map(
        (k, i) =>
          !k.take &&
          !(
            k.k === 'f' &&
            !plain(k) &&
            ((/^(tag|button)$/.test(k.n) && k.w < 200) ||
              (H && k.w < 90 && /flex/.test(disp))) &&
            k.au?.width === 'auto' &&
            !grows(k) &&
            /flex/.test(k.css?.display ?? '')
          ) &&
          !/^[iv]$/.test(k.k) &&
          !k.rot &&
          !(px(k.au?.width) && !/^Form\//.test(k.set ?? '')) &&
          (plan[i][0] === 'F' ||
            (k.k === 'k' &&
              plan[i][0] === 'H' &&
              (/%$/.test(k.au?.width ?? '') ||
                (H && grows(k)) ||
                (cell &&
                  !/start|end|center/.test(
                    (k.css?.justifySelf ?? '') + (n.css.justifyItems ?? '')
                  )))))
      );
      flow.forEach((k, i) => {
        if (k.take) plan[i][0] = 'L';
      });
      const line = k => {
          const t = k.k === 'f' ? collapse(k) : k;
          return t.k === 't'
            ? t.T.al === 'L' && !t.T.nw && !t.T.tr && !t.T.cl && t.T.ln === 1
            : words(k);
        },
        says = k => {
          if (line(k)) return true;
          const q = k.kids?.filter(q => !q.abs) ?? [];
          if (
            k.k !== 'f' ||
            k.mk?.length ||
            k.cl ||
            k.alt ||
            k.mode ||
            !plain(k) ||
            !q.length ||
            px(k.au?.width)
          )
            return false;
          const z = q[q.length - 1],
            row = q.every(b => near(b.y + b.h / 2, z.y + z.h / 2, 2));
          return row
            ? q.length > 1 &&
                says(z) &&
                near(z.x + z.w, k.x + k.w, 1.5) &&
                !/center|end|between/.test(k.css?.justifyContent ?? '')
            : q.every(
                b =>
                  near(b.x, k.x, 0.8) &&
                  (says(b) || (b.k === 't' && b.T.al === 'L'))
              );
        };
      if (wrap)
        flow.forEach((k, i) => {
          if (plan[i][0] !== 'L' && k.w > (m1 - m0) * 0.5 && says(k)) {
            plan[i][0] = 'L';
            most1[i] = k.w;
          }
        });
      if (
        H &&
        !wrap &&
        !spacer.size &&
        m === 'MIN' &&
        !words(last) &&
        last.k === 'f' &&
        !cell &&
        !last.take &&
        /[FH]/.test(plan[flow.length - 1][0]) &&
        says(last) &&
        m1 - last.x - last.w > 4 &&
        flow.every((k, i) => (plan[i][0] !== 'L' && !soft[i]) || k === last)
      ) {
        flow[flow.length - 1] = {
          ...last,
          w: m1 - last.x,
          au: { ...last.au, width: 'auto' },
        };
        plan[flow.length - 1][0] = 'L';
        soft[flow.length - 1] = false;
      }
      if (
        H &&
        !wrap &&
        !spacer.size &&
        m === 'MIN' &&
        plan[flow.length - 1][0] === 'H' &&
        words(last) &&
        m1 - last.x - last.w > Math.max(4, last.w * 0.03) &&
        flow.every(
          (k, i) => (plan[i][0] !== 'L' && !soft[i]) || k.w < m1 - last.x
        )
      ) {
        plan[flow.length - 1][0] = 'L';
        soft.fill(false, flow.length - 1);
        flow.forEach((k, i) => {
          if (soft[i]) {
            plan[i][0] = 'L';
            most1[i] = k.w;
          }
        });
        soft.fill(false);
      }
      if (!H)
        flow.forEach((k, i) => {
          if (
            plan[i][0] === 'H' &&
            c === 'MIN' &&
            /[fs]/.test(cls[i]) &&
            says(k) &&
            k.w < cw - 1
          ) {
            plan[i][0] = 'L';
            if (k.kids && collapse(k) === k) flow[i] = { ...k, w: c1 - k.x };
            return;
          }
          const top = px(k.au?.['max-width']);
          if (
            cls[i] === 'f' &&
            !inline(k) &&
            !px(k.au?.width) &&
            k.k !== 'i' &&
            k.k !== 'v'
          )
            plan[i][0] = 'L';
          if (k.w > cw + 0.5) return;
          if (k.k === 'v' && k.w > 240 && k.w > cw * 0.9 && k.w > k.h * 1.2)
            plan[i][0] = 'L';
          if (
            soft[i] ||
            (top &&
              plan[i][0] === 'H' &&
              k.k === 'f' &&
              near(k.w, top, 1) &&
              !inline(k))
          ) {
            plan[i][0] = 'L';
            most1[i] = k.w;
          } else if (top && plan[i][0] === 'L' && k.k !== 't')
            most1[i] = Math.max(top, k.w);
        });
      else if (!wrap && soft.some(Boolean) && last.x + last.w < m1 + 0.5) {
        const free =
            m1 - last.x - last.w > 1.5 ||
            m !== 'MIN' ||
            first.x - m0 - pad[0] + pM[0] > 1.5,
          room = [...spacer].map(
            i => (i ? gaps[i - 1] : lead) - g * (i ? 2 : 1)
          ),
          cap = room.length ? Math.min(...room) : Infinity,
          mine = flow.map(
            (k, i) => (soft[i] && k.w <= cap + 0.5) || plan[i][0] === 'L'
          ),
          top = Math.max(...flow.filter((_, i) => mine[i]).map(k => k.w));
        flow.forEach((k, i) => {
          if (!mine[i]) return;
          if ((soft[i] && (free || room.length)) || k.w < top - 1)
            most1[i] = k.w;
          plan[i][0] = 'L';
        });
      }
      if (
        H &&
        cell &&
        m === 'MIN' &&
        !wrap &&
        !spacer.size &&
        flow.every((k, i) => soft[i] && near(k.w, first.w, 1))
      ) {
        const j = (m1 - last.x - last.w) / (last.w + g);
        if (j > 0.9 && Math.abs(j - Math.round(j)) < 0.02) {
          tail = Math.round(j);
          most1.length = 0;
        }
      }
    }
    const cells = (v, i) => {
      const w = plan && H && plan[i][0] === 'L' && !most1[i] ? flow[i].w : 0,
        j = w && v / (w + g);
      return j > 0.9 && Math.abs(j - Math.round(j)) < 0.02
        ? Array.from({ length: Math.round(j) }, () => ({
            k: 'f',
            n: 'empty',
            sh: 'L',
            sv: 'F',
            w: r2(w),
            h: 1,
            kids: [],
          }))
        : [];
    };
    flow.forEach((_, i) => {
      if (
        plan &&
        H &&
        extra[i] &&
        plan[i][0] === 'L' &&
        !most1[i] &&
        !cells(extra[i], i).length
      )
        most1[i] = flow[i].w;
    });
    o.kids = [];
    // one line of text that may wrap: it fills what is left of a box with a set width, so that longer words wrap as in the browser
    const wraps = (t, i) =>
      (!screen || fluid) &&
      !(plan && plan[i][0] === 'L') &&
      H &&
      !hugW &&
      !wrap &&
      !spacer.size &&
      t.k === 't' &&
      t.T.ln === 1 &&
      t.T.al === 'L' &&
      !t.T.tr &&
      !t.T.cl &&
      !t.T.nw &&
      !(t.T.pre && !(fluid && !/\n| {2}/.test(t.T.t))) &&
      (m === 'MIN'
        ? i === flow.length - 1
        : m === 'SPACE_BETWEEN' && i === 0 && flow.length === 2) &&
      (i === flow.length - 1 ? m1 : flow[i + 1].x) - t.x - (t.tw ?? t.w) >
        Math.max(2, (t.tw ?? t.w) * 0.03); // a box as wide as its words has nothing to fill, and Figma's letters are a hair wider
    if (m === 'SPACE_BETWEEN' && wraps(collapse(flow[0]), 0)) {
      o.L.m = 'MIN';
      o.L.g = r2(parseFloat(n.css.columnGap) || 0);
    }
    flow.forEach((k, i) => {
      for (let j = spacer.has(i) ? (twice.has(i) ? 2 : 1) : 0; j > 0; j--)
        o.kids.push({
          k: 'f',
          n: 'spacer',
          sh: H ? 'L' : 'F',
          sv: H ? 'F' : 'L',
          w: 1,
          h: 1,
          kids: [],
        });
      let [sh, sv] = plan ? plan[i] : size(k),
        mh;
      [sv, mh] = rise(k, sv);
      let q = collapse(k),
        after = 0;
      const set = sv === 'L' && (o.sv === 'F' || n.def);
      if (set && q.k === 'f') q = { ...q, def: 1 };
      if (
        fluid &&
        !H &&
        sv === 'L' &&
        !set &&
        q.kids?.some(c => !c.abs) &&
        !px(k.au?.height)
      ) {
        sv = 'H';
        if (
          i < flow.length - 1 &&
          g < 0.8 &&
          plain(k) &&
          tall(k) < k.h - 1 &&
          !/center|end|between|around/.test(
            k.css?.[
              /flex/.test(k.css.display ?? '') &&
              !/column/.test(k.css.flexDirection ?? '')
                ? 'alignItems'
                : 'justifyContent'
            ] ?? ''
          )
        ) {
          q = { ...q, h: tall(k) };
          after = 1;
        } else mh = r2(k.h);
      }
      if (wraps(q, i)) {
        sh = 'L';
        sv = 'H';
      }
      if (screen && q.T?.bal && sh === 'L') {
        if (!fluid) sh = 'F';
        else if ((q.tw ?? q.w) < q.w) most1[i] = (q.tw ?? q.w) + 2;
      }
      if (
        screen &&
        !H &&
        hugW &&
        sh === 'L' &&
        q.k === 't' &&
        q.T.ln === 1 &&
        q.T.al === 'L' &&
        !q.T.tr &&
        !q.T.cl
      )
        sh = 'H';
      let d = draw(q, sh, sv);
      if (gone(d)) return;
      if (k.kf && !H && hugW) d.sh = 'L';
      /* it still asks for the room its content needs */ if (
        fluid &&
        H &&
        d.k === 'k' &&
        d.sh === 'F' &&
        o.kids.some(q => q.sh === 'L') &&
        i === flow.length - 1 &&
        k.x + k.w > m1 + pM[1] - Math.max(0, pad[1]) + 1.5 &&
        k.x + k.w < m1 + k.w * 0.2 &&
        d.ts?.children?.al === 'L'
      )
        d.ts = { ...d.ts, children: { ...d.ts.children, al: 'R' } };
      if (fluid && q.k === 't' && (q.tw ?? q.w) < q.w - 3) easy.add(d);
      if (mh && d.sv === 'H') {
        d.mh = mh;
        if (d.L?.w)
          for (const c of d.kids)
            if (
              !c.A &&
              c.k === 'f' &&
              c.sv === 'L' &&
              c.L &&
              near(c.h, d.h - d.L.p[0] - d.L.p[2], 1)
            ) {
              c.sv = 'H';
              c.mh = c.h;
            }
      }
      if (most1[i] && d.sh === 'L')
        d.mw = d.k === 't' ? Math.ceil(most1[i]) : r2(most1[i]);
      if (k.keep?.includes('most-width') && !k.most) d.mw = r2(cw); // as wide as its words, and no wider than the room there is
      const none = extra[i] ? cells(extra[i], i) : [];
      if (none.length) {
        o.kids.push(...none);
        extra[i] = 0;
      }
      if (fluid && H && !wrap) low.push([d, floor(d)]);
      if (fluid && H && d.sv === 'L' && d.L) {
        const v = asks(d) - d.h;
        if (v > 0.2 && v < 1.5 && d.L.p[2] >= v) d.L.p[2] = r2(d.L.p[2] - v);
      }
      const off =
        c === 'MIN' &&
        !wrap &&
        (cls[i] === 'x' || cls[i] === 'c' || cls[i] === 'e')
          ? cls[i]
          : null;
      if (extra[i] || off) {
        const pd = [0, 0, 0, 0];
        if (extra[i]) pd[H ? 3 : 0] = r2(extra[i]);
        if (off === 'x') pd[H ? 0 : 3] = r2(Math.max(0, o1[i]));
        if (indent.has(k)) pd[1] = r2(Math.max(0, o2[i]));
        const canFill = H ? !hugH : !hugW;
        const wr = {
          k: 'f',
          n: d.n + '-offset',
          sh: H
            ? sh === 'L'
              ? 'L'
              : 'H'
            : sh === 'L' || (off && off !== 'x' && canFill)
              ? 'L'
              : 'H',
          sv: H
            ? off && off !== 'x'
              ? 'L'
              : sv === 'L'
                ? 'L'
                : 'H'
            : sv === 'L'
              ? 'L'
              : 'H',
          w: r2(k.w + pd[3] + pd[1]),
          h: r2(k.h + pd[0]),
          L: {
            d: dir,
            g: 0,
            p: pd,
            m: 'MIN',
            c: off === 'c' ? 'CENTER' : off === 'e' ? 'MAX' : 'MIN',
          },
          kids: [d],
        };
        const on = d.mk?.filter(m => m.kind === 'show');
        if (on?.length) {
          wr.mk = on;
          d.mk = d.mk.filter(m => m.kind !== 'show');
          if (!d.mk.length) delete d.mk;
        }
        /* hidden, a part leaves no room */ if (
          d.mw &&
          (H || (off !== 'c' && off !== 'e'))
        ) {
          wr.mw = r2(d.mw + pd[1] + pd[3]);
          delete d.mw;
        }
        if (H && !wrap && low.length && low.at(-1)[0] === d) low.at(-1)[0] = wr;
        d = wr;
      }
      o.kids.push(d);
      if (after)
        o.kids.push({
          k: 'f',
          n: 'spacer',
          sh: 'F',
          sv: 'L',
          w: 1,
          h: 1,
          kids: [],
        });
    });
    if (
      H &&
      !wrap &&
      o.L.m === 'SPACE_BETWEEN' &&
      gaps.length &&
      gaps.every(v => v > 0.8) &&
      o.kids.length === flow.length &&
      near(lead, 0, 0.5) &&
      near(trail, 0, 0.5)
    ) {
      // a part that fills the row takes the room between the parts too, so the gap is written down
      const fills = o.kids.filter(k => k.sh === 'L' && !k.mw),
        top = Math.max(...gaps),
        loose = gaps.reduce((a, v) => a + top - v, 0);
      if (
        fills.length &&
        (gaps.every(v => near(v, gaps[0], 0.5)) ||
          (fills.length === 1 && loose <= 8))
      ) {
        o.L.m = m = 'MIN';
        o.L.g = g = r2(top);
        if (fills.length === 1) fills[0].w = r2(fills[0].w - loose);
      }
    }
    // a hugging column takes its width from a row only when that row's parts fill it; when every row fills and none does, it keeps its own width
    const packed = k =>
      k.k === 'k' ||
      (k.k === 'f' &&
        /space-between/.test(k.css?.justifyContent ?? '') &&
        k.pd[1] +
          k.pd[3] +
          (k.kids ?? []).filter(q => !q.abs).reduce((a, q) => a + q.w, 0) >
          k.w - 1.5);
    if (n.most)
      for (const k of o.kids)
        if (k.k === 't' && k.sh === 'H') k.mw = r2(n.most); // words wrap where the box reaches the greatest width it has in the browser
    if (
      !screen &&
      !H &&
      hugW &&
      o.kids.length &&
      o.kids.every(k => k.sh === 'L') &&
      !flow.some(packed) &&
      !flow.every(k => k.kf)
    )
      o.sh = 'F';
    if (
      low.some(q => q[0].sh === 'L') &&
      low.reduce((a, q) => a + q[1], 0) +
        (m === 'SPACE_BETWEEN' ? 0 : g * (flow.length - 1)) <
        (m1 - m0) * 0.69
    )
      for (const [d, v] of low)
        if (d.sh === 'L' && v > d.w * 0.5)
          d.mn = Math.min(
            Math.ceil(v) +
              d.w -
              (d.n.endsWith('-offset') && d.kids?.length === 1
                ? d.kids[0].w
                : d.w),
            d.mw ?? Infinity
          ); // only where the row has room for it in a frame of 900
    if (
      fluid &&
      H &&
      !wrap &&
      !tail &&
      !ends &&
      !twice.size &&
      low.length > 1 &&
      o.sh !== 'H' &&
      o.sv === 'H' &&
      !o.mh &&
      !o.cl &&
      c !== 'BASELINE' &&
      /flex/.test(n.css.display ?? '') &&
      plain(n) &&
      !/table/.test(disp) &&
      !o.kids.some(k => k.A)
    ) {
      const fill = low.some(q => q[0].sh === 'L') || spacer.size,
        sum =
          low.reduce((a, [d, v]) => a + (d.sh === 'L' ? v : d.w), 0) +
          g * (o.kids.length - 1),
        room = m1 - m0;
      if (
        sum > room * (/grid/.test(disp) ? 0.69 : 0.4) &&
        sum < room - Math.max(4, room * 0.015) &&
        (fill || m1 - last.x - last.w > 4)
      ) {
        o.L.w = 1;
        o.L.cg = r2(Math.min(8, Math.max(4, g)));
        for (const [d, v] of low)
          if (d.sh === 'L')
            d.mn = Math.min(Math.ceil(v), d.mw ?? Infinity, d.w);
      }
    }
    for (; tail > 0; tail--)
      o.kids.push({
        k: 'f',
        n: 'empty',
        sh: 'L',
        sv: 'F',
        w: r2(last.w),
        h: 1,
        kids: [],
      });
    if (ends)
      o.kids.push({
        k: 'f',
        n: 'spacer',
        sh: H ? 'L' : 'F',
        sv: H ? 'F' : 'L',
        w: 1,
        h: 1,
        kids: [],
      });
    if (fluid && H && !wrap) level(o);
    if (screen && o.sv === 'H' && !wrap && o.kids.length) {
      const own = k =>
        fluid && k.sv === 'L' && k.k === 'k' && !holds(k)
          ? 0
          : k.sv !== 'L' || k.k !== 'f' || !k.L
            ? k.h
            : k.L.p[0] +
              k.L.p[2] +
              (k.L.d === 'H'
                ? Math.max(
                    0,
                    ...k.kids
                      .filter(q => !q.A && !(fluid && q.sv === 'L'))
                      .map(own)
                  )
                : k.kids
                    .filter(q => !q.A && !(fluid && q.sv === 'L'))
                    .reduce((a, q) => a + own(q), 0) +
                  k.L.g * Math.max(0, k.kids.filter(q => !q.A).length - 1));
      if (fluid && H)
        for (const k of o.kids)
          if (!k.A && k.k === 'f' && k.sv === 'L')
            for (const c of k.kids)
              if (
                !c.A &&
                c.k === 'f' &&
                c.sv === 'L' &&
                c.L &&
                own(c) > c.h - 1.5
              )
                c.sv = 'H';
      /* Figma asks a stretched part for its height, and not what is stretched in it */ const all =
          o.kids.map(
            H && (fluid || o.kids.some(k => k.sv !== 'L')) ? own : k => k.h
          ),
        need =
          o.L.p[0] +
          o.L.p[2] +
          (o.st && !ns ? bw[0] + bw[2] : 0) +
          (H
            ? Math.max(...all)
            : all.reduce((a, b) => a + b, 0) + o.L.g * (all.length - 1));
      if (need < n.h - 2) {
        if (fluid) o.mh = r2(n.h);
        else o.sv = 'F';
        if (process.env.KIT_LOW) console.log('LOW', o.n, n.h, need);
      }
    } // room that no child asks for
    if (screen && o.sv === 'H' && grown(o, fluid) > 0.9) {
      const v = grown(o, fluid),
        q = o.kids.length - 1;
      if (fluid && o.L.p[2] >= v) o.L.p[2] = r2(o.L.p[2] - v);
      else if (fluid && !H && q && o.L.g >= v / q) o.L.g = r2(o.L.g - v / q);
      else o.sv = 'F';
    }
    if (screen && o.L.d === 'H' && !wrap && o.kids.length > 1) {
      const all = o.kids.filter(k => !k.A),
        room =
          o.w -
          o.L.p[1] -
          o.L.p[3] -
          o.L.g * (all.length - 1) -
          all.reduce((t, k) => t + k.w, 0);
      if (room < 0.5)
        for (const k of all)
          if (
            k.k === 't' &&
            !easy.has(k) &&
            k.sh === 'L' &&
            !k.tr &&
            k.h > k.lh * 1.5
          ) {
            k.sh = 'F';
            k.w = Math.ceil(k.w);
          }
    } // as narrow as its longest word: Figma would break that word
    if (o.L.w && !wrap && o.mh && o.kids.some(k => k.sv === 'L')) {
      delete o.L.w;
      delete o.L.cg;
      for (const k of o.kids) delete k.mn;
    } // the lines of a wrapping row don't grow with its least height
    if (fluid && o.L.w)
      for (const k of o.kids)
        if (
          !k.A &&
          k.k === 'f' &&
          k.sv === 'L' &&
          k.L?.d === 'H' &&
          !k.mh &&
          k.kids.some(c => !c.A && c.sv === 'L')
        ) {
          k.sv = 'H';
          k.mh = r2(k.h);
        }
    if (
      H &&
      !wrap &&
      o.sv === 'H' &&
      (disp === 'table-row' ||
        (/^(tr|row|cascader-columns)$/.test(n.n) &&
          o.kids.every(k =>
            /^(t[dh]|(header )?cell|(Header)?Cell|Content|Column)$/.test(k.n)
          )))
    ) {
      if (o.kids.some(k => k.mid)) o.mh ??= o.h;
      /* a copy in a taller row held it open */ for (const k of o.kids)
        if (
          !k.A &&
          (k.sv === 'H' || k.mid) &&
          (k.k === 'k' || (k.k === 'f' && !k.kids.some(c => c.sv === 'L')))
        )
          k.sv = 'L';
    } // the cells fill the row, so the line under it, or beside a column of Cascader, is one line whatever is typed in them
    o.kids.push(...kidsAbs(abs, n));
    return o;
  }
  function kidsAbs(abs, n) {
    return abs
      .sort((a, b) => (a.z ?? 0) - (b.z ?? 0))
      .map(k => {
        const shrink = k.k === 'f' && k.kids?.some(q => !q.abs);
        const hW =
            shrink && k.au?.width === 'auto' && near(needs(k, 'H'), k.w, 1.5),
          hH = shrink && k.au?.height === 'auto';
        let A = k.con ?? constraint(k, n);
        if (
          fluid &&
          A[0] === 'STRETCH' &&
          !k.con &&
          n.w - k.w > 40 &&
          near(parseFloat(k.au?.['max-width']), k.w, 1)
        ) {
          const l = k.x - n.x,
            r = n.w - k.w - l;
          A = [near(l, r, 2) ? 'CENTER' : l < r ? 'MIN' : 'MAX', A[1]];
        }
        const d = draw(
          collapse(k),
          k.k === 't' ? 'H' : hW && A[0] !== 'STRETCH' ? 'H' : 'F',
          hH && A[1] !== 'STRETCH' ? 'H' : k.k === 't' ? 'H' : 'F'
        );
        if (!d) return null;
        return Object.assign(d, {
          A,
          ...absPos(k, n),
          ...((k.z ?? 0) < 0 || k.under ? { back: 1 } : {}),
        });
      })
      .filter(Boolean);
  }
  /** A bare element that holds one line of text is that text. */
  function collapse(n) {
    if (
      n.k !== 'f' ||
      !plain(n) ||
      n.kids.length !== 1 ||
      n.kids[0].k !== 't' ||
      (n.cl && !n.kids[0].T.tr && !(fluid && n.kids[0].T.cl)) ||
      n.pd.some(v => v > 0.4) ||
      n.bw?.some(Boolean) ||
      n.mk?.some(m => m.kind === 'slot') ||
      n.mode ||
      n.alt
    )
      return n;
    const t = n.kids[0];
    if (!near(t.h, n.h, 2) || t.abs) return n;
    if (t.T.ln === 1 && !near(t.x, n.x, 1) && t.T.al === 'L') return n;
    return {
      ...t,
      n: n.n,
      x: n.x,
      w: n.w,
      tw: t.w,
      y: t.y,
      mk: [...(n.mk ?? []), ...(t.mk ?? [])],
      abs: n.abs,
      css: n.css,
      au: n.au,
    };
  }
  return { draw, collapse };
}
