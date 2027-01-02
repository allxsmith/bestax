// use_figma: run once over the file when nobody else writes to it. Safe to run again.
// Set the section first, its divider and the one after it: const FROM = '--- FORM CONTROLS ---', TO = '--- LAYOUT ---';  DRY = true only counts.
// (By section, because two pages are called Changelog.)
//   layers with the name of an HTML tag get a word a designer knows (the same words as nameOf in lib/walk.js)
//   an underline sits where a browser draws it (see runtime/NOTES.md)
//   no shadow shows through a see-through box, as in a browser
// It never goes into an instance: what its component has, the instance shows.
const WORDS = {
  p: 'paragraph',
  span: 'text',
  div: 'box',
  li: 'item',
  ul: 'list',
  ol: 'list',
  a: 'link',
  td: 'cell',
  th: 'header cell',
  tr: 'row',
  thead: 'table head',
  tbody: 'table body',
  tfoot: 'table foot',
  img: 'picture',
  b: 'strong',
  em: 'emphasis',
  i: 'emphasis',
  hr: 'line',
  dl: 'list',
  dt: 'term',
  dd: 'description',
  h1: 'heading',
  h2: 'heading',
  h3: 'heading',
  h4: 'heading',
  h5: 'heading',
  h6: 'heading',
  svg: 'graphic',
  nav: 'navigation',
  aside: 'side',
  main: 'main',
  pre: 'code block',
  blockquote: 'quote',
  figcaption: 'caption',
};
const word = n => {
  const [, t, o] = n.match(/^([a-z0-9]+?)(-offset)?$/) ?? [];
  return t && WORDS[t] ? WORDS[t] + (o ? ' offset' : '') : null;
};
const OWN = { LinkButton: 0.2 }; // pages whose underlines have a distance of their own, in em; the templates with one are drawn again instead
const all = [];
if (!DRY)
  for (const s of await figma.getLocalEffectStylesAsync())
    if (s.effects.some(e => e.showShadowBehindNode))
      s.effects = s.effects.map(e =>
        e.type === 'DROP_SHADOW' ? { ...e, showShadowBehindNode: false } : e
      );
const P = [...figma.root.children],
  at = n => P.findIndex(p => p.name === n);
for (const page of P.slice(at(FROM) + 1, at(TO))) {
  const PAGE = page.name;
  await figma.setCurrentPageAsync(page);
  const out = { page: PAGE, layers: 0, named: 0, shadows: 0, underlines: 0 };
  const stack = [...page.children];
  while (stack.length) {
    const x = stack.pop();
    out.layers++;
    const w = /^(COMPONENT|COMPONENT_SET|SLOT)$/.test(x.type)
      ? null
      : word(x.name);
    if (w && w !== x.name) {
      out.named++;
      if (!DRY) x.name = w;
    }
    if (x.type === 'INSTANCE') continue;
    if (x.type === 'TEXT' && x.textDecoration !== 'NONE')
      for (const g of x.getStyledTextSegments([
        'textDecoration',
        'textDecorationOffset',
        'fontSize',
        'fontName',
      ]))
        if (
          g.textDecoration === 'UNDERLINE' &&
          g.textDecorationOffset?.unit === 'AUTO'
        ) {
          out.underlines++;
          if (DRY) continue;
          await figma.loadFontAsync(g.fontName);
          x.setRangeTextDecorationOffset(g.start, g.end, {
            unit: 'PIXELS',
            value: OWN[PAGE]
              ? +(OWN[PAGE] * g.fontSize).toFixed(2)
              : Math.max(1, Math.round(g.fontSize / 16)),
          });
          x.setRangeTextDecorationThickness(g.start, g.end, {
            unit: 'PIXELS',
            value: Math.max(1, Math.round(g.fontSize * 0.078)),
          });
        }
    if (
      'effects' in x &&
      !x.effectStyleId /* setting them would cut the link to the style */ &&
      x.effects.some(e => e.type === 'DROP_SHADOW' && e.showShadowBehindNode)
    ) {
      out.shadows++;
      if (!DRY)
        x.effects = x.effects.map(e =>
          e.type === 'DROP_SHADOW' ? { ...e, showShadowBehindNode: false } : e
        );
    }
    if ('children' in x) stack.push(...x.children);
  }
  all.push(out);
}
return all;
