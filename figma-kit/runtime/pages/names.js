// use_figma: gives the layers of imported drawings a name that says something, where Figma's import left its own. Run it over
// the file when nobody else writes to it. Safe to run again. Set first: const FROM = 0; the index of the page to start
// at. What does not fit in the time budget comes back as next. It never goes into an instance.
figma.skipInvisibleInstanceChildren = true;
const NAMES = {
  Group: 'shapes',
  Vector: 'shape',
  'Clip path group': 'clipped shapes',
  'Mask group': 'masked shapes',
  Frame: 'drawing',
  Slot: 'slot',
};
const T0 = Date.now(),
  P = figma.root.children,
  out = { renamed: {}, next: null };
for (let i = FROM; i < P.length; i++) {
  if (Date.now() - T0 > 50e3) {
    out.next = i;
    break;
  }
  await figma.setCurrentPageAsync(P[i]);
  let n = 0;
  const go = x => {
    const name = NAMES[x.name];
    if (name && x.type !== 'INSTANCE') {
      x.name = name;
      n++;
    }
    if (x.type !== 'INSTANCE' && 'children' in x) x.children.forEach(go);
  };
  P[i].children.forEach(go);
  if (n) out.renamed[P[i].name] = n;
}
return out;
