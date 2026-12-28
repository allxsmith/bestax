/**
 * Docusaurus plugin: the template gallery's pages, with their data.
 *
 * Every template is a folder under templates/ at the repo root, described by
 * its manifest, with the gallery's kinds, industries and facets in
 * templates/taxonomy.json (templates/CLAUDE.md is the guide). This plugin
 * reads them through scripts/lib/templates.mjs, the one reader every tool
 * uses, and fails the build, naming the file and the fix, on a manifest or a
 * taxonomy that breaks its rules.
 *
 * plugins/template-gallery.mjs works out the pages: the gallery's home, a
 * landing page per kind and industry, a page per collection in
 * templates/collections.json, and a page per template. Each page's
 * data goes to its route alone, as a module the route loads, with the
 * taxonomy's labels in one module every gallery page shares, rather than
 * into global data, which every page of the site would load.
 *
 * Once the site is built it also writes each template's main code as text
 * beside its page, for agents (plugins/template-text.mjs).
 *
 * The reader lists what git tracks, so the site builds from a checkout, as
 * the deploy workflow's is, and a template folder not yet added is not
 * shown.
 */

const path = require('path');

/** The plugin's name. */
const NAME = 'bestax-templates';

/**
 * The gallery's pages and their data, for the repo at `root`, with the
 * generated indexes the site folder `docs` holds.
 */
async function loadTemplates(root, docs = path.join(root, 'docs')) {
  const { loadGallery } = await import('./template-gallery.mjs');
  return loadGallery(root, { docs });
}

function templatesPlugin(context) {
  const root = path.join(context.siteDir, '..');
  return {
    name: NAME,

    loadContent() {
      return loadTemplates(root, context.siteDir);
    },

    async contentLoaded({ content, actions }) {
      const labels = await actions.createData(
        'labels.json',
        JSON.stringify(content.labels)
      );
      for (const route of content.routes) {
        actions.addRoute({
          // Every path starts with `/`, and the base URL ends with one.
          path: `${context.baseUrl}${route.path.slice(1)}`,
          component: route.component,
          modules: { labels },
          props: route.props,
          exact: true,
        });
      }
    },

    async postBuild({ content, outDir, siteConfig }) {
      const { siteOf, writeTemplateTexts } =
        await import('./template-text.mjs');
      await writeTemplateTexts(root, content.source, {
        outDir,
        site: siteOf(siteConfig),
      });
    },

    getPathsToWatch() {
      return [
        path.join(root, 'templates', '*.json'),
        path.join(root, 'templates', '*', 'template.json'),
        // The Uses facet and the components come from a template's sources,
        // and the Stack facet from the package.json written from its
        // manifest, its blocks' and scenes' and the base's.
        path.join(root, 'templates', '*', 'src', '**'),
        path.join(root, 'templates', '_*', '**'),
        // The screenshots' and the demos' indexes, when the build has them.
        path.join(context.siteDir, 'static', 'template-shots', 'index.json'),
        path.join(context.siteDir, 'template-demos.json'),
      ];
    },
  };
}

module.exports = templatesPlugin;
module.exports.NAME = NAME;
module.exports.loadTemplates = loadTemplates;
