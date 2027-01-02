// The ready-made themes as modes of the Figma file.
//   node themes.mjs pull [commit]   read the stylesheets, from this checkout or from a commit that is not merged
//   node themes.mjs tokens          what every global token is in each theme, light and dark: cache/themes/tokens.json
//   node themes.mjs payload         the variables of both theme collections for runtime/themes.js: cache/themes/payload.svg
import { createRequire } from 'node:module';
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { KIT, ROOT, buildCss } from './lib/css.mjs';
import { toSvg } from './lib/payload.mjs';
import {
  COLLECTIONS,
  fits,
  looks,
  plain,
  pull,
  sizes,
  themes,
  tokens as read24,
  type,
  unpack,
} from './lib/themes.mjs';
const [, , cmd, ...rest] = process.argv;
const hex = c => {
  const m = c.match(/[\d.]+/g).map(Number);
  return (
    '#' +
    m
      .slice(0, 3)
      .map(v => Math.round(v))
      .concat(Math.round((m[3] ?? 1) * 255))
      .map(v => v.toString(16).padStart(2, '0'))
      .join('')
  );
};

async function tokens() {
  const { chromium } = createRequire(join(ROOT, 'bulma-ui/package.json'))(
    'playwright'
  );
  const T = JSON.parse(readFileSync(join(KIT, 'cache/tokens.json'), 'utf8'));
  const sem = T.vars
    .filter(v => v.c === 'Semantic' && !v.n.startsWith('shadow/'))
    .map(v => [v.n, v.css]);
  const b = await chromium.launch(),
    p = await b.newPage();
  await p.setContent(
    `<!doctype html><html data-theme="light"><head><style>${readFileSync(await buildCss(), 'utf8')}</style><style id="theme"></style><style>*{transition:none!important}</style></head><body><div id="x" style="position:absolute;font-size:16px"></div></body></html>`
  );
  const read = (css, mode) =>
    p.evaluate(
      ([css, mode, sem]) => {
        document.getElementById('theme').textContent = css;
        document.documentElement.dataset.theme = mode;
        const x = document.getElementById('x'),
          s = getComputedStyle(x),
          c = {};
        for (const [n, v] of sem) {
          x.style.color = 'rgb(1, 2, 3)';
          x.style.color = `var(${v})`;
          c[n] = s.color;
        }
        const px = {};
        for (const v of [
          'radius-small',
          'radius',
          'radius-medium',
          'radius-large',
          'control-border-width',
          'control-height',
          'control-padding-horizontal',
          'focus-width',
          'focus-offset',
        ]) {
          x.style.width = `var(--bulma-${v})`;
          px[v] = parseFloat(s.width);
        }
        x.style.width = '';
        x.style.boxShadow = 'var(--bulma-shadow)';
        const shadow = s.boxShadow;
        x.style.boxShadow = '';
        return { c, px, shadow };
      },
      [css, mode, sem]
    );
  const layers = v =>
    v.split(/,(?![^(]*\))/).map(l => {
      const color = l.match(/(rgba?|color)\([^)]*\)/)[0];
      const [x, y, blur, spread] = l
        .replace(color, '')
        .match(/-?[\d.]+px/g)
        .map(parseFloat);
      return { x, y, blur, spread, color: hex(color) };
    });
  const out = {};
  for (const t of [{ id: 'bestax', css: '' }, ...themes()]) {
    const l = await read(t.css, 'light'),
      d = await read(t.css, 'dark');
    out[t.id] = {
      type: type(t.css),
      px: l.px,
      pxDark: JSON.stringify(l.px) === JSON.stringify(d.px) ? undefined : d.px,
      shadow: [layers(l.shadow), layers(d.shadow)],
      colors: Object.fromEntries(
        sem.map(([n]) => [n, [hex(l.c[n]), hex(d.c[n])]])
      ),
    };
  }
  await b.close();
  writeFileSync(
    join(KIT, 'cache/themes/tokens.json'),
    JSON.stringify(out, null, 1)
  );
  for (const [id, t] of Object.entries(out))
    console.log(
      id.padEnd(14),
      JSON.stringify(t.type),
      JSON.stringify(t.px),
      t.pxDark ? 'dark ' + JSON.stringify(t.pxDark) : '',
      JSON.stringify(t.shadow[0])
    );
  const stock = T.vars
    .filter(
      v =>
        v.c === 'Semantic' &&
        out.bestax.colors[v.n] &&
        v.hex.map(h => (h.length === 7 ? h + 'ff' : h)).join() !==
          out.bestax.colors[v.n].join()
    )
    .map(v => v.n);
  console.log(
    'stock values that differ from the kit:',
    stock.length,
    stock.slice(0, 5)
  );
  const key = n =>
      Object.values(out)
        .map(t => t.colors[n].join())
        .join(),
    by = {};
  for (const [n] of sem) (by[key(n)] ??= []).push(n);
  console.log(
    sem.length,
    'tokens,',
    Object.keys(by).length,
    'different ones; equal in every theme:',
    JSON.stringify(Object.values(by).filter(a => a.length > 1))
  );
}
/** Every color or size that some theme changes gets a variable in both collections, and the variable that components use points at it. Equal ones share. */
function payload() {
  const T = JSON.parse(readFileSync(join(KIT, 'cache/tokens.json'), 'utf8')),
    L = looks(),
    K = read24(),
    full = h => (h.length === 7 ? h + 'ff' : h);
  const vars = [],
    links = [],
    by = new Map(),
    names = new Set();
  let gaps = 0;
  const add = (type, name, values, stock, css) => {
    const key = type + JSON.stringify(values) + JSON.stringify(stock);
    const had = by.get(key);
    if (had) return had;
    let n = name,
      i = 2;
    while (names.has(n)) n = `${name}-${i++}`;
    names.add(n);
    by.set(key, n);
    vars.push([n, type, values.slice(1, 9), values.slice(9), stock, css]);
    return n;
  };
  const color = (name, pair, stock, th, css) => {
    for (const [i, m] of ['light', 'dark'].entries()) {
      const own = full(pair[i]),
        v = [
          own,
          ...th.slice(i * 12, i * 12 + 12).map(h => {
            if (h !== '-') return h;
            gaps++;
            return own;
          }),
        ];
      links.push([
        `Semantic|${name}`,
        i,
        v.every(h => h === own)
          ? null
          : add('COLOR', `${m}/${name}`, v, stock[i], css),
        stock[i],
      ]);
    }
  };
  const ids = themes().map(t => t.id);
  const read = f => JSON.parse(readFileSync(join(KIT, 'registry', f), 'utf8')),
    files = readdirSync(join(KIT, 'registry')).filter(
      f => f.endsWith('.vars.json') && !/^template-/.test(f)
    ),
    known = {};
  for (const [n, th] of Object.entries(L)) {
    const v = T.vars.find(v => v.c === 'Semantic' && v.n === n);
    if (v) (known[v.hex.map(full).join()] ??= []).push(th);
  }
  for (const f of files)
    for (const o of read(f))
      if (!o.c && o.th)
        (known[[full(o.l), full(o.d)].join()] ??= []).push(unpack(o.th));
  /** A theme in which a color was not seen takes it from another color with the same stock values that agrees everywhere else, the fullest first. */
  const fill = (pair, th) => {
    if (!th.includes('-')) return th;
    const left = t => t.filter(h => h === '-').length,
      all = (known[pair.map(full).join()] ?? [])
        .filter(t => fits(t, th))
        .sort((a, b) => left(a) - left(b));
    for (const t of all)
      if (fits(t, th)) th = th.map((h, i) => (h === '-' ? t[i] : h));
    return th;
  };
  for (const v of T.vars.filter(v => v.c === 'Semantic')) {
    const layer = ['shadow/ambient', 'shadow/edge'].indexOf(v.n);
    color(
      v.n,
      v.hex,
      v.v,
      layer < 0
        ? L[v.n]
        : [0, 1].flatMap(m =>
            ids.map(id => K[id].shadow[m][layer]?.color ?? '#00000000')
          ),
      v.css
    );
  }
  const more = []; // what has to be there before a layer can take it
  const SC = {
    text: ['TEXT_FILL', 'SHAPE_FILL'],
    icon: ['SHAPE_FILL', 'TEXT_FILL', 'FRAME_FILL'],
    bg: ['FRAME_FILL', 'SHAPE_FILL'],
    border: ['STROKE_COLOR', 'FRAME_FILL', 'SHAPE_FILL'],
    shadow: ['EFFECT_COLOR'],
    grad: ['FRAME_FILL', 'SHAPE_FILL'],
  }; // as in build.js
  const seen = new Set();
  let without = 0;
  for (const f of readdirSync(join(KIT, 'registry')).filter(
    f => f.endsWith('.vars.json') && !/^template-/.test(f)
  ))
    for (const o of JSON.parse(
      readFileSync(join(KIT, 'registry', f), 'utf8')
    )) {
      if (o.c || seen.has(o.n)) continue;
      if (!o.th) {
        without++;
        continue;
      }
      seen.add(o.n);
      const stock = [o.al ? { a: o.al } : o.l, o.ad ? { a: o.ad } : o.d];
      more.push({
        c: 'Semantic',
        n: o.n,
        t: 'COLOR',
        vals: stock,
        s: o.s ?? SC[o.role] ?? ['ALL_FILLS'],
      });
      color(o.n, [o.l, o.d], stock, fill([o.l, o.d], unpack(o.th)), o.css);
    }
  for (const z of [...sizes(), ...ownSizes()]) {
    more.push({
      c: z.c,
      n: z.n,
      t: z.t ?? 'FLOAT',
      stock: z.v[0],
      s: z.s,
      css: z.css,
    });
    links.push([
      `${z.c}|${z.n}`,
      0,
      z.v.every(x => x === z.v[0])
        ? null
        : add(z.t ?? 'FLOAT', z.n, z.v, z.v[0], z.css),
      z.v[0],
    ]);
  }
  const P = {
    component: 'themes',
    cols: COLLECTIONS.map(c => ({
      name: c.name,
      modes: [c.first, ...c.ids.map(i => themes().find(t => t.id === i).name)],
    })),
    vars,
    more,
    links,
  };
  mkdirSync(join(KIT, 'cache/themes'), { recursive: true });
  writeFileSync(join(KIT, 'cache/themes/payload.json'), JSON.stringify(P));
  writeFileSync(join(KIT, 'cache/themes/payload.svg'), toSvg(P));
  console.log(
    `${vars.length} variables in each collection, ${links.filter(l => l[2]).length} links, ${links.filter(l => !l[2]).length} that no theme changes, ${without} component colors not seen in the themes yet, ${gaps} looks missing, ${Math.round(JSON.stringify(P).length / 1024)} KB`
  );
}
/** Sizes that belong to one component, from registry/<Name>.sizes.json. */
function ownSizes() {
  return readdirSync(join(KIT, 'registry'))
    .filter(f => f.endsWith('.sizes.json'))
    .flatMap(f => JSON.parse(readFileSync(join(KIT, 'registry', f), 'utf8')));
}
if (cmd === 'payload') payload();
else if (cmd === 'pull')
  console.log((await pull(rest[0])).map(t => t.name).join(', '));
else if (cmd === 'tokens') await tokens();
else console.log('pull [commit] | tokens | payload');
