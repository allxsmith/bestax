// The ready-made themes of bestax.io (docs/static/themes/*.css): where their
// stylesheets come from, and the order Figma shows them in.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { KIT, ROOT } from './css.mjs';

const CSS = 'docs/static/themes',
  LIST = 'docs/src/components/ThemeGallery/themes.mjs';
const CACHE = join(KIT, 'cache/themes'),
  FILE = join(KIT, 'registry/themes.json');

/** A collection holds ten modes at most on Figma's Professional plan, and there are thirteen looks with the stock one.
 * So there are two collections, and `Theme` reads from `More themes` while it is on its first mode. */
export const COLLECTIONS = [
  {
    name: 'Theme',
    first: 'Bestax',
    ids: [
      'fennel',
      'depot',
      'butter',
      'daylight',
      'brook',
      'ember',
      'studio',
      'berry',
    ],
  },
  {
    name: 'More themes',
    first: 'None',
    ids: ['mono', 'volt', 'nightfall', 'high-contrast'],
  },
];

/** Reads the stylesheets from this checkout, or from a commit that is not merged yet. */
export async function pull(ref) {
  mkdirSync(CACHE, { recursive: true });
  const git = (...a) =>
    execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 });
  const read = ref
    ? p => git('show', `${ref}:${p}`)
    : p => readFileSync(join(ROOT, p), 'utf8');
  writeFileSync(join(CACHE, 'themes.mjs'), read(LIST));
  const { THEMES } = await import(join(CACHE, 'themes.mjs') + '?' + Date.now());
  const known = COLLECTIONS.flatMap(c => c.ids),
    odd = [
      ...THEMES.map(t => t.id).filter(i => !known.includes(i)),
      ...known.filter(i => !THEMES.some(t => t.id === i)),
    ];
  if (odd.length)
    throw new Error(
      `lib/themes.mjs and the site disagree on ${odd.join(', ')}`
    );
  for (const t of THEMES)
    writeFileSync(join(CACHE, t.id + '.css'), read(`${CSS}/${t.id}.css`));
  writeFileSync(
    FILE,
    JSON.stringify(
      {
        from: ref ? git('rev-parse', ref).trim() : 'checkout',
        themes: THEMES.map(({ id, name, line, bestFor, packages, fonts }) => ({
          id,
          name,
          line,
          bestFor,
          packages,
          fonts,
        })),
      },
      null,
      1
    ) + '\n'
  );
  return THEMES;
}

/** The themes in the order of their modes, each with its stylesheet. Empty before the first pull. */
export function themes() {
  if (!existsSync(FILE)) return [];
  const all = JSON.parse(readFileSync(FILE, 'utf8')).themes;
  return COLLECTIONS.flatMap(c => c.ids).map(id => ({
    ...all.find(t => t.id === id),
    css: readFileSync(join(CACHE, id + '.css'), 'utf8'),
  }));
}

/** The stylesheet with its fonts left out, so every box keeps its place while the colors are read. What is set in the title's own font says so. */
export const plain = css =>
  css
    .replace(/--bulma-family-primary:[^;]*;/g, '')
    .replace(/^\.button \{/m, '.button:not(.is-small, .is-medium, .is-large) {') // the specs name the normal size, and its class would win over the theme's rule
    .replace(
      /(\.title\s*\{)([^}]*)\}/g,
      (_, a, b) =>
        `${a}${b.replace(/(font-family|font-weight|letter-spacing|font-variation-settings):[^;]*;/g, '')}}`
    );

