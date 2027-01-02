// use_figma: lays out the Icons page after icons were added: the frame from specs/Icons, then a panel each for Solid,
// Regular and Brands with the icons from A to Z and their names. Only positions of the icons change. Safe to run again.
const COLS = 12,
  PAD = 40,
  ROW = 84;
const page = figma.root.children.find(p => p.name === 'Icons');
await figma.setCurrentPageAsync(page);
const VAR = {};
for (const c of await figma.variables.getLocalVariableCollectionsAsync())
  if (c.name === 'Semantic')
    for (const id of c.variableIds) {
      const v = await figma.variables.getVariableByIdAsync(id);
      VAR[v.name] = v;
    }
const paint = n => [
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: { r: 0.3, g: 0.3, b: 0.3 } },
    'color',
    VAR[n]
  ),
];
const STY = Object.fromEntries(
  (await figma.getLocalTextStylesAsync()).map(s => [s.name, s])
);
const text = async (chars, style, ink) => {
  await figma.loadFontAsync(STY[style].fontName);
  const t = figma.createText();
  await t.setTextStyleIdAsync(STY[style].id);
  t.characters = chars;
  t.fills = paint(ink);
  t.name = chars;
  return t;
};
const top = page.children.find(n => n.type === 'FRAME' && n.name === 'Icons');
top.x = 0;
top.y = 0;
const W = top.width,
  CELL = (W - 2 * PAD) / COLS;
for (const n of page.children.filter(n => /^(Names|Label) \/ /.test(n.name)))
  n.remove();
const out = [];
let y = top.height + 64;
for (const group of ['Solid', 'Regular', 'Brands']) {
  const icons = page.children
    .filter(
      n =>
        n.type === 'COMPONENT' &&
        n.name.startsWith(`Icon/${group.toLowerCase()}/`)
    )
    .sort((a, b) => (a.name < b.name ? -1 : 1));
  const h = await text(group, 'Text/size-4/semibold', 'text/text-strong');
  h.name = 'Label / ' + group;
  h.x = 0;
  h.y = y;
  y += 52;
  const f = figma.createFrame();
  f.name = 'Names / ' + group;
  f.fills = paint('surface/body');
  f.cornerRadius = 12;
  f.resize(W, 2 * PAD + Math.ceil(icons.length / COLS) * ROW - 24);
  f.x = 0;
  f.y = y;
  page.insertChild(0, f);
  for (const [i, c] of icons.entries()) {
    const x = PAD + (i % COLS) * CELL,
      top = PAD + Math.floor(i / COLS) * ROW;
    c.x = Math.round(x + (CELL - c.width) / 2);
    c.y = y + top;
    const t = await text(
      c.name.split('/')[2],
      'Text/size-7/normal',
      'text/text-weak'
    );
    f.appendChild(t);
    t.textAutoResize = 'HEIGHT';
    t.resize(CELL - 12, t.height);
    t.textAlignHorizontal = 'CENTER';
    t.x = Math.round(x + 6);
    t.y = top + 24;
  }
  f.locked = true;
  out.push([group, icons.length, f.height]);
  y += f.height + 96;
}
return { out, id: page.id, y };
