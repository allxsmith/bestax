// use_figma: run once over the file when nobody else writes to it. Safe to run again.
// Set PAGES first, to the page names of this call: const PAGES = ['Button', 'Card'];  DRY = true only counts.
//   layers with the name of an HTML tag get a word a designer knows (the same words as nameOf in lib/walk.js)
//   no shadow shows through a see-through box, as in a browser
// It never goes into an instance: what its component has, the instance shows.
const WORDS = { p: 'paragraph', span: 'text', div: 'box', li: 'item', ul: 'list', ol: 'list', a: 'link', td: 'cell', th: 'header cell', tr: 'row', thead: 'table head', tbody: 'table body', tfoot: 'table foot', img: 'picture', b: 'strong', em: 'emphasis', i: 'emphasis', hr: 'line', dl: 'list', dt: 'term', dd: 'description', h1: 'heading', h2: 'heading', h3: 'heading', h4: 'heading', h5: 'heading', h6: 'heading', svg: 'graphic', nav: 'navigation', aside: 'side', main: 'main', pre: 'code block', blockquote: 'quote', figcaption: 'caption' };
const word = n => { const [, t, o] = n.match(/^([a-z0-9]+?)(-offset)?$/) ?? []; return t && WORDS[t] ? WORDS[t] + (o ? ' offset' : '') : null; };
const all = [];
for (const PAGE of PAGES) {
  const page = figma.root.children.find(p => p.name === PAGE); if (!page) { all.push({ page: PAGE, missing: true }); continue; } await figma.setCurrentPageAsync(page);
  const out = { page: PAGE, layers: 0, named: 0, shadows: 0 }; const stack = [...page.children];
  while (stack.length) { const x = stack.pop(); out.layers++;
    const w = x.type === 'COMPONENT' || x.type === 'COMPONENT_SET' ? null : word(x.name); if (w && w !== x.name) { out.named++; if (!DRY) x.name = w; }
    if (x.type === 'INSTANCE') continue;
    if ('effects' in x && x.effects.some(e => e.type === 'DROP_SHADOW' && e.showShadowBehindNode)) { out.shadows++; if (!DRY) x.effects = x.effects.map(e => e.type === 'DROP_SHADOW' ? { ...e, showShadowBehindNode: false } : e); }
    if ('children' in x) stack.push(...x.children); }
  all.push(out);
}
return all;
