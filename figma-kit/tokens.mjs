// Reads every --bulma-* token from the compiled CSS, in light and in dark, and
// writes cache/tokens.json: the variables, text styles and effect styles the
// Figma file holds. Colors are copied as the browser resolves them.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { KIT } from './lib/css.mjs';
execFileSync('node', [join(KIT, 'tokens-probe.mjs')], {
  stdio: ['ignore', 'ignore', 'inherit'],
});
const rows = JSON.parse(
  readFileSync(join(KIT, 'cache/tokens-probe.json'), 'utf8')
);
const by = new Map(rows.map(r => [r.n.replace('--bulma-', ''), r]));
const hex = c => {
  const m = c.match(/[\d.]+/g).map(Number);
  const h = m
    .slice(0, 3)
    .map(v => Math.round(v).toString(16).padStart(2, '0'))
    .join('');
  return (
    '#' +
    h +
    (m.length > 3 && m[3] < 1
      ? Math.round(m[3] * 255)
          .toString(16)
          .padStart(2, '0')
      : '')
  );
};
const HUES = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'text',
];
const SHADES = [
  '00',
  ...Array.from({ length: 20 }, (_, i) => String((i + 1) * 5).padStart(2, '0')),
];
const out = [];
const add = v => out.push(v);
const val = k => {
  const r = by.get(k);
  return r?.l?.color ? [hex(r.l.color), hex(r.d.color)] : null;
};
// --- Primitives: one mode
const prim = new Map(); // hex -> [names], to alias semantics
const addPrim = (n, key) => {
  const v = val(key);
  if (!v) throw new Error('no token ' + key);
  if (v[0] !== v[1]) throw new Error('primitive differs by mode: ' + key);
  add({
    c: 'Primitives',
    n,
    t: 'COLOR',
    v: [v[0]],
    s: [],
    css: `--bulma-${key}`,
  });
  if (!prim.has(v[0])) prim.set(v[0], []);
  prim.get(v[0]).push(n);
};
for (const g of [
  'white',
  'white-bis',
  'white-ter',
  'grey-lighter',
  'grey-light',
  'grey',
  'grey-dark',
  'grey-darker',
  'black-ter',
  'black-bis',
  'black',
])
  addPrim('grey/' + g, g);
for (const h of HUES) for (const s of SHADES) addPrim(`${h}/${s}`, `${h}-${s}`);
for (const h of HUES)
  for (const s of SHADES) addPrim(`${h}/on/${s}`, `${h}-${s}-invert`);
// --- Semantic: light and dark, aliased to a primitive of the same hue when one matches
const alias = (h, hue) => {
  const c = prim.get(h);
  if (!c) return h;
  const plain = c.filter(n => !n.includes('/on/'));
  const pick =
    plain.find(n => hue && n.startsWith(hue + '/')) ??
    plain.find(n => n.startsWith('grey/')) ??
    plain.find(n => n.startsWith('text/'));
  return pick ? { a: pick } : h;
};
const FILL = ['FRAME_FILL', 'SHAPE_FILL'],
  TXT = ['TEXT_FILL'],
  STR = ['STROKE_COLOR'],
  ANY = ['ALL_FILLS', 'STROKE_COLOR', 'EFFECT_COLOR'];
const sem = (n, key, s, hue) => {
  const v = val(key);
  if (!v) return console.error('skip', key);
  add({
    c: 'Semantic',
    n,
    t: 'COLOR',
    v: [alias(v[0], hue), alias(v[1], hue)],
    hex: v,
    s,
    css: `--bulma-${key}`,
  });
};
for (const k of [
  'scheme-main',
  'scheme-main-bis',
  'scheme-main-ter',
  'scheme-invert',
  'scheme-invert-bis',
  'scheme-invert-ter',
])
  sem('scheme/' + k.slice(7), k, ANY);
for (const k of ['background', 'background-hover', 'background-active'])
  sem('surface/' + k, k, FILL);
