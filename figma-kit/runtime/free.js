// use_figma: lets the icons and words of placed copies follow their component again. A copy whose icon was swapped holds on to
// a color that a script wrote into it, also when that is the color its own variant has, and then shows it in every state.
// build.js and copies.js write no such color since. Set the pages first, by id: const PAGES = ['21:2'], LOST = false.
// Documentation frames are left out, because they are drawn from nothing each time. What does not fit in the time budget comes
// back as left, as 'id#copy'.
// It also finds copies that show the color of the icon itself: Figma does that after a reset, or when a copy is given the icon
// it already has. Set LOST to true to take only those. Both get their icon by way of another one. held counts copies where that did
// not help, which keep the color as it is written.
figma.skipInvisibleInstanceChildren = false; // an icon that is switched off in the component still has its color
const T0 = Date.now(),
  BUDGET = 75000,
  ICONS = ['3:873', '3:333']; // folder and book, one of them is always another icon
for (const style of ['Regular', 'Medium', 'Semi Bold', 'Bold', 'Italic'])
  await figma.loadFontAsync({ family: 'Inter', style });
for (const style of ['Regular', 'Medium', 'SemiBold', 'Bold'])
  await figma.loadFontAsync({ family: 'Inconsolata', style });
for (const id of ICONS) await figma.getNodeByIdAsync(id);
const color = q =>
  Array.isArray(q?.fills) && q.fills.length === 1
    ? q.fills[0].boundVariables?.color?.id
    : undefined;
const shape = i =>
  i
    .findAllWithCriteria({ types: ['VECTOR', 'BOOLEAN_OPERATION'] })
    .find(v => v.fills.length);
/** The layers of an instance that its own properties set, not those of an instance inside it: [layer, property]. */
const layers = (x, type, prop) =>
  x
    .findAllWithCriteria({ types: [type] })
    .map(q => [q, q.componentPropertyReferences?.[prop]])
    .filter(([q, key]) => {
      if (!key) return false;
      let p = q.parent;
      while (p && p.id !== x.id && p.type !== 'INSTANCE') p = p.parent;
      return p?.id === x.id;
    });
const bases = new Map();
/** The paints of the same layer in the component itself. */
const base = (main, type, prop, key) => {
  const k = main.id + key;
  if (!bases.has(k)) {
    const q = layers(main, type, prop).find(l => l[1] === key)?.[0];
    bases.set(k, type === 'TEXT' ? q : q && shape(q));
  }
  return bases.get(k);
};
const done = {},
  lost = {},
  held = [],
  errors = [],
  left = [];
for (const entry of PAGES) {
  if (Date.now() - T0 > BUDGET) {
    left.push(entry);
    continue;
  }
  const [id, from] = entry.split('#'),
    page = await figma.getNodeByIdAsync(id);
  await figma.setCurrentPageAsync(page);
  const tops = page.children.filter(
    c => !/^(Docs$|Axes \/|Label \/|try \/)/.test(c.name)
  );
  // copies that stand by themselves come before those inside another copy, which may follow them
  const all = tops
    .flatMap(c => c.findAllWithCriteria?.({ types: ['INSTANCE'] }) ?? [])
    .map(x => x.id)
    .sort((a, b) => (a[0] === 'I') - (b[0] === 'I'));
  let i = +(from ?? 0);
  for (; i < all.length && Date.now() - T0 < BUDGET; i++) {
    const x = await figma.getNodeByIdAsync(all[i]),
      main = x && !x.removed && x.mainComponent;
    if (!main || /^Icon\//.test(main.name)) continue;
    const set = main.parent.type === 'COMPONENT_SET' ? main.parent : main,
      count = (to, key) => {
        const where = `${page.name} < ${set.name} ${key.split('#')[0]}`;
        to[where] = (to[where] ?? 0) + 1;
      };
    try {
      const wrote = new Set();
      for (const o of x.overrides)
        if (o.overriddenFields.includes('fills')) wrote.add(o.id);
      if (wrote.size)
        for (const [q, key] of layers(x, 'TEXT', 'characters')) {
          const own = base(main, 'TEXT', 'characters', key);
          if (!wrote.has(q.id) || !color(own) || color(own) !== color(q))
            continue;
          q.fills = own.fills;
          count(done, key);
        }
      for (const [q, key] of layers(x, 'INSTANCE', 'mainComponent')) {
        const own = color(base(main, 'INSTANCE', 'mainComponent', key)),
          glyph = own && shape(q);
        if (!glyph) continue;
        const now = x.componentProperties[key].value,
          is = color(glyph),
          written = wrote.has(glyph.id) && is === own,
          stale =
            !wrote.has(glyph.id) &&
            is !== own &&
            is === color(shape(q.mainComponent));
        if (!(written && !LOST) && !stale) continue;
        if (written) q.resetOverrides();
        x.setProperties({ [key]: ICONS.find(k => k !== now) });
        x.setProperties({ [key]: now });
        count(stale ? lost : done, key);
        const right = () =>
          color(
            shape(
              layers(x, 'INSTANCE', 'mainComponent').find(l => l[1] === key)[0]
            )
          ) === own;
        if (right()) continue;
        // a few hold on to it even then, until they were another variant
        const axes = Object.keys(main.variantProperties ?? {}),
          differs = v =>
            axes.filter(
              a => v.variantProperties[a] !== main.variantProperties[a]
            ),
          near = axes.length
            ? set.children.find(v => differs(v).length === 1)
            : undefined;
        if (near) {
          const [a] = differs(near);
          x.setProperties({ [a]: near.variantProperties[a] });
          x.setProperties({ [a]: main.variantProperties[a] });
        }
        if (right()) continue;
        // the color is right again, and stays the same in other variants
        const paints = base(main, 'INSTANCE', 'mainComponent', key).fills;
        for (const v of layers(x, 'INSTANCE', 'mainComponent')
          .find(l => l[1] === key)[0]
          .findAllWithCriteria({ types: ['VECTOR', 'BOOLEAN_OPERATION'] }))
          if (v.fills.length) v.fills = paints;
        held.push(x.id + ' ' + key);
      }
    } catch (e) {
      errors.push(`${page.name} ${all[i]}: ${String(e.message).slice(0, 120)}`);
    }
  }
  if (i < all.length) left.push(`${id}#${i}`);
}
return {
  ms: Date.now() - T0,
  left,
  done,
  lost,
  held: [held.length, ...held.slice(0, 8)],
  errors: errors.slice(0, 20),
};
