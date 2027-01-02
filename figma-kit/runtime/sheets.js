// use_figma: lays out the component sets of each page as sheets that can be read: rows and columns named after the
// properties, groups apart, a panel that fits. Run it after build.js drew a new set or added variants; running it
// again changes nothing. Set the pages first, by index: const PAGES = [13, 49];  What is left comes back as left.
// Only positions change inside a set, so ids, instances and properties hold. The names stand in a locked frame
// 'Axes / <set>' beside the set, because a set can hold nothing but its variants. Figma takes the variant at the top
// left as the one the Assets panel gives, so the first value of each property stays first; moved lists sets where that
// variant is another one than before.
const T0 = Date.now(),
  PAD = 40,
  ROOM = 24, // a shadow or a ring may reach this far into the space between two variants, more gets room of its own
  DOCS = 1200,
  WIDE = 3200;
const VAR = {};
for (const c of await figma.variables.getLocalVariableCollectionsAsync())
  if (c.name === 'Semantic')
    for (const id of c.variableIds) {
      const v = await figma.variables.getVariableByIdAsync(id);
      VAR[v.name] = v;
    }
const STY = Object.fromEntries(
  (await figma.getLocalTextStylesAsync()).map(s => [s.name, s])
);
for (const n of [
  'Text/size-7/normal',
  'Text/size-7/medium',
  'Text/size-4/semibold',
])
  await figma.loadFontAsync(STY[n].fontName);
// a page's documentation moves with its sheets, and Figma wants the fonts of every text that moves
for (const [family, styles] of [
  ['Inter', ['Light', 'Regular', 'Medium', 'Semi Bold', 'Bold', 'Extra Bold']],
  ['Inconsolata', ['Regular', 'Medium', 'SemiBold', 'Bold']],
])
  for (const style of styles) await figma.loadFontAsync({ family, style });
const paint = n => [
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: { r: 0.3, g: 0.3, b: 0.3 } },
    'color',
    VAR[n]
  ),
];
const INK = {
  name: paint('text/text-weak'),
  value: paint('text/text'),
  strong: paint('text/text-strong'),
};
const text = async (chars, style, ink) => {
  const t = figma.createText();
  await t.setTextStyleIdAsync(STY[style].id);
  t.characters = chars;
  t.fills = INK[ink];
  t.name = chars;
  return t;
};

/** How far a layer draws outside its own box. */
function reach(c) {
  const b = c.absoluteBoundingBox,
    r = c.absoluteRenderBounds ?? b;
  const out = n => (n > ROOM ? Math.ceil(n) : 0);
  return {
    l: out(b.x - r.x),
    t: out(b.y - r.y),
    r: out(r.x + r.width - b.x - b.width),
    b: out(r.y + r.height - b.y - b.height),
  };
}
/** The values of each property per variant. */
function read(set) {
  const defs = set.componentPropertyDefinitions;
  const axes = Object.keys(defs)
    .filter(
      k => defs[k].type === 'VARIANT' && defs[k].variantOptions.length > 1
    )
    .map(k => [k, defs[k].variantOptions]);
  const items = set.children.map(c => {
    const v = {};
    for (const q of c.name.split(', ')) {
      const i = q.indexOf('=');
      v[q.slice(0, i)] = q.slice(i + 1);
    }
    return { c, v, w: c.width, h: c.height, ...reach(c) };
  });
  return { axes, items };
}

/** One way to lay the sheet out: `across` are the properties that run from left to right. */
function plan({ axes, items }, across) {
  const down = axes.filter(a => !across.includes(a));
  const rank = (list, v) => list.map(([k, o]) => o.indexOf(v[k]));
  const track = (list, lo, size, hi, gaps) => {
    const by = new Map();
    for (const it of items) {
      const at = rank(list, it.v),
        key = at.join();
      const e = by.get(key) ?? { at, v: it.v, lo: 0, size: 0, hi: 0, list: [] };
      by.set(key, e);
      e.lo = Math.max(e.lo, it[lo]);
      e.size = Math.max(e.size, Math.ceil(it[size]));
      e.hi = Math.max(e.hi, it[hi]);
      e.list.push(it);
    }
    const T = [...by.values()].sort((a, b) => {
      const i = a.at.findIndex((x, k) => x !== b.at[k]);
      return i < 0 ? 0 : a.at[i] - b.at[i];
    });
    let p = PAD;
    T.forEach((e, i) => {
      // the first property that changes says how far apart two rows are: a new color more than a new size
      const d = i ? e.at.findIndex((x, k) => x !== T[i - 1].at[k]) : 0;
      e.turn = i ? d : 0;
      const g = Math.min(gaps.length - 1, list.length - 1 - d);
      if (i) p += gaps[g] + (e.size > 72 ? 16 : 0);
      p += e.lo;
      e.p = p;
      p += e.size + e.hi;
    });
    return [T, p + PAD];
  };
  const [cols, w] = track(across, 'l', 'w', 'r', [32, 64]);
  const [rows, h] = track(down, 't', 'h', 'b', [24, 48, 72]);
  const names = down.length * 90,
    all = w + names;
  let cost = h + all * 0.6 + Math.max(0, all - WIDE) * 1.5;
  if (across.some(a => a[0] === 'state')) cost *= 0.7;
  if (across.length > 1) cost *= 1.3;
  if (down.length > 3) cost *= 1.1;
  return { across, down, cols, rows, w, h, cost };
}
function best(sheet) {
  const A = sheet.axes,
    ways = [[], ...A.map(a => [a])];
  A.forEach((a, i) => A.slice(i + 1).forEach(b => ways.push([a, b])));
  return ways.map(w => plan(sheet, w)).sort((a, b) => a.cost - b.cost)[0];
}

const done = [],
  moved = [];
