/**
 * The ready-made themes of the Themes section, in the order the page shows
 * them. bestax-bulma ships each, from the stylesheet bulma-ui/src/themes/<id>.css,
 * and this is what its page says about it:
 *
 * - `line`: what it looks like, in a sentence.
 * - `bestFor`: what it suits, as the end of "Good for".
 * - `template`: the slug of the template the look comes from, if one.
 * - `packages`: the Fontsource packages its fonts come from, and `fonts`, the
 *   stylesheets of theirs an app imports.
 * - `display`: the font its headings are set in, for its name on the page.
 *
 * Plain data with no imports, so the plugin and the tests read this file as
 * it is. scripts/themes.test.mjs says what each theme has to hold to.
 */

/** The section's home, and the root of every page under it. */
export const THEMES_PATH = '/themes';

/** A theme's own page. */
export const themePath = id => `${THEMES_PATH}/${id}`;

/** A theme's stylesheet, from the repo's root. */
export const themeSource = id => `bulma-ui/src/themes/${id}.css`;

/** What `@allxsmith/bestax-bulma/themes` exports a theme as. */
export const themeExport = id =>
  id.replace(/-(\w)/g, (_, letter) => letter.toUpperCase());

export const THEMES = [
  {
    id: 'fennel',
    name: 'Fennel',
    line: 'Violet on a pale lavender page, and plum at night.',
    bestFor: 'health, booking and back-office apps',
    template: 'fennelgate',
    packages: ['@fontsource-variable/figtree'],
    fonts: ['@fontsource-variable/figtree'],
    display: 'Figtree Variable',
  },
  {
    id: 'depot',
    name: 'Depot',
    line: 'Railway green with signal yellow, and tall, narrow headings.',
    bestFor: 'dashboards and internal tools',
    template: 'wainmoor',
    packages: ['@fontsource/barlow', '@fontsource/barlow-condensed'],
    fonts: [
      '@fontsource/barlow/400.css',
      '@fontsource/barlow/500.css',
      '@fontsource/barlow/600.css',
      '@fontsource/barlow/700.css',
      '@fontsource/barlow-condensed/700.css',
    ],
    display: 'Barlow Condensed',
  },
  {
    id: 'butter',
    name: 'Butter',
    line: 'Black ink on butter yellow, and gold on brown-black at night.',
    bestFor: 'brands that want to be remembered',
    template: 'pennantry',
    packages: [
      '@fontsource-variable/schibsted-grotesk',
      '@fontsource-variable/rethink-sans',
    ],
    fonts: [
      '@fontsource-variable/schibsted-grotesk',
      '@fontsource-variable/rethink-sans',
    ],
    display: 'Rethink Sans Variable',
  },
  {
    id: 'daylight',
    name: 'Daylight',
    line: 'Ink-blue buttons, teal links and a low sun for warnings.',
    bestFor: 'charts and tables that carry their own color',
    template: 'daylarder',
    packages: [
      '@fontsource-variable/instrument-sans',
      '@fontsource-variable/bricolage-grotesque',
    ],
    fonts: [
      '@fontsource-variable/instrument-sans',
      '@fontsource-variable/bricolage-grotesque',
    ],
    display: 'Bricolage Grotesque Variable',
  },
  {
    id: 'brook',
    name: 'Brook',
    line: 'Deep teal on cream paper, with a bookish serif for headings.',
    bestFor: 'reading, docs and communities',
    template: 'humbrook',
    packages: [
      '@fontsource-variable/hanken-grotesk',
      '@fontsource-variable/newsreader',
    ],
    fonts: [
      '@fontsource-variable/hanken-grotesk',
      '@fontsource-variable/newsreader',
    ],
    display: 'Newsreader Variable',
  },
  {
    id: 'ember',
    name: 'Ember',
    line: 'Terracotta and soft serif headings, lit like a wood oven.',
    bestFor: 'food, travel and shops',
    template: 'restaurant',
    packages: ['@fontsource-variable/inter', '@fontsource-variable/fraunces'],
    fonts: [
      '@fontsource-variable/inter',
      '@fontsource-variable/fraunces/soft.css',
    ],
    display: 'Fraunces Variable',
  },
  {
    id: 'studio',
    name: 'Studio',
    line: 'Electric indigo on clean white, pill buttons and big, tight headings.',
    bestFor: 'launch pages and agencies',
    template: 'agency',
    packages: [
      '@fontsource-variable/inter',
      '@fontsource-variable/bricolage-grotesque',
    ],
    fonts: [
      '@fontsource-variable/inter',
      '@fontsource-variable/bricolage-grotesque',
    ],
    display: 'Bricolage Grotesque Variable',
  },
  {
    id: 'berry',
    name: 'Berry',
    line: 'Raspberry, rounded type and soft corners.',
    bestFor: 'schools, clubs and anything for families',
    template: 'elementary-pta',
    packages: ['@fontsource-variable/nunito'],
    fonts: ['@fontsource-variable/nunito'],
    display: 'Nunito Variable',
  },
  {
    id: 'mono',
    name: 'Mono',
    line: 'Black, white and hairlines. No shadows and no round corners.',
    bestFor: 'a neutral start for any brand',
    packages: ['@fontsource-variable/geist'],
    fonts: ['@fontsource-variable/geist'],
    display: 'Geist Variable',
  },
  {
    id: 'volt',
    name: 'Volt',
    line: 'Acid lime on near-black, with monospaced headings.',
    bestFor: 'developer tools, in the dark first',
    packages: [
      '@fontsource-variable/geist',
      '@fontsource-variable/jetbrains-mono',
    ],
    fonts: [
      '@fontsource-variable/geist',
      '@fontsource-variable/jetbrains-mono',
    ],
    display: 'JetBrains Mono Variable',
  },
  {
    id: 'nightfall',
    name: 'Nightfall',
    line: 'Ice blue on deep navy, with a moon-yellow accent.',
    bestFor: 'night scenes, music and space',
    packages: [
      '@fontsource-variable/plus-jakarta-sans',
      '@fontsource-variable/outfit',
    ],
    fonts: [
      '@fontsource-variable/plus-jakarta-sans',
      '@fontsource-variable/outfit',
    ],
    display: 'Outfit Variable',
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    line: 'Black and white with thick edges and hard shadows, ultramarine by day and electric yellow by night.',
    bestFor: 'readers who need strong contrast, and anything bold',
    packages: ['@fontsource-variable/atkinson-hyperlegible-next'],
    fonts: ['@fontsource-variable/atkinson-hyperlegible-next'],
    display: 'Atkinson Hyperlegible Next Variable',
  },
];

/** The imports both ways share: the library's stylesheet, then the fonts. */
const baseImports = theme => [
  "import '@allxsmith/bestax-bulma/bestax.css';",
  ...theme.fonts.map(font => `import '${font}';`),
];

/** An app's imports with `theme` on it through its stylesheet. */
export const themeCssCode = theme =>
  [
    ...baseImports(theme),
    `import '@allxsmith/bestax-bulma/themes/${theme.id}.css';`,
  ].join('\n');

/** An app's entry file with `theme` on it through Theme's `preset`. */
export const themePresetCode = theme =>
  [
    ...baseImports(theme),
    "import { createRoot } from 'react-dom/client';",
    "import { Theme } from '@allxsmith/bestax-bulma';",
    `import { ${themeExport(theme.id)} } from '@allxsmith/bestax-bulma/themes';`,
    "import App from './App';",
    '',
    "createRoot(document.getElementById('root')!).render(",
    `  <Theme isRoot preset={${themeExport(theme.id)}}>`,
    '    <App />',
    '  </Theme>',
    ');',
  ].join('\n');
