/**
 * Docusaurus plugin: the Themes section, at /themes, with a page for each
 * ready-made theme.
 *
 * plugins/theme-gallery.mjs works the pages out from the list of themes and
 * their stylesheets. Each page's data goes to its route alone, as the template
 * gallery's does. Once the site is built, each theme is also written as text
 * beside its page (/themes/<id>.md), for agents. The stylesheets themselves
 * are static files, so the site serves each at /themes/<id>.css.
 */

const { mkdir, writeFile } = require('fs/promises');
const path = require('path');

/** The plugin's name. */
const NAME = 'bestax-themes';

function themesPlugin(context) {
  const root = path.join(context.siteDir, '..');
  return {
    name: NAME,

    async loadContent() {
      const { loadThemes } = await import('./theme-gallery.mjs');
      return loadThemes(root);
    },

    async contentLoaded({ content, actions }) {
      const { themeRoutes } = await import('./theme-gallery.mjs');
      for (const route of themeRoutes(content)) {
        actions.addRoute({
          ...route,
          // Every path starts with `/`, and the base URL ends with one.
          path: `${context.baseUrl}${route.path.slice(1)}`,
          exact: true,
        });
      }
    },

    async postBuild({ content, outDir, siteConfig }) {
      const { themeTexts } = await import('./theme-gallery.mjs');
      const { siteOf } = await import('./template-text.mjs');
      for (const [file, text] of themeTexts(content, siteOf(siteConfig))) {
        const to = path.join(outDir, file);
        await mkdir(path.dirname(to), { recursive: true });
        await writeFile(to, text);
      }
    },

    getPathsToWatch() {
      return [path.join(context.siteDir, 'static', 'themes', '*.css')];
    },
  };
}

module.exports = themesPlugin;
module.exports.NAME = NAME;
