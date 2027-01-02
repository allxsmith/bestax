// use_figma: Figma draws the spread of a shadow only on a layer that clips its content, and some themes draw a box's edge with spread. Turns
// clipping on for every filled layer with a shadow from the themes, unless something in it sticks out: those come back in `out`.
// Set FROM to the page to go on with (0 first), TO to the one to stop before, and DRY to only count. Templates keep their own shadows.
const T0 = Date.now(),
  BUDGET = 90000,
  done = {},
  out = {};
let i = FROM,
  looked = 0;
const names = figma.root.children.map(p => p.name),
  end = names.indexOf('--- TEMPLATES ---'),
  after = names.indexOf('--- DEPRECATED ---');
for (; i < TO && Date.now() - T0 < BUDGET; i++) {
  if ((i >= end && i < after) || names[i] === 'Build') continue;
  const p = figma.root.children[i];
  await figma.setCurrentPageAsync(p);
  for (const x of p.findAllWithCriteria({
    types: ['COMPONENT', 'FRAME', 'INSTANCE', 'SLOT'],
  })) {
    if (
      x.clipsContent !== false ||
      !x.effects?.some(
        e => e.type === 'DROP_SHADOW' && (e.spread || e.boundVariables?.spread)
      ) ||
      !x.fills?.length
    )
      continue;
    looked++;
    const b = x.absoluteBoundingBox;
    if (!b) continue;
    const over = (n, d) => {
      for (const c of n.children ?? []) {
        if (!c.visible) continue;
        const q = c.absoluteBoundingBox;
        if (
          q &&
          (q.x < b.x - 0.6 ||
            q.y < b.y - 0.6 ||
            q.x + q.width > b.x + b.width + 0.6 ||
            q.y + q.height > b.y + b.height + 0.6)
        )
          return c.name;
        const o = d < 6 && !c.clipsContent && over(c, d + 1);
        if (o) return o;
      }
      return null;
    };
    const k =
        p.name +
        ' / ' +
        (x.type === 'COMPONENT' ? x.parent.name : x.name).slice(0, 40),
      o = over(x, 0);
    if (o) {
      (out[k] ??= [0, x.id, o])[0]++;
      continue;
    }
    if (!DRY) x.clipsContent = true;
    done[k] = (done[k] ?? 0) + 1;
  }
}
return { next: i < TO ? i : 'done', looked, done, out, ms: Date.now() - T0 };
