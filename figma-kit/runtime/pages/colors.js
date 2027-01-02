// use_figma: draws the swatch boards on the Colors page from the variables in the file, so it needs no payload.
// Run it after build.js has drawn the Colors frame, and again whenever color variables were added or changed.
// Set TODO first: the boards to draw, [['Semantic', 0], ['Primitives', 0], ['Brand', 0]]. The colors of one component or one
// template have no board: there are thousands, and nobody picks them by hand.
// What does not fit in the time budget comes back as left: pass that as TODO in the next call.
const T0 = Date.now(),
  BUDGET = 50000;
const page = figma.root.children.find(p => p.name === 'Colors');
await figma.setCurrentPageAsync(page);
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const C = Object.fromEntries(cols.map(c => [c.name, c]));
const all = await figma.variables.getLocalVariablesAsync('COLOR');
const BY = Object.fromEntries(all.map(v => [v.id, v]));
const SEM = C.Semantic,
  CID = Object.fromEntries(cols.map(c => [c.id, c]));
const at = (v, mode) =>
  v.valuesByMode[
    (
      CID[v.variableCollectionId].modes.find(m => m.name === mode) ??
      CID[v.variableCollectionId].modes[0]
    ).modeId
  ];
const S = {};
for (const v of all) if (v.variableCollectionId === SEM.id) S[v.name] = v;
const D = {};
for (const v of await figma.variables.getLocalVariablesAsync('FLOAT'))
  if (v.variableCollectionId === C.Dimensions.id) D[v.name] = v;
/* the themes have sizes with the same names */ const STY = Object.fromEntries(
  (await figma.getLocalTextStylesAsync()).map(s => [s.name, s.id])
);
await Promise.all(
  [
    ['Inter', 'Regular'],
    ['Inter', 'Semi Bold'],
    ['Inconsolata', 'Regular'],
  ].map(([family, style]) => figma.loadFontAsync({ family, style }))
);
const raw = (v, mode) => {
  let q = at(v, mode);
  while (q.type === 'VARIABLE_ALIAS') q = at(BY[q.id], mode);
  return { r: q.r, g: q.g, b: q.b };
};
const paint = (v, mode) =>
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: raw(v, mode) },
    'color',
    v
  ); // the value too, since a picture of the page shows that one
const hex = c =>
  '#' +
  [c.r, c.g, c.b]
    .map(x =>
      Math.round(x * 255)
        .toString(16)
        .padStart(2, '0')
    )
    .join('') +
  (c.a !== undefined && c.a < 0.999 ? ` at ${Math.round(c.a * 100)}%` : '');
