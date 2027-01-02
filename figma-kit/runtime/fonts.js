// use_figma: ties the font of every text without a text style to the Typography variables, so it follows the theme. build.js does this for
// what it draws; this is for what was drawn before. Set FROM to the page to go on with (0 first). Templates keep their own fonts.
const T0 = Date.now(),
  BUDGET = 90000,
  TY = (await figma.variables.getLocalVariableCollectionsAsync()).find(
    c => c.name === 'Typography'
  ).id,
  V = Object.fromEntries(
    (await figma.variables.getLocalVariablesAsync())
      .filter(v => v.variableCollectionId === TY)
      .map(v => [v.name, v])
  );
let tied = 0,
  looked = 0,
  i = FROM;
const odd = {},
  failed = [];
const loaded = async f => {
  for (let k = 0; ; k++)
    try {
      return f();
    } catch (e) {
      const m = [
        ...String(e.message).matchAll(/family: "([^"]+)", style: "([^"]+)"/g),
      ];
      if (!m.length || k > 40) throw e;
      await Promise.all(
        m.map(([, family, style]) => figma.loadFontAsync({ family, style }))
      );
    }
};
/* in a copy of a component only what was put into its slots is its own */ const own =
  t => {
    for (let q = t.parent; q && q.type !== 'PAGE'; q = q.parent) {
      if (q.type === 'INSTANCE') return false;
      if (q.type === 'SLOT') return true;
    }
    return false;
  };
const names = figma.root.children.map(p => p.name),
  end = names.indexOf('--- TEMPLATES ---'),
  after = names.indexOf('--- DEPRECATED ---');
for (; i < figma.root.children.length && Date.now() - T0 < BUDGET; i++) {
  if (i >= end && i < after) continue;
  const p = figma.root.children[i];
  await figma.setCurrentPageAsync(
    p
  ); /* a page that is only loaded does not show what is in the slots of copies */
  for (const t of p.findAllWithCriteria({ types: ['TEXT'] })) {
    if (
      (typeof t.textStyleId === 'string' && t.textStyleId) ||
      !t.characters ||
      t.boundVariables?.fontFamily
    )
      continue;
    if (t.id[0] === 'I' && !own(t)) continue;
    looked++;
    const segs = t.getStyledTextSegments([
      'fontName',
      'textStyleId',
      'boundVariables',
    ]);
    for (const g of segs) {
      if (g.textStyleId || g.boundVariables?.fontFamily) continue;
      const f = g.fontName,
        heavy = f.family === 'Inter' && f.style === 'Extra Bold',
        v =
          V[
            f.family === 'Inter'
              ? heavy
                ? 'family/title'
                : 'family/primary'
              : f.family === 'Inconsolata'
                ? 'family/code'
                : ''
          ];
      if (!v) {
        odd[f.family] = (odd[f.family] ?? 0) + 1;
        continue;
      }
      const put = (k, x) =>
        loaded(() =>
          segs.length === 1
            ? t.setBoundVariable(k, x)
            : t.setRangeBoundVariable(g.start, g.end, k, x)
        );
      try {
        await put('fontFamily', v);
        if (heavy) await put('fontWeight', V['weight/title']);
        tied++;
      } catch (e) {
        failed.push(p.name + ' ' + t.id + ' ' + String(e.message).slice(0, 90));
      }
    }
  }
}
return {
  next: i < figma.root.children.length ? i : 'done',
  pages: figma.root.children.length,
  looked,
  tied,
  odd,
  failed: failed.slice(0, 8),
  nfailed: failed.length,
  ms: Date.now() - T0,
};
