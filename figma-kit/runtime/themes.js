// use_figma: writes the two theme collections from the payload of `node themes.mjs payload`, and points the variables that components use at them.
// Set PAYLOAD_ID to the uploaded node and FROM to 0 first. What does not fit in the time budget comes back as from: pass it as FROM in the next call.
const T0 = Date.now(),
  BUDGET = 45000;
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
const cols = await figma.variables.getLocalVariableCollectionsAsync(),
  C = {};
for (const { name, modes } of P.cols) {
  let c = cols.find(x => x.name === name);
  if (!c) {
    c = figma.variables.createVariableCollection(name);
    c.renameMode(c.modes[0].modeId, modes[0]);
  }
  for (const m of modes) if (!c.modes.some(x => x.name === m)) c.addMode(m);
  C[name] = { c, m: modes.map(m => c.modes.find(x => x.name === m).modeId) };
}
const CN = Object.fromEntries(
    [...cols, ...Object.values(C).map(x => x.c)].map(c => [c.id, c.name])
  ),
  COL = Object.fromEntries(cols.map(c => [c.name, c]));
const V = {};
for (const v of await figma.variables.getLocalVariablesAsync())
  V[CN[v.variableCollectionId] + '|' + v.name] = v;
const [A, B] = P.cols.map(c => c.name),
  to = v => figma.variables.createVariableAlias(v),
  val = (t, x) =>
    x && x.a ? to(V['Primitives|' + x.a]) : t === 'COLOR' ? rgba(x) : x;
let writes = 0;
const made = [];
const same = (a, b) =>
  a && typeof a === 'object'
    ? a.type
      ? a.id === b?.id
      : b &&
        !b.type &&
        ['r', 'g', 'b', 'a'].every(
          k => Math.abs((a[k] ?? 1) - (b[k] ?? 1)) < 0.002
        )
    : typeof a === 'number'
      ? Math.abs(a - b) < 0.001
      : a === b;
const set = (v, m, x) => {
  if (!same(x, v.valuesByMode[m])) {
    v.setValueForMode(m, x);
    writes++;
  }
};
// a font variable wants every font loaded that its texts show in any mode, the stand-ins for rare letters too; the error names them
const loaded = async f => {
  for (let k = 0; ; k++)
    try {
      return f();
    } catch (e) {
      const m = [
        ...String(e.message).matchAll(/family: "([^"]+)", style: "([^"]+)"/g),
      ];
      if (!m.length || k > 30) throw e;
      await Promise.all(
        m.map(([, family, style]) => figma.loadFontAsync({ family, style }))
      );
      fonts.push(...m.map(q => q[1] + ' ' + q[2]));
    }
};
const fonts = [];
const get = (col, n, t) => {
  const k = col + '|' + n;
  if (V[k]) return V[k];
  const v = (V[k] = figma.variables.createVariable(
    n,
    (C[col] ?? { c: COL[col] }).c,
    t
  ));
  v.scopes = [];
  made.push(k);
  return v;
};
let i = FROM;
for (; i < P.vars.length && Date.now() - T0 < BUDGET; i++) {
  const [n, t, a, b, stock, css] = P.vars[i],
    far = get(B, n, t),
    near = get(A, n, t);
  [stock, ...b].forEach((x, j) => set(far, C[B].m[j], val(t, x)));
  set(near, C[A].m[0], to(far));
  a.forEach((x, j) => set(near, C[A].m[j + 1], val(t, x)));
  if (css && !css.startsWith('raw:') && !near.codeSyntax.WEB)
    near.setVariableCodeSyntax('WEB', `var(${css})`);
}
if (i < P.vars.length)
  return {
    from: i,
    of: P.vars.length,
    made: made.length,
    writes,
    ms: Date.now() - T0,
  };
for (const z of P.more)
  if (!V[z.c + '|' + z.n]) {
    const v = get(z.c, z.n, z.t);
    COL[z.c].modes.forEach((m, i) =>
      v.setValueForMode(m.modeId, val(z.t, z.vals ? z.vals[i] : z.stock))
    );
    if (z.s) v.scopes = z.s;
    if (z.css)
      v.setVariableCodeSyntax(
        'WEB',
        z.css.startsWith('raw:') ? z.css.slice(4) : `var(${z.css})`
      );
  }
let linked = 0,
  freed = 0;
const lost = [],
  byId = new Map(Object.values(V).map(v => [v.id, v])),
  ours = new Set(Object.values(C).map(x => x.c.id));
const themed = x =>
  x?.type === 'VARIABLE_ALIAS' &&
  ours.has(byId.get(x.id)?.variableCollectionId);
for (const [k, m, n, stock] of P.links) {
  const v = V[k];
  if (!v) {
    lost.push(k);
    continue;
  }
  const c = COL[CN[v.variableCollectionId]],
    mode = c.modes[m].modeId;
  if (!n && !themed(v.valuesByMode[mode])) continue;
  // no theme changes it any more: back to its stock value
  const go = () =>
    set(v, mode, n ? to(V[A + '|' + n]) : val(v.resolvedType, stock));
  if (c.name === 'Typography') await loaded(go);
  else go();
  if (n) linked++;
  else freed++;
}
// what an earlier version of the themes needed and this one does not
const keep = new Set(P.vars.map(x => x[0])),
  old = Object.entries(V)
    .filter(
      ([k, v]) =>
        (k.startsWith(A + '|') || k.startsWith(B + '|')) && !keep.has(v.name)
    )
    .map(([k]) => k);
pn.remove();
return {
  done: true,
  vars: P.vars.length,
  made: made.length,
  writes,
  linked,
  freed,
  lost: lost.slice(0, 20),
  nlost: lost.length,
  old: old.slice(0, 20),
  nold: old.length,
  fonts,
  ms: Date.now() - T0,
};