/** The name of the primitive behind a color, past the two theme collections, which hold the stock look in their first mode. */
const own = (v, mode) => {
  let q = at(v, mode);
  while (
    q.type === 'VARIABLE_ALIAS' &&
    /^(Theme|More themes)$/.test(CID[BY[q.id].variableCollectionId].name)
  )
    q = at(BY[q.id], mode);
  return q;
};
const value = (v, mode) => {
  const q = own(v, mode);
  let r = q;
  while (r.type === 'VARIABLE_ALIAS') r = at(BY[r.id], mode);
  return { h: hex(r), a: q.type === 'VARIABLE_ALIAS' ? BY[q.id].name : null };
};
const css = v => (v.codeSyntax.WEB ?? '').replace(/^var\((.*)\)$/, '$1');
const text = async (s, style, color, w) => {
  const t = figma.createText();
  await t.setTextStyleIdAsync(STY[style]);
  t.characters = s;
  t.fills = [paint(S[color])];
  if (w) {
    t.textAutoResize = 'HEIGHT';
    t.resize(w, t.height);
  }
  return t;
};
const stack = (dir, name, gap, more = {}) => {
  const f = figma.createAutoLayout(dir, { name, itemSpacing: gap });
  f.fills = [];
  Object.assign(f, more);
  return f;
};
const gap = (f, p, n) => f.setBoundVariable(p, D[n]);
const swatch = (w, h) => {
  const r = figma.createRectangle();
  r.name = 'swatch';
  r.resize(w, h);
  for (const p of [
    'topLeftRadius',
    'topRightRadius',
    'bottomLeftRadius',
    'bottomRightRadius',
  ])
    r.setBoundVariable(p, D['radius/normal']);
  r.strokes = [paint(S['border/border'])];
  r.strokeAlign = 'INSIDE';
  r.strokeWeight = 1;
  return r;
};
const line = f => {
  f.strokes = [paint(S['border/border-weak'])];
  f.strokeTopWeight = f.strokeLeftWeight = f.strokeRightWeight = 0;
  f.strokeBottomWeight = 1;
};
const W = [48, 48, 360, 280, 280, 320]; // the two swatches, name, light, dark, CSS variable
async function rowTemplate(head) {
  const f = stack('HORIZONTAL', 'row', 16, {
    counterAxisAlignItems: 'CENTER',
    paddingTop: 8,
    paddingBottom: 8,
  });
  gap(f, 'itemSpacing', 'spacing/4');
  gap(f, 'paddingTop', 'spacing/2');
  gap(f, 'paddingBottom', 'spacing/2');
  line(f);
  for (const [i, h] of [
    'Light',
    'Dark',
    'Variable',
    'Light value',
    'Dark value',
    'CSS variable',
  ].entries()) {
    if (head || i > 1) {
      const t = await text(
        h,
        head || i === 2
          ? 'Text/size-6/semibold'
          : i === 5
            ? 'Code/medium'
            : 'Text/size-6/normal',
        head || i === 2 ? 'text/text-strong' : 'text/text',
        W[i]
      );
      t.name = ['light', 'dark', 'name', 'light value', 'dark value', 'css'][i];
      f.appendChild(t);
    } else {
      const r = swatch(48, 32);
      r.name = i ? 'dark' : 'light';
      for (const c of [SEM, C.Templates])
        if (c)
          r.setExplicitVariableModeForCollection(
            c,
            c.modes.find(m => m.name === (i ? 'Dark' : 'Light')).modeId
          );
      f.appendChild(r);
    }
  }
  return f;
}
async function section(title, parent) {
  parent.children.find(n => n.name === title)?.remove();
  const s = stack('VERTICAL', title, 16);
  gap(s, 'itemSpacing', 'spacing/4');
  parent.appendChild(s);
  const t = await text(title, 'Title/is-4', 'text/text-strong');
  t.name = 'heading';
  s.appendChild(t);
  return s;
}
async function table(vars, parent, tpl, head) {
  const list = stack('VERTICAL', 'swatches', 0);
  parent.appendChild(list);
  list.appendChild(head.clone());
  for (const v of vars) {
    const r = tpl.clone();
    r.name = v.name;
    list.appendChild(r);
    const k = r.children;
    for (const [i, m] of ['Light', 'Dark'].entries())
      k[i].fills = [paint(S['scheme/main'], m), paint(v, m)];
    const l = value(v, 'Light'),
      d = value(v, 'Dark');
    k[2].characters = v.name;
    k[3].characters = l.h + (l.a ? `, ${l.a}` : '');
    k[4].characters = d.h + (d.a ? `, ${d.a}` : '');
    if (css(v)) k[5].characters = css(v);
    else k[5].remove();
  }
}
async function cards(vars, parent, tpl) {
  const g = stack('HORIZONTAL', 'swatches', 16, {
    layoutWrap: 'WRAP',
    counterAxisSpacing: 24,
  });
  parent.appendChild(g);
  g.resize(1328, g.height);
  g.layoutSizingHorizontal = 'FIXED';
  gap(g, 'itemSpacing', 'spacing/4');
  gap(g, 'counterAxisSpacing', 'spacing/5');
  for (const v of vars) {
    const c = tpl.clone();
    c.name = v.name;
    g.appendChild(c);
    const k = c.children;
    k[0].fills = [paint(v)];
    k[1].characters = v.name;
    k[2].characters = value(v).h;
    if (css(v).startsWith('--')) k[3].characters = css(v);
    else k[3].remove();
  }
  g.layoutSizingVertical = 'HUG';
}
async function cardTemplate() {
  const c = stack('VERTICAL', 'card', 4);
  gap(c, 'itemSpacing', 'spacing/1');
  c.appendChild(swatch(176, 56));
  for (const [n, s, k] of [
    ['name', 'Text/size-6/semibold', 'text/text-strong'],
    ['value', 'Text/size-6/normal', 'text/text'],
    ['css', 'Code/small', 'text/text'],
  ]) {
    const t = await text('x', s, k, 176);
    t.name = n;
    c.appendChild(t);
  }
  return c;
}
const list = c => c.variableIds.map(id => BY[id]).filter(Boolean);
const grouped = (vs, key) => {
  const m = new Map();
  for (const v of vs) {
    const k = key(v);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(v);
  }
  return [...m];
};
const BOARDS = {
  Semantic: {
    note: 'The colors to design with. Each has a value for light and one for dark. Where a value comes from a primitive, its name follows the value. These are the values without a theme. The Themes page shows the others.',
    x: 0,
    groups: () =>
      grouped(
        list(SEM).filter(v => !v.name.startsWith('component/')),
        v => v.name.split('/')[0]
      ),
    kind: 'table',
  },
  Primitives: {
    note: 'Every shade behind the semantic colors. They have one value in both modes. The shades under on are the text colors that go on top of each shade.',
    x: 1600,
    groups: () =>
      grouped(list(C.Primitives), v =>
        v.name
          .split('/')
          .slice(0, v.name.includes('/on/') ? 2 : 1)
          .join('/')
      ),
    kind: 'cards',
  },
  Brand: {
    note: 'The blues of the bestax logo, and nothing else. They are not primary. For main actions use primary/base.',
    x: 3200,
    groups: () => grouped(list(C.Brand), v => v.name.split('/')[0]),
    kind: 'cards',
  },
};
const head = page.children.find(n => n.name === 'Colors');
const y = head ? head.y + head.height + 120 : 1120;
const out = { drawn: {}, left: [] };
const tpl = await rowTemplate(false),
  hd = await rowTemplate(true),
  ct = await cardTemplate();
