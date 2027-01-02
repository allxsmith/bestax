/**
 * Reads a theme's stylesheet, bulma-ui/src/themes/<id>.css, without a browser:
 * what each scheme's variables come to, and the colors they make. The plugin takes
 * the swatches on the Themes page from it, and scripts/themes.test.mjs the
 * contrast it holds each theme to.
 *
 * It reads the shape the theme files are written in, not CSS at large: a
 * block for `:root` and whatever names the light scheme, one for whatever names
 * the dark scheme, and the dark one again for readers whose system picks it.
 */

const BLOCKS = {
  light: /^:root,\n\[data-theme='light'\],\n\.theme-light \{([^}]*)\}/m,
  dark: /^\[data-theme='dark'\],\n\.theme-dark \{([^}]*)\}/m,
  systemDark:
    /^@media \(prefers-color-scheme: dark\) \{\s*:root:where\(:not\(\[data-theme='light'\], \.theme-light\)\) \{([^}]*)\}\s*\}/m,
};

/** The declarations of a rule's body, as a `{ name: value }` map. */
function declarations(body) {
  return Object.fromEntries(
    body
      .split(';')
      .map(line => line.trim())
      .filter(Boolean)
      .map(line => {
        const colon = line.indexOf(':');
        return [line.slice(0, colon).trim(), line.slice(colon + 1).trim()];
      })
  );
}

/** The three blocks of a theme's CSS, as written: one map each. */
export function themeBlocks(css) {
  const blocks = {};
  for (const [name, pattern] of Object.entries(BLOCKS)) {
    const match = pattern.exec(css);
    if (!match) {
      throw new Error(`the theme's CSS has no ${name} block (${pattern})`);
    }
    blocks[name] = declarations(match[1]);
  }
  return blocks;
}

/**
 * What a theme's variables are in `scheme`, read with
 * `value('scheme-main-l')`, which follows a `var()` to what it points at.
 */
export function themeValues(css, scheme) {
  const { light, dark } = themeBlocks(css);
  const all = scheme === 'dark' ? { ...light, ...dark } : light;
  const resolve = (name, depth = 0) => {
    const value = all[name];
    if (value === undefined || depth > 9) {
      throw new Error(`the theme's CSS sets no ${name}`);
    }
    const pointer = /^var\((--[\w-]+)\)$/.exec(value);
    return pointer ? resolve(pointer[1], depth + 1) : value;
  };
  return name => resolve(`--bulma-${name}`);
}

/** The colors Bulma names, which each theme sets. */
export const COLORS = [
  'primary',
  'link',
  'info',
  'success',
  'warning',
  'danger',
];

/** What Bulma's own stylesheet makes of these three, from the scheme. */
const GROUNDS = {
  'scheme-main': 'scheme-main-l',
  'scheme-main-bis': 'scheme-main-bis-l',
  'scheme-main-ter': 'scheme-main-ter-l',
  background: 'background-l',
};

/**
 * The colors a theme draws with in `scheme`, each `[h, s, l]`: the page and
 * the grounds on it, the three texts, and for each of COLORS the color, its
 * label and its text on the page.
 */
export function themeColors(css, scheme) {
  const value = themeValues(css, scheme);
  const hsl = (...names) => names.map(name => parseFloat(value(name)));
  const grounds = Object.fromEntries(
    Object.entries(GROUNDS).map(([name, lightness]) => [
      name,
      hsl('scheme-h', 'scheme-s', lightness),
    ])
  );
  const { light, dark } = themeBlocks(css);
  const body =
    (scheme === 'dark' && dark['--bulma-body-background-color']) ||
    light['--bulma-body-background-color'];
  const named = /^var\(--bulma-([\w-]+)\)$/.exec(body);
  const page = named
    ? grounds[named[1]]
    : /^hsl\(([\d.]+)deg ([\d.]+)% ([\d.]+)%\)$/
        .exec(body)
        ?.slice(1)
        .map(Number);
  if (!page) {
    throw new Error(`can't read the page's background: ${body}`);
  }
  return {
    page,
    grounds,
    border: hsl('scheme-h', 'scheme-s', 'border-l'),
    text: hsl('text-h', 'text-s', 'text-l'),
    strong: hsl('text-h', 'text-s', 'text-strong-l'),
    weak: hsl('text-h', 'text-s', 'text-weak-l'),
    colors: Object.fromEntries(
      COLORS.map(color => [
        color,
        {
          solid: hsl(`${color}-h`, `${color}-s`, `${color}-l`),
          label: hsl(`${color}-h`, `${color}-s`, `${color}-invert-l`),
          onPage: hsl(`${color}-h`, `${color}-s`, `${color}-on-scheme-l`),
        },
      ])
    ),
  };
}

/** `[h, s, l]` as CSS. */
export const toCss = ([h, s, l]) => `hsl(${h}deg ${s}% ${l}%)`;

/** What the page shows of a theme before its preview loads, one per scheme. */
export function themeSwatch(css, scheme) {
  const { page, grounds, border, strong, colors } = themeColors(css, scheme);
  return {
    page: toCss(page),
    card: toCss(grounds['scheme-main']),
    border: toCss(border),
    text: toCss(strong),
    colors: COLORS.map(color => toCss(colors[color].solid)),
  };
}

/** The relative luminance of `[h, s, l]`, as WCAG defines it. */
function luminance([h, s, l]) {
  const sat = s / 100;
  const light = l / 100;
  const a = sat * Math.min(light, 1 - light);
  const channel = n => {
    const k = (n + h / 30) % 12;
    const c = light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(0) + 0.7152 * channel(8) + 0.0722 * channel(4);
}

/** The contrast of two `[h, s, l]` colors, from 1 to 21. */
export function contrast(a, b) {
  const [dark, light] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (light + 0.05) / (dark + 0.05);
}