let i = 0;
for (; i < PAGES.length && Date.now() - T0 < 8e4; i++) {
  const page = figma.root.children[PAGES[i]];
  await figma.setCurrentPageAsync(page);
  const docs = page.children.find(n => n.name === 'Docs');
  const sets = page.children.filter(n => /^COMPONENT/.test(n.type));
  if (!sets.length || !docs) continue;
  // the component the page is about first, its parts after it
  const own = page.name.toLowerCase();
  const isMain = s =>
    s.name.split('/').length === 2 && s.name.toLowerCase().endsWith('/' + own);
  const near = s => (isMain(s) ? 0 : s.name.split('/').length === 2 ? 1 : 2);
  const order = sets
    .map((s, k) => [near(s), k, s])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(e => e[2]);
  const blocks = [];
  for (const s of order) {
    page.findChild(n => n.name === 'Axes / ' + s.name)?.remove();
    const b = { s, texts: [], zone: 0, head: 0 };
    blocks.push(b);
    if (s.type !== 'COMPONENT_SET') continue;
    b.first = s.defaultVariant.name;
    const P = best(read(s));
    b.P = P;
    const put = (t, x, y) => b.texts.push([t, x, y]);
    const { across, down, cols, rows } = P;
    // above: the outer property with its name, then the inner one with its name over it
    if (across.length) {
      const [outer, inner] = across.length > 1 ? across : [null, across[0]];
      let y = 0;
      if (outer) {
        for (const e of cols.filter((c, k) => !k || c.turn === 0))
          put(
            await text(
              `${outer[0]}: ${e.v[outer[0]]}`,
              'Text/size-7/medium',
              'value'
            ),
            e.p,
            y
          );
        y += 24;
      }
      put(await text(inner[0], 'Text/size-7/normal', 'name'), cols[0].p, y);
      y += 20;
      let last = -1e4;
      for (const e of cols) {
        const t = await text(e.v[inner[0]], 'Text/size-7/normal', 'value');
        put(t, Math.max(e.p, last + 8), y);
        last = Math.max(e.p, last + 8) + t.width;
      }
      b.head = y + 18 + 8;
    } else if (down.length) b.head = 26;
    // at the side: a column of names per property, each value once where it starts
    let x = 0;
    for (const [k, [axis]] of down.entries()) {
      const T = [[await text(axis, 'Text/size-7/normal', 'name'), b.head - 26]];
      for (const [j, e] of rows.entries()) {
        if (j && e.turn > k) continue;
        const low = e.size > 72 ? 0 : Math.round((e.size - 18) / 2);
        T.push([
          await text(
            e.v[axis],
            k < down.length - 1 ? 'Text/size-7/medium' : 'Text/size-7/normal',
            'value'
          ),
          b.head + e.p + low,
        ]);
      }
      for (const [t, y] of T) put(t, x - 1e6, y);
      x += Math.ceil(Math.max(...T.map(([t]) => t.width))) + 20;
    }
    b.zone = x;
  }
  const X =
    Math.ceil(
      (DOCS + Math.max(200, 80 + Math.max(...blocks.map(b => b.zone)))) / 8
    ) * 8;
  let y = 40;
  for (const b of blocks) {
    const { s, P } = b;
    let h = page.findChild(n => n.name === 'Label / ' + s.name);
    if (!h) {
      h = await text(s.name, 'Text/size-4/semibold', 'strong');
      h.name = 'Label / ' + s.name;
    }
    h.x = X;
    h.y = y;
    y += 36 + 16;
    if (P) {
      for (const r of P.rows) {
        const flat = r.size - Math.min(...r.list.map(it => it.h)) <= 40;
        for (const it of r.list) {
          const c = P.cols.find(q => q.list.includes(it));
          const at = [
            Math.round(c.p),
            Math.round(r.p + (flat ? (r.size - it.h) / 2 : 0)),
          ];
          if (it.c.x !== at[0]) it.c.x = at[0];
          if (it.c.y !== at[1]) it.c.y = at[1];
        }
      }
      if (Math.abs(s.width - P.w) > 0.5 || Math.abs(s.height - P.h) > 0.5)
        s.resizeWithoutConstraints(P.w, P.h);
      if (s.defaultVariant.name !== b.first)
        moved.push([s.name, b.first, s.defaultVariant.name]);
    }
    // a component without variants gets the panel that a set brings with it
    const one = P ? null : reach(s);
    if (b.texts.length || one) {
      const f = figma.createFrame();
      f.name = 'Axes / ' + s.name;
      f.fills = [];
      f.clipsContent = false;
      if (one) {
        f.fills = paint('surface/body');
        f.cornerRadius = 12;
        f.resize(
          Math.ceil(s.width) + one.l + one.r + 2 * PAD,
          Math.ceil(s.height) + one.t + one.b + 2 * PAD
        );
      } else f.resize(b.zone + P.w, b.head + P.h);
      page.appendChild(f);
      f.x = X - b.zone;
      f.y = y;
      for (const [t, tx, ty] of b.texts) {
        f.appendChild(t);
        t.x = tx < -1e5 ? tx + 1e6 : tx + b.zone;
        t.y = ty;
      }
      f.locked = true;
      b.f = f;
    }
    y += b.head;
    s.x = X + (one ? PAD + one.l : 0);
    s.y = y + (one ? PAD + one.t : 0);
    y += (one ? b.f.height : s.height) + 96;
    b.h = h;
  }
  // the layers panel reads like the page: the documentation, then each set under its heading
  for (const b of [...blocks].reverse())
    for (const n of [b.f, b.s, b.h]) if (n) page.appendChild(n);
  page.appendChild(docs);
  done.push([page.name, sets.length, X, Math.round(y)]);
}
return { left: PAGES.slice(i), ms: Date.now() - T0, moved, done };
