// use_figma: ties the title styles and the shadow style to the sizes and fonts a theme can change. Run it once after runtime/themes.js; running it again changes nothing.
const cols = Object.fromEntries(
    (await figma.variables.getLocalVariableCollectionsAsync()).map(c => [
      c.id,
      c.name,
    ])
  ),
  V = {};
for (const v of await figma.variables.getLocalVariablesAsync())
  V[cols[v.variableCollectionId] + '|' + v.name] = v;
const fonts = [],
  loaded = async f => {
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
const wrong = [];
let set = 0;
for (const s of await figma.getLocalTextStylesAsync()) {
  const n = s.name.match(/^Title\/is-(\d)$/)?.[1];
  if (!n) continue;
  await figma.loadFontAsync(s.fontName);
  for (const [field, name] of [
    ['fontFamily', 'family/title'],
    ['fontWeight', 'weight/title'],
    ['letterSpacing', 'tracking/title-' + n],
  ]) {
    const v = V['Typography|' + name];
    if (!v) {
      wrong.push(name);
      continue;
    }
    if (s.boundVariables?.[field]?.id === v.id) continue;
    await loaded(() => s.setBoundVariable(field, v));
    set++;
  }
}
const sh = (await figma.getLocalEffectStylesAsync()).find(
  s => s.name === 'Shadow/default'
);
let fx = [...sh.effects];
fx = fx.map((e, i) => {
  const l = ['ambient', 'edge'][i];
  for (const [field, k] of [
    ['offsetX', 'x'],
    ['offsetY', 'y'],
    ['radius', 'blur'],
    ['spread', 'spread'],
  ]) {
    const v = V[`Dimensions|shadow/${l}-${k}`];
    if (!v) {
      wrong.push(k);
      continue;
    }
    if (e.boundVariables?.[field]?.id !== v.id) {
      e = figma.variables.setBoundVariableForEffect(e, field, v);
      set++;
    }
  }
  return e;
});
sh.effects = fx;
return {
  set,
  wrong,
  fonts,
  title: (await figma.getLocalTextStylesAsync())
    .filter(s => s.name.startsWith('Title/'))
    .map(s => [
      s.name,
      s.fontName,
      s.letterSpacing,
      Object.keys(s.boundVariables),
    ]),
  shadow: sh.effects.map(e => [
    e.offset,
    e.radius,
    e.spread,
    Object.keys(e.boundVariables),
  ]),
};