for (const k of ['border', 'border-weak', 'border-hover', 'border-active'])
  sem('border/' + k, k, [...STR, ...FILL]);
for (const k of ['text', 'text-weak', 'text-strong']) sem('text/' + k, k, ANY);
sem('text/label', 'label-color', TXT);
sem('text/strong', 'strong-color', TXT);
for (const k of ['link-text', 'link-text-hover', 'link-text-active'])
  sem('link/' + k.slice(5), k, ANY, 'link');
sem('code/code', 'code', TXT, 'danger');
sem('code/code-background', 'code-background', FILL);
sem('code/pre', 'pre', TXT);
sem('code/pre-background', 'pre-background', FILL);
sem('surface/body', 'body-background-color', FILL);
sem('surface/hr', 'hr-background-color', FILL);
sem('surface/skeleton', 'skeleton-background', FILL);
sem('surface/loading', 'loading-color', [...STR, ...FILL]);
sem('surface/arrow', 'arrow-color', [...STR, ...FILL]);
for (const h of [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
  'text',
  'white',
  'light',
  'dark',
  'black',
]) {
  const roles = [
    'base',
    'invert',
    'light',
    'light-invert',
    'dark',
    'dark-invert',
    'soft',
    'soft-invert',
    'bold',
    'bold-invert',
    'on-scheme',
  ];
  for (const r of roles) {
    const key = `${h}-${r}`;
    if (val(key)) sem(`${h === 'text' ? 'text-color' : h}/${r}`, key, ANY, h);
  }
}
// shadow colors, per layer, from --bulma-shadow as an element resolves it
const sh = JSON.parse(readFileSync(join(KIT, 'cache/shadows.json'), 'utf8'));
for (const [i, n] of [
  [0, 'ambient'],
  [1, 'edge'],
])
  add({
    c: 'Semantic',
    n: 'shadow/' + n,
    t: 'COLOR',
    v: [hex(sh.light[i].color), hex(sh.dark[i].color)],
    hex: [hex(sh.light[i].color), hex(sh.dark[i].color)],
    s: ['EFFECT_COLOR'],
    css: '--bulma-shadow',
  });
// --- Dimensions
const px = k => parseFloat(by.get(k).l.px);
const dim = (n, v, s, css) =>
  add({ c: 'Dimensions', n, t: 'FLOAT', v: [v], s, css });
const FS = ['FONT_SIZE'],
  WH = ['WIDTH_HEIGHT'],
  GAP = ['GAP'],
  RAD = ['CORNER_RADIUS'];
[48, 40, 32, 24, 20, 16, 12].forEach((v, i) =>
  dim(`size/${i + 1}`, v, FS, `raw:${v / 16}rem`)
);
for (const s of ['small', 'normal', 'medium', 'large'])
  dim(`size/${s}`, px('size-' + s), FS, `--bulma-size-${s}`);
for (const [n, k] of [
  ['small', 'radius-small'],
  ['normal', 'radius'],
  ['medium', 'radius-medium'],
  ['large', 'radius-large'],
  ['rounded', 'radius-rounded'],
])
  dim('radius/' + n, px(k), RAD, '--bulma-' + k);
[0, 4, 8, 12, 16, 24, 48].forEach((v, i) =>
  dim(`spacing/${i}`, v, GAP, `raw:${v / 16}rem`)
);
dim('spacing/block', px('block-spacing'), GAP, '--bulma-block-spacing');
dim('spacing/column-gap', 12, GAP, '--bulma-column-gap');
dim('control/height', px('control-height'), WH, '--bulma-control-height');
dim(
  'control/padding-vertical',
  px('control-padding-vertical'),
  GAP,
  '--bulma-control-padding-vertical'
);
dim(
  'control/padding-horizontal',
  px('control-padding-horizontal'),
  GAP,
  '--bulma-control-padding-horizontal'
);
dim(
  'control/border-width',
  px('control-border-width'),
  ['STROKE_FLOAT'],
  '--bulma-control-border-width'
);
for (const [n, v] of [
  ['tablet', 769],
  ['desktop', 1024],
  ['widescreen', 1216],
  ['fullhd', 1408],
])
  dim('breakpoint/' + n, v, WH, `raw:${v}px`);