for (const [name, from] of TODO) {
  const b = BOARDS[name],
    gs = b.groups();
  let f = page.children.find(n => n.name === name && n.type === 'FRAME');
  if (Date.now() - T0 > BUDGET) {
    out.left.push([name, from]);
    continue;
  }
  if (!from) {
    f?.remove();
    f = stack('VERTICAL', name, 48, {
      paddingTop: 64,
      paddingBottom: 64,
      paddingLeft: 64,
      paddingRight: 64,
    });
    gap(f, 'itemSpacing', 'spacing/6');
    f.fills = [paint(S['scheme/main'])];
    page.appendChild(f);
    f.x = b.x;
    f.y = y;
    const h = stack('VERTICAL', 'Header', 8);
    gap(h, 'itemSpacing', 'spacing/2');
    f.appendChild(h);
    const t = await text(name, 'Title/is-3', 'text/text-strong');
    t.name = 'title';
    h.appendChild(t);
    const n = await text(b.note, 'Text/size-6/normal', 'text/text', 880);
    n.name = 'note';
    h.appendChild(n);
  }
  let i = from;
  for (; i < gs.length; i++) {
    if (Date.now() - T0 > BUDGET) break;
    const s = await section(gs[i][0], f);
    if (b.kind === 'table') await table(gs[i][1], s, tpl, hd);
    else await cards(gs[i][1], s, ct);
  }
  out.drawn[name] = {
    id: f.id,
    groups: `${i} of ${gs.length}`,
    colors: gs.reduce((a, g) => a + g[1].length, 0),
    size: [Math.round(f.width), Math.round(f.height)],
  };
  if (i < gs.length) out.left.push([name, i]);
}
for (const n of [tpl, hd, ct]) n.remove();
out.ms = Date.now() - T0;
return out;
