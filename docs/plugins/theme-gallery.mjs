/**
 * The Themes section's pages, and each theme as text for agents, from the list
 * in src/components/ThemeGallery/themes.mjs and the stylesheets in
 * static/themes/. plugins/themes.js adds the pages to the site, and
 * plugins/llms.js lists the themes in llms.txt.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  THEMES,
  THEMES_PATH,
  themeCssPath,
  themeImports,
  themePath,
} from '../src/components/ThemeGallery/themes.mjs';
import { themeSwatch } from '../src/components/ThemeGallery/theme-css.mjs';
import {
  templatePath,
  textPath,
} from '../src/components/TemplateGallery/paths.mjs';

const COMPONENTS = '@site/src/components/ThemeGallery';

/** A page's address on `site`, which ends in a slash. */
const on = (site, path) => `${site}${path.slice(1)}`;

/**
 * Every theme, with its CSS, its swatches, and the template its look comes
 * from under the title that template has now. Stops on a theme whose
 * stylesheet or template isn't there.
 *
 * @param {string} root The repo's root.
 */
export function loadThemes(root) {
  return THEMES.map(({ template, ...theme }) => {
    const css = readFileSync(
      join(root, 'docs', 'static', `${themeCssPath(theme.id)}`),
      'utf8'
    );
    const origin = template && {
      path: templatePath(template),
      title: JSON.parse(
        readFileSync(join(root, 'templates', template, 'template.json'), 'utf8')
      ).title,
    };
    return {
      ...theme,
      css,
      swatches: {
        light: themeSwatch(css, 'light'),
        dark: themeSwatch(css, 'dark'),
      },
      ...(origin && { origin }),
    };
  });
}

/** The section's pages: its home, and one for each theme. */
export function themeRoutes(themes) {
  const around = (i, step) => {
    const { id, name } = themes[(i + step + themes.length) % themes.length];
    return { id, name };
  };
  return [
    {
      path: THEMES_PATH,
      component: `${COMPONENTS}/ThemesPage`,
      props: { themes },
    },
    ...themes.map((theme, i) => ({
      path: themePath(theme.id),
      component: `${COMPONENTS}/ThemePage`,
      props: { theme, previous: around(i, -1), next: around(i, 1) },
    })),
  ];
}

/** A theme as text: what it is, and everything to paste. */
export function themeText(theme, site) {
  return [
    `# ${theme.name}, a bestax theme`,
    '',
    `${theme.line} Good for ${theme.bestFor}.`,
    ...(theme.origin
      ? [
          `The look comes from the [${theme.origin.title}](${on(site, textPath(theme.origin.path))}) template.`,
        ]
      : []),
    '',
    'It is one stylesheet of Bulma variables, for light and dark, loaded after the library’s.',
    '',
    '## Install its fonts',
    '',
    '```bash',
    `npm install ${theme.packages.join(' ')}`,
    '```',
    '',
    '## Import it in the app’s entry file',
    '',
    '```tsx',
    themeImports(theme),
    '```',
    '',
    `## ${theme.id}.css`,
    '',
    '```css',
    theme.css.trimEnd(),
    '```',
    '',
  ].join('\n');
}

/** The text files the build writes, as `[path, text]` under the site. */
export const themeTexts = (themes, site) =>
  themes.map(theme => [
    textPath(themePath(theme.id)).slice(1),
    themeText(theme, site),
  ]);

/** The section of llms.txt that lists the themes. */
export const themesSection = (themes, site) =>
  [
    '## Themes, each one stylesheet',
    '',
    ...themes.map(
      theme =>
        `- [${theme.name}](${on(site, textPath(themePath(theme.id)))}): ${theme.line} Good for ${theme.bestFor}.`
    ),
  ].join('\n');
