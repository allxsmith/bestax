// The head of a pattern or template page, a label over each frame, and the same room between the rows. `node kit.mjs about`
// uploads the words, { page: { kind, title, text, url, rows: { frame: [text, url] } } }, and writes this to out/about.paste.js.
// ONLY can hold the names of the pages to do. What does not fit in the time comes back as left. Running it again rewrites the
// texts and moves nothing else. Delete the payload on the Build page when nothing is left.
const PAGES = JSON.parse(
  (await figma.getNodeByIdAsync(PAYLOAD_ID))
    .findAllWithCriteria({ types: ['TEXT'] })
    .map(t => t.characters)
    .join('')
);
const cols = await figma.variables.getLocalVariableCollectionsAsync(),
  sem = cols.find(c => c.name === 'Semantic').id,
  VAR = {};
for (const v of await figma.variables.getLocalVariablesAsync('COLOR'))
  if (v.variableCollectionId === sem) VAR[v.name] = v;
const STY = Object.fromEntries(
  (await figma.getLocalTextStylesAsync()).map(s => [s.name, s])
);
for (const style of ['Regular', 'Semi Bold'])
  await figma.loadFontAsync({ family: 'Inter', style });
const ink = n => [
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: { r: 0.2, g: 0.2, b: 0.2 } },
    'color',
    VAR[n]
  ),
];
const write = async (t, name, chars, style, color, url) => {
  t.name = name;
  await t.setTextStyleIdAsync(STY[style].id);
  t.characters = chars;
  t.fills = ink(color);
  t.hyperlink = url ? { type: 'URL', value: url } : null;
  return t;
};
const ROW = 200,
  LIFT = 24,
  T0 = Date.now(),
  out = {},
  TPL = figma.root.children.findIndex(p => p.name === '--- TEMPLATES ---');
for (const [name, P] of Object.entries(PAGES)) {
  if (ONLY && !ONLY.includes(name)) continue;
  if (Date.now() - T0 > 50e3) {
    (out.left ??= []).push(name);
    continue;
  }
  const page = figma.root.children.find(
    (p, i) => p.name === name && (P.rows || i > TPL)
  );
  if (!page) {
    out[name] = 'no page';
    continue;
  }
  await figma.setCurrentPageAsync(page);
  const frames = page.children.filter(
      c => c.type === 'FRAME' && !/^(Head|About|Label) \//.test(c.name)
    ),
    base = f => f.name.replace(/ \/ (Dark|Phone)$/, '');
  const rows = [...new Set(frames.map(base))]
    .map(b => frames.filter(f => base(f) === b))
    .sort(
      (a, b) => Math.min(...a.map(f => f.y)) - Math.min(...b.map(f => f.y))
    );
  let y = 0;
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
    const [title, sub] = base(row[0]).split(/, (.*)/),
      key = base(row[0]),
      about = P.rows?.[key];
    for (const f of row) {
      f.y = y;
    }
    const box =
      page.findChild(c => c.name === 'About / ' + key) ??
      figma.createAutoLayout('VERTICAL', {
        name: 'About / ' + key,
        itemSpacing: 4,
      });
    if (box.parent !== page) page.appendChild(box);
    box.fills = [];
    for (const c of [...box.children]) c.remove();
    const put = async (...a) => {
      const t = figma.createText();
      box.appendChild(t);
      await write(t, ...a);
      t.textAutoResize = 'HEIGHT';
      t.layoutSizingHorizontal = 'FILL';
    };
    box.resize(row[0].width, 40);
    box.layoutSizingHorizontal = 'FIXED';
    box.layoutSizingVertical = 'HUG';
    const label = P.rows ? (sub ? title + ': ' + sub : title) : 'Light';
    await put(
      'name',
      label,
      'Text/size-4/semibold',
      P.rows ? 'text/text-strong' : 'text/text-weak',
      about?.[1]
    );
    if (about?.[0])
      await put('text', about[0], 'Text/size-6/normal', 'text/text');
    box.x = row[0].x;
    box.y = y - LIFT - box.height;
    for (const f of row.slice(1)) {
      const nm = 'Label / ' + f.name,
        t = page.findChild(c => c.name === nm) ?? figma.createText();
      if (t.parent !== page) page.appendChild(t);
      await write(
        t,
        nm,
        f.name.split(' / ').pop(),
        'Text/size-4/semibold',
        'text/text-weak'
      );
      t.x = f.x;
      t.y = y - LIFT - t.height;
    }
    y += Math.max(...row.map(f => f.height)) + ROW;
  }
  const nm = 'Head / ' + P.title,
    head =
      page.findChild(c => c.name === nm) ??
      figma.createAutoLayout('VERTICAL', { name: nm, itemSpacing: 12 });
  if (head.parent !== page) page.appendChild(head);
  head.fills = [];
  for (const c of [...head.children]) c.remove();
  head.resize(960, 100);
  head.layoutSizingHorizontal = 'FIXED';
  head.layoutSizingVertical = 'HUG';
  for (const [n, chars, style, color, url] of [
    ['kind', P.kind, 'Text/size-6/semibold', 'primary/on-scheme'],
    ['title', P.title, 'Text/size-1/semibold', 'text/text-strong'],
    ['text', P.text, 'Text/size-5/normal', 'text/text'],
    ['link', P.link, 'Text/size-6/normal', 'link/text', P.url],
  ]) {
    const t = figma.createText();
    head.appendChild(t);
    await write(t, n, chars, style, color, url);
    t.textAutoResize = 'HEIGHT';
    t.layoutSizingHorizontal = 'FILL';
  }
  head.x = 0;
  head.y =
    Math.min(
      ...page.children
        .filter(c => /^(About|Label) \//.test(c.name))
        .map(c => c.y)
    ) -
    96 -
    head.height;
  page.insertChild(page.children.length, head);
  out[name] = [rows.length, Math.round(y)];
}
return out;
