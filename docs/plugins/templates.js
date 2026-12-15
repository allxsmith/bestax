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
 * It adds the /templates route, whose component (src/components/
 * TemplatesPage) gets the data as its `data` prop. The data goes to that
 * route alone, as a module the route loads, rather than into global data,
 * which every page of the site would load.
 *
 * The reader lists what git tracks, so the site builds from a checkout, as
 * the deploy workflow's is, and a template folder not yet added is not
 * shown.
 */

const path = require('path');

/** The plugin's name. */
const NAME = 'bestax-templates';

/** The gallery's home, under the site's base URL. */
const ROUTE = 'templates';

/** The component the gallery's home renders. */
const PAGE = '@site/src/components/TemplatesPage';

/**
 * What the pages need of the taxonomy: each value's id, label and
 * description, without the landing pages' intros.
 */
function labelsOf(taxonomy) {
  const value = ({ id, label, description }) => ({ id, label, description });
  const group = item => ({
    ...value(item),
    children: item.children.map(value),
  });
  return {
    kinds: taxonomy.kinds.map(group),
    industries: taxonomy.industries.map(group),
    facets: taxonomy.facets.map(facet => ({
      ...value(facet),
      values: facet.values.map(value),
    })),
  };
}

/** What a card needs of a template, with the link it opens. */
function cardOf(record, stackblitzUrl, sourceUrl) {
  const { slug, title, description, kind, industries, featured, origin } =
    record;
  return {
    slug,
    title,
    description,
    kind,
    industries,
    featured,
    facets: record.facets,
    tags: record.tags,
    origin: { type: origin.type, author: origin.author, source: origin.source },
    stackblitz: stackblitzUrl(slug),
    code: sourceUrl(slug),
  };
}

/** The gallery's data for the repo at `root`, or a thrown list of problems. */
async function loadTemplates(root) {
  const { featuredFirst, readTemplates, sourceUrl, stackblitzUrl } =
    await import('../../scripts/lib/templates.mjs');
  const { taxonomy, templates, problems } = readTemplates(root);
  if (problems.length) {
    throw new Error(
      `The templates under ${path.join(root, 'templates')} failed their ` +
        `checks:\n${problems.map(p => `  ${p}`).join('\n')}\n` +
        'Run `pnpm test:scripts`, whose templates test names each fix.'
    );
  }
  return {
    taxonomy: labelsOf(taxonomy),
    templates: featuredFirst(templates).map(record =>
      cardOf(record, stackblitzUrl, sourceUrl)
    ),
  };
}

function templatesPlugin(context) {
  const root = path.join(context.siteDir, '..');
  return {
    name: NAME,

    loadContent() {
      return loadTemplates(root);
    },

    async contentLoaded({ content, actions }) {
      const data = await actions.createData(
        'templates.json',
        JSON.stringify(content)
      );
      actions.addRoute({
        path: `${context.baseUrl}${ROUTE}`,
        component: PAGE,
        modules: { data },
        exact: true,
      });
    },

    getPathsToWatch() {
      return [
        path.join(root, 'templates', '*.json'),
        path.join(root, 'templates', '*', 'template.json'),
        // The Stack facet is read from each template's package.json.
        path.join(root, 'templates', '*', 'package.json'),
      ];
    },
  };
}

module.exports = templatesPlugin;
module.exports.NAME = NAME;
module.exports.ROUTE = ROUTE;
module.exports.PAGE = PAGE;
module.exports.loadTemplates = loadTemplates;
