// use_figma: upserts the variables and styles in a tokens payload. PAYLOAD_ID is the uploaded node.
const pn = await figma.getNodeByIdAsync(PAYLOAD_ID);
const P = JSON.parse(
  pn
    .findAllWithCriteria({ types: ['TEXT'] })
    .map(t => t.characters)
    .join('')
);
const rgba = h => ({
  r: parseInt(h.slice(1, 3), 16) / 255,
  g: parseInt(h.slice(3, 5), 16) / 255,
  b: parseInt(h.slice(5, 7), 16) / 255,
  a: h.length > 7 ? parseInt(h.slice(7, 9), 16) / 255 : 1,
});
const MODES = {
  Primitives: ['Value'],
  Semantic: ['Light', 'Dark'],
  Dimensions: ['Value'],
  Typography: ['Value'],
  Brand: ['Value'],
};
const cols = await figma.variables.getLocalVariableCollectionsAsync();
const vars = await figma.variables.getLocalVariablesAsync();
const C = {},
  V = {},
  out = { created: 0, updated: 0 };
for (const [n, modes] of Object.entries(MODES)) {
  let c = cols.find(x => x.name === n);
  if (!c) {
    c = figma.variables.createVariableCollection(n);
    c.renameMode(c.modes[0].modeId, modes[0]);
    for (const m of modes.slice(1)) c.addMode(m);
  }
  C[n] = { c, m: modes.map(m => c.modes.find(x => x.name === m).modeId) };
}
for (const v of vars) {
  const c = Object.entries(C).find(
    ([, x]) => x.c.id === v.variableCollectionId
  );
  if (c) V[c[0] + '|' + v.name] = v;
}
for (const t of P.vars) {
  const k = t.c + '|' + t.n;
  let v = V[k];
  if (!v) {
    v = figma.variables.createVariable(t.n, C[t.c].c, t.t);
    V[k] = v;
    out.created++;
  } else out.updated++;
  t.v.forEach((x, i) =>
    v.setValueForMode(
      C[t.c].m[i],
      x && x.a
        ? figma.variables.createVariableAlias(V['Primitives|' + x.a])
        : t.t === 'COLOR'
          ? rgba(x)
          : x
    )
  );
  v.scopes = t.s;
  v.setVariableCodeSyntax(
    'WEB',
    t.css.startsWith('raw:') ? t.css.slice(4) : `var(${t.css})`
  );
}
await Promise.all(
  [...new Set(P.text.map(t => t.fam + '|' + t.st))].map(f => {
    const [family, style] = f.split('|');
    return figma.loadFontAsync({ family, style });
  })
);
const ts = await figma.getLocalTextStylesAsync();
const S = {};
for (const t of P.text) {
  let s = ts.find(x => x.name === t.n);
  if (!s) {
    s = figma.createTextStyle();
    s.name = t.n;
  }
  s.fontName = { family: t.fam, style: t.st };
  s.fontSize = t.size;
  s.lineHeight = { unit: 'PERCENT', value: t.lh };
  if (t.sv) s.setBoundVariable('fontSize', V['Dimensions|' + t.sv]);
  s.setBoundVariable(
    'fontFamily',
    V['Typography|family/' + (t.fam === 'Inter' ? 'primary' : 'code')]
  );
  S[t.n] = s.id;
}
const es = await figma.getLocalEffectStylesAsync();
for (const e of P.effects) {
  let s = es.find(x => x.name === e.n);
  if (!s) {
    s = figma.createEffectStyle();
    s.name = e.n;
  }
  s.effects = e.layers.map(l =>
    figma.variables.setBoundVariableForEffect(
      {
        type: 'DROP_SHADOW',
        visible: true,
        blendMode: 'NORMAL',
        offset: { x: l.x, y: l.y },
        radius: l.blur,
        spread: l.spread,
        color: { r: 0, g: 0, b: 0, a: 0.1 },
      },
      'color',
      V['Semantic|' + l.cv]
    )
  );
  S[e.n] = s.id;
}
pn.remove();
out.collections = Object.fromEntries(
  Object.entries(C).map(([n, x]) => [
    n,
    { id: x.c.id, modes: x.m, n: x.c.variableIds.length },
  ])
);
out.styles = S;
out.semantic = Object.fromEntries(
  Object.entries(V)
    .filter(([k]) => !k.startsWith('Primitives'))
    .map(([k, v]) => [k, v.id.replace('VariableID:', '')])
);
return out;
