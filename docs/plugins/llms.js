/**
 * Docusaurus plugin: runs docusaurus-plugin-llms, then finishes what it
 * wrote, in three steps:
 *
 * - noteSiteImagesIn says that a live example's site images stand for the
 *   reader's own. The LLM plugin writes the per-page `.md` twins and
 *   `llms-full.txt` from the source markdown, so a live example's
 *   `'/img/logo.svg'` reaches an agent as written, and in the app the agent
 *   copies it into, it names a file that app does not have. So this puts a
 *   note above the first `jsx` or `tsx` example on each page that uses such a
 *   path, saying it stands for a picture the reader's app serves
 *   (`noteSiteImagesInFences` in
 *   `src/theme/CodeBlock/sandbox/site-images.mjs`, which says why the path is
 *   not pointed at bestax.io instead). The site's own pages are unchanged.
 * - listTemplatesIn adds the templates to `llms.txt`, which the LLM plugin
 *   writes from the docs pages alone. Each entry links the template's code as
 *   text, which plugins/templates.js writes (plugins/template-text.mjs).
 * - listThemesIn does the same for the ready-made themes, which
 *   plugins/themes.js writes as text (plugins/theme-gallery.mjs).
 *
 * It wraps the LLM plugin rather than sitting beside it because Docusaurus
 * runs every plugin's `postBuild` at once, so a plugin of its own could run
 * before the files exist (scripts/check-generated-markers.mjs has the detail).
 * It takes the LLM plugin's options, unchanged.
 */

const { existsSync } = require('fs');
const { readdir, readFile, writeFile } = require('fs/promises');
const path = require('path');
const llms = require('docusaurus-plugin-llms').default;

/**
 * Where the LLM plugin writes what this notes: the twins, under the docs
 * pages' own route, and the full concatenation, at the build's root.
 * scripts/check-generated-markers.mjs reads them at the same paths, and fails
 * the build when either is missing.
 */
const TWINS_DIR = 'docs';
const FULL_TXT = 'llms-full.txt';

/** The index the templates are listed in, at the build's root. */
const INDEX_TXT = 'llms.txt';

/**
 * What `llms-full.txt` puts between two pages: a rule, then the next page's
 * title as a `## ` heading, the page's own headings a level down. Each page is
 * noted on its own, so a fence one page leaves open cannot hide the next
 * page's examples.
 */
const PAGE_BREAK = '\n\n---\n\n## ';

/**
 * Notes every `.md` under `outDir/docs`, each one page, and each page of
 * `outDir/llms-full.txt`.
 *
 * @param {string} outDir The build directory.
 */
async function noteSiteImagesIn(outDir) {
  const { noteSiteImagesInFences } =
    await import('../src/theme/CodeBlock/sandbox/site-images.mjs');
  const twinsDir = path.join(outDir, TWINS_DIR);
  const twins = existsSync(twinsDir)
    ? (await readdir(twinsDir, { recursive: true }))
        .filter(rel => rel.endsWith('.md'))
        .map(rel => path.join(twinsDir, rel))
    : [];
  const full = path.join(outDir, FULL_TXT);
  const files = existsSync(full) ? [...twins, full] : twins;
  for (const file of files) {
    const text = await readFile(file, 'utf8');
    let noted;
    if (file === full) {
      const pages = text.split(PAGE_BREAK);
      if (pages.length === 1 && twins.length > 1) {
        throw new Error(
          `llms: ${FULL_TXT} holds no PAGE_BREAK between the ` +
            'pages it joins, so docusaurus-plugin-llms joins them another ' +
            'way now. Update PAGE_BREAK to match.'
        );
      }
      noted = pages.map(noteSiteImagesInFences).join(PAGE_BREAK);
    } else {
      noted = noteSiteImagesInFences(text);
    }
    if (noted !== text) await writeFile(file, noted);
  }
}

/**
 * Adds the section that lists the templates of the repo at `root` to the end
 * of `outDir/llms.txt`, after the docs pages.
 *
 * @param {string} root The repo's root.
 * @param {{ outDir: string, siteConfig: { url: string, baseUrl: string } }} props
 */
async function listTemplatesIn(root, { outDir, siteConfig }) {
  const { readTemplates } = await import('../../scripts/lib/templates.mjs');
  const { siteOf, templatesSection } = await import('./template-text.mjs');
  // plugins/templates.js reads the same templates, and stops the build on a
  // problem with one, so this has none to report.
  const { templates, shared } = readTemplates(root);
  const section = templatesSection(
    { templates, parts: shared.parts },
    siteOf(siteConfig)
  );
  if (!section) return;
  const file = path.join(outDir, INDEX_TXT);
  const text = await readFile(file, 'utf8');
  await writeFile(file, `${text.trimEnd()}\n\n${section}\n`);
}

/**
 * Adds the section that lists the themes to the end of `outDir/llms.txt`.
 *
 * @param {string} root The repo's root.
 * @param {{ outDir: string, siteConfig: { url: string, baseUrl: string } }} props
 */
async function listThemesIn(root, { outDir, siteConfig }) {
  const { loadThemes, themesSection } = await import('./theme-gallery.mjs');
  const { siteOf } = await import('./template-text.mjs');
  const file = path.join(outDir, INDEX_TXT);
  const text = await readFile(file, 'utf8');
  const section = themesSection(loadThemes(root), siteOf(siteConfig));
  await writeFile(file, `${text.trimEnd()}\n\n${section}\n`);
}

/**
 * `plugin` with each of `steps` run in turn after its own `postBuild`, with
 * the props Docusaurus gave it.
 *
 * @param {import('@docusaurus/types').Plugin} plugin The LLM plugin.
 * @param {((props: any) => Promise<void>)[]} steps
 */
function afterLlms(plugin, ...steps) {
  if (typeof plugin.postBuild !== 'function') {
    throw new Error(
      'llms: docusaurus-plugin-llms no longer writes its files ' +
        'in postBuild, so there is nothing to run after. Find where it writes ' +
        'them now and run these steps there.'
    );
  }
  return {
    ...plugin,
    async postBuild(props) {
      await plugin.postBuild(props);
      for (const step of steps) await step(props);
    },
  };
}

module.exports = function llmsPlugin(context, options) {
  const root = path.join(context.siteDir, '..');
  return afterLlms(
    llms(context, options),
    ({ outDir }) => noteSiteImagesIn(outDir),
    props => listTemplatesIn(root, props),
    props => listThemesIn(root, props)
  );
};
module.exports.afterLlms = afterLlms;
module.exports.noteSiteImagesIn = noteSiteImagesIn;
module.exports.listTemplatesIn = listTemplatesIn;
module.exports.listThemesIn = listThemesIn;
