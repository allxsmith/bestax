// use_figma: run after build.js has drawn a page from specs/Cover, StartHere, Changelog, ThemeGuide, Typography,
// SpacingRadius, Shadows, Icons or Deprecated. Safe to run again. Set PAGES first, to the pages just drawn:
// const PAGES = ['Cover', 'Start here', 'Changelog', 'Typography', 'Spacing and radius', 'Shadows', 'Icons', '--- DEPRECATED ---'];
// It does what a rendered screen can't say:
//   a layer named like a variable ('spacing/4', 'weight/bold', 'primary/base') is bound to that variable
//   a text layer named 'link https://…' becomes a link
//   the logo's blues point at the Brand variables
// The file's thumbnail is set by hand, since the tool doesn't allow it: right-click the Cover frame, Set as thumbnail.
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const CN = Object.fromEntries(cols.map(c => [c.id, c.name]));
const V = {},
  B = {};
for (const v of await figma.variables.getLocalVariablesAsync()) {
  const c = CN[v.variableCollectionId];
  if (/^(Semantic|Dimensions|Typography|Brand)$/.test(c)) V[v.name] = v;
  /* the theme collections have the same names */ if (c === 'Brand') {
    const q = Object.values(v.valuesByMode)[0];
    B[hex(q)] = v;
  }
  if (c === 'Primitives' && v.name === 'grey/white') B['#ffffff'] = v;
}
function hex(c) {
  return (
    '#' +
    [c.r, c.g, c.b]
      .map(x =>
        Math.round(x * 255)
          .toString(16)
          .padStart(2, '0')
      )
      .join('')
  );
}
const ID = {};
for (const v of await figma.variables.getLocalVariablesAsync('COLOR'))
  ID[v.id] = v;
const raw = v => {
  let q = Object.values(v.valuesByMode)[0];
  while (q.type === 'VARIABLE_ALIAS')
    q = Object.values(ID[q.id].valuesByMode)[0];
  return { r: q.r, g: q.g, b: q.b };
};
const paint = v =>
  figma.variables.setBoundVariableForPaint(
    { type: 'SOLID', color: raw(v) },
    'color',
    v
  ); // the value too, since a picture of the page shows that one
await Promise.all(
  [
    ['Inter', 'Light'],
    ['Inter', 'Regular'],
    ['Inter', 'Medium'],
    ['Inter', 'Semi Bold'],
    ['Inter', 'Bold'],
    ['Inter', 'Extra Bold'],
    ['Inconsolata', 'Regular'],
  ].map(([family, style]) => figma.loadFontAsync({ family, style }))
);
const all = [];
for (const PAGE of PAGES) {
  const page = figma.root.children.find(p => p.name === PAGE);
  if (!page) throw new Error('no page ' + PAGE);
  await figma.setCurrentPageAsync(page);
  const out = { page: PAGE, bound: [], links: [], brand: 0, missing: [] };
  const frames = page.children.filter(n => n.type === 'FRAME');
  for (const f of frames)
    for (const n of f.findAll(x => !x.id.includes(';'))) {
      const v = V[n.name];
      if (n.type === 'TEXT' && n.name.startsWith('link ')) {
        const url = n.name.slice(5);
        n.hyperlink = { type: 'URL', value: url };
        out.links.push(url);
        continue;
      }
      if (v && n.type !== 'INSTANCE') {
        const [g, k] = v.name.split('/');
        const text = n.type === 'TEXT';
        let how = null;
        if (v.resolvedType === 'COLOR') {
          if (text) continue;
          n.fills = [paint(v)];
          how = 'fill';
        } else if (g === 'size' && text) {
          const lh = n.lineHeight;
          await n.setTextStyleIdAsync('');
          n.setBoundVariable('fontSize', v);
          n.lineHeight = lh;
          how = 'fontSize';
        } else if (g === 'family' && text) {
          await n.setTextStyleIdAsync('');
          n.setBoundVariable('fontFamily', v);
          how = 'fontFamily';
        } else if (g === 'weight' && text) {
          await n.setTextStyleIdAsync('');
          n.setBoundVariable('fontWeight', v);
          how = 'fontWeight';
        } else if (text)
          continue; // the name beside the sample
        else if (g === 'radius') {
          for (const p of [
            'topLeftRadius',
            'topRightRadius',
            'bottomLeftRadius',
            'bottomRightRadius',
          ])
            n.setBoundVariable(p, v);
          how = 'radius';
        } else if (v.name === 'control/height') {
          n.setBoundVariable('height', v);
          how = 'height';
        } else if (v.name === 'control/border-width') {
          for (const p of [
            'strokeTopWeight',
            'strokeRightWeight',
            'strokeBottomWeight',
            'strokeLeftWeight',
          ])
            n.setBoundVariable(p, v);
          how = 'stroke';
        } else if (['spacing', 'control', 'breakpoint'].includes(g)) {
          n.setBoundVariable('width', v);
          how = 'width';
        }
        if (how) out.bound.push(`${v.name} ${how}`);
        else out.missing.push(v.name);
      }
      if ((n.type === 'VECTOR' || n.type === 'RECTANGLE') && PAGE === 'Cover')
        for (const p of ['fills', 'strokes']) {
          const q = n[p];
          if (
            Array.isArray(q) &&
            q.some(
              x =>
                x.type === 'SOLID' &&
                !x.boundVariables?.color &&
                B[hex(x.color)]
            )
          ) {
            n[p] = q.map(x =>
              x.type === 'SOLID' && !x.boundVariables?.color && B[hex(x.color)]
                ? paint(B[hex(x.color)])
                : x
            );
            out.brand++;
          }
        }
    }
  all.push(out);
}
return all;