// --- Typography
const typ = (n, t, v, s, css) => add({ c: 'Typography', n, t, v: [v], s, css });
typ(
  'family/primary',
  'STRING',
  'Inter',
  ['FONT_FAMILY'],
  '--bulma-family-primary'
);
typ(
  'family/code',
  'STRING',
  'Inconsolata',
  ['FONT_FAMILY'],
  '--bulma-family-code'
);
for (const [n, v] of [
  ['light', 300],
  ['normal', 400],
  ['medium', 500],
  ['semibold', 600],
  ['bold', 700],
  ['extrabold', 800],
])
  typ('weight/' + n, 'FLOAT', v, ['FONT_WEIGHT'], '--bulma-weight-' + n);
// --- Brand
[
  ['hex-1', '#08519c'],
  ['hex-2', '#3182bd'],
  ['hex-3', '#6baed6'],
  ['hex-4', '#bdd7e7'],
].forEach(([n, v]) =>
  add({
    c: 'Brand',
    n: 'brand/' + n,
    t: 'COLOR',
    v: [v],
    s: ['ALL_FILLS', 'STROKE_COLOR'],
    css: 'raw:' + v,
  })
);
// --- Styles
const W = {
  Light: 300,
  Regular: 400,
  Medium: 500,
  'Semi Bold': 600,
  Bold: 700,
  'Extra Bold': 800,
};
const text = [];
const SZ = { 1: 48, 2: 40, 3: 32, 4: 24, 5: 20, 6: 16, 7: 12 };
for (let i = 1; i <= 6; i++)
  text.push({
    n: `Title/is-${i}`,
    fam: 'Inter',
    st: 'Extra Bold',
    w: 'extrabold',
    size: SZ[i],
    sv: `size/${i}`,
    lh: 112.5,
  });
for (let i = 1; i <= 6; i++)
  text.push({
    n: `Subtitle/is-${i}`,
    fam: 'Inter',
    st: 'Regular',
    w: 'normal',
    size: SZ[i],
    sv: `size/${i}`,
    lh: 125,
  });
for (let i = 1; i <= 7; i++)
  for (const [st, w] of [
    ['Regular', 'normal'],
    ['Medium', 'medium'],
    ['Semi Bold', 'semibold'],
    ['Bold', 'bold'],
  ])
    text.push({
      n: `Text/size-${i}/${w}`,
      fam: 'Inter',
      st,
      w,
      size: SZ[i],
      sv: `size/${i}`,
      lh: 150,
    });
for (const [n, size, sv] of [
  ['small', 12, 'size/7'],
  ['normal', 14, null],
  ['medium', 16, 'size/6'],
])
  text.push({
    n: `Code/${n}`,
    fam: 'Inconsolata',
    st: 'Regular',
    w: 'normal',
    size,
    sv,
    lh: 150,
  });
const effects = [
  {
    n: 'Shadow/default',
    layers: sh.light.map((l, i) => ({
      x: l.x,
      y: l.y,
      blur: l.blur,
      spread: l.spread,
      cv: 'shadow/' + ['ambient', 'edge'][i],
    })),
  },
];
writeFileSync(
  join(KIT, 'cache/tokens.json'),
  JSON.stringify({ vars: out, text, effects }, null, 1)
);
const n = {};
for (const v of out) n[v.c] = (n[v.c] ?? 0) + 1;
console.log(n, text.length, 'text styles', effects.length, 'effects');
const dup = out.map(v => v.c + v.n).filter((x, i, a) => a.indexOf(x) !== i);
if (dup.length) throw new Error('duplicate names ' + dup);