/** What a theme does to type: its text font, and the font, weight and tracking of `.title`. */
export function type(css) {
  const first = v =>
      v
        ?.split(',')[0]
        .trim()
        .replace(/^['"]|['"]$/g, '')
        .replace(/ Variable$/, ''),
    title = css.match(/\.title\s*\{([^}]*)\}/)?.[1] ?? '',
    of = p => title.match(new RegExp(`${p}:\\s*([^;]+);`))?.[1].trim();
  const text =
    first(css.match(/--bulma-family-primary:\s*([^;]+);/)?.[1]) ?? 'Inter';
  return {
    text,
    title: first(of('font-family')) ?? text,
    weight: +(of('font-weight') ?? 800),
    tracking: parseFloat(of('letter-spacing') ?? '0'),
  };
}

// ---------- the 24 looks of a color: every theme in light, then every theme in dark ----------
const FILE_TOKENS = join(CACHE, 'tokens.json');
/** What `node themes.mjs tokens` read, by theme. */
export const tokens = () =>
  existsSync(FILE_TOKENS)
    ? JSON.parse(readFileSync(FILE_TOKENS, 'utf8'))
    : null;
/** The looks of each Semantic token, { name: [24 colors] }. */
export function looks() {
  const t = tokens();
  if (!t) return {};
  const all = Object.entries(t)
    .filter(([k]) => k !== 'bestax')
    .map(x => x[1]);
  const L = Object.fromEntries(
    Object.keys(t.bestax.colors).map(n => [
      n,
      [0, 1].flatMap(i => all.map(x => x.colors[n][i])),
    ])
  );
  ['shadow/ambient', 'shadow/edge'].forEach((n, k) => {
    L[n] = [0, 1].flatMap(i =>
      all.map(x => x.shadow[i][k]?.color ?? '#00000000')
    );
  });
  return L;
}
/** '-' is a look that was not seen. */
export const fits = (a, b) =>
  !a || !b || a.every((h, i) => h === '-' || b[i] === '-' || h === b[i]);
const FILE_SHARED = join(KIT, 'registry/shared.json');
/** Colors that are a token's in stock and not in every theme, and that several components have: { n, l, d, al, ad, role, th }. */
export const shared = () =>
  existsSync(FILE_SHARED) ? JSON.parse(readFileSync(FILE_SHARED, 'utf8')) : [];
export const join24 = (a, b) =>
  !a ? b : !b ? a : a.map((h, i) => (h === '-' ? b[i] : h));
/** In the registry a color is short, and 24 of them are one line. */
export const pack = a =>
  a
    .map(h =>
      h.length === 9 && h.endsWith('ff') ? h.slice(1, 7) : h.replace('#', '')
    )
    .join(' ');
export const unpack = s =>
  s
    .split(' ')
    .map(h => (h === '-' ? h : '#' + (h.length === 6 ? h + 'ff' : h)));

// ---------- sizes ----------
/** What a theme changes beside colors, by name: [stock, ...themes]. The names are variables of the collection in front. */
export function sizes() {
  if (!tokens()) return [];
  const list = themes(),
    em = i => !i || !/--bulma-radius-medium:/.test(list[i - 1].css),
    t = Object.values(tokens()),
    px = k => t.map(x => x.px[k]),
    layer = (i, k) => t.map(x => x.shadow[0][i]?.[k] ?? 0),
    hc = (stock, other) =>
      Object.keys(tokens()).map(id => (id === 'high-contrast' ? other : stock));
  return [
    ...[
      ['small', 'radius-small'],
      ['normal', 'radius'],
      ['medium', 'radius-medium'],
      ['large', 'radius-large'],
    ].map(([n, k]) => ({
      c: 'Dimensions',
      kind: 'radius',
      n: 'radius/' + n,
      v: px(k),
    })),
    // the medium radius is half the text's size in stock, so it grows with the text, and a theme can give it one size
    ...[
      [20, 10],
      [24, 12],
    ].map(([fs, r]) => ({
      c: 'Dimensions',
      kind: 'radius',
      n: `radius/medium-${fs}`,
      v: t.map((x, i) => (em(i) ? r : x.px['radius-medium'])),
      s: ['CORNER_RADIUS'],
      css: '--bulma-radius-medium',
    })),
    {
      c: 'Dimensions',
      kind: 'radius',
      n: 'radius/button',
      v: t.map((x, i) =>
        Object.keys(tokens())[i] === 'studio' ? 9999 : x.px.radius
      ),
      s: ['CORNER_RADIUS'],
      css: '--bulma-control-radius',
    },
    {
      c: 'Dimensions',
      kind: 'line',
      n: 'control/border-width',
      v: px('control-border-width'),
    },
    {
      c: 'Dimensions',
      kind: 'line',
      n: 'surface/border-width',
      v: hc(0, 2),
      s: ['STROKE_FLOAT'],
      css: 'raw:the edge a theme gives to boxes, cards and notifications',
    },
    {
      c: 'Dimensions',
      kind: 'line',
      n: 'tag/border-width',
      v: hc(0, 1),
      s: ['STROKE_FLOAT'],
      css: 'raw:the edge a theme gives to tags',
    },
    {
      c: 'Dimensions',
      kind: 'line',
      n: 'focus/width',
      v: px('focus-width'),
      s: ['STROKE_FLOAT'],
      css: '--bulma-focus-width',
    },
    ...[
      ['small', 2.25],
      ['normal', 3],
      ['medium', 3.75],
      ['large', 4.5],
    ].map(([n, w]) => ({
      c: 'Dimensions',
      kind: 'ring',
      n: 'focus/ring-' + n,
      v: hc(w, 2),
      s: ['EFFECT_FLOAT'],
      css: 'raw:the soft ring of a focused control',
    })),
    ...[
      ['outline', 4],
      ['outline-near', 3],
    ].map(([n, w]) => ({
      c: 'Dimensions',
      kind: 'ring',
      n: 'focus/' + n,
      v: hc(w, 5),
      s: ['EFFECT_FLOAT'],
      css: 'raw:the gap and the line around a focused part',
    })),
    {
      c: 'Dimensions',
      kind: 'ring',
      n: 'focus/ring-outer',
      v: hc(0, 5),
      s: ['EFFECT_FLOAT'],
      css: 'raw:a second ring, for a theme that has one',
    },
    ...['x', 'y', 'blur', 'spread'].flatMap(k =>
      ['ambient', 'edge'].map((l, i) => ({
        c: 'Dimensions',
        kind: 'shadow',
        n: `shadow/${l}-${k}`,
        v: layer(i, k),
        s: ['EFFECT_FLOAT'],
        css: '--bulma-shadow',
      }))
    ),
    {
      c: 'Typography',
      n: 'family/primary',
      t: 'STRING',
      v: t.map(x => x.type.text),
    },
    {
      c: 'Typography',
      n: 'family/title',
      t: 'STRING',
      v: t.map(x => x.type.title),
      s: ['FONT_FAMILY'],
      css: 'raw:the font of .title',
    },
    {
      c: 'Typography',
      n: 'weight/title',
      v: t.map(x => x.type.weight),
      s: ['FONT_WEIGHT'],
      css: '--bulma-title-weight',
    },
    ...[48, 40, 32, 24, 20, 16].map((fs, i) => ({
      c: 'Typography',
      n: `tracking/title-${i + 1}`,
      v: t.map(x => +(x.type.tracking * fs).toFixed(3)),
      s: ['LETTER_SPACING'],
      css: 'raw:letter-spacing of .title',
    })),
  ];
}
