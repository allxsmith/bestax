// Plain names for layers that would carry the name of an HTML tag. Changed on the finished payload, since rules in
// walk.js and layout.mjs look for the tags. runtime/pages/tidy.js has the same list for what is already in the file.
export const WORDS = {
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
export const word = n => {
  const [, t, o] = n.match(/^([a-z0-9]+?)(-offset)?$/) ?? [];
  return t && Object.hasOwn(WORDS, t) ? WORDS[t] + (o ? ' offset' : '') : n;
};
/** Renames every layer of a payload, in place. A layer is an object with a kind (`k`) and a name (`n`). */
export function plainNames(x) {
  if (Array.isArray(x)) x.forEach(plainNames);
  else if (x && typeof x === 'object') {
    if (typeof x.k === 'string' && typeof x.n === 'string') x.n = word(x.n);
    for (const v of Object.values(x)) plainNames(v);
  }
  return x;
}
