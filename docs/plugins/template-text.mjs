/**
 * The templates as text, for the agents and crawlers that read this site
 * without running its JavaScript:
 *
 * - a `.md` for each template, beside its page in the gallery
 *   (/templates/<slug>.md), with its main code in it, the blocks and the
 *   bestax components it uses, and its license;
 * - a `.md` for each block (/templates/blocks/<name>.md), so a block's code
 *   is written once however many templates hold it, and one that lists them
 *   (/templates/blocks.md);
 * - the section of llms.txt that lists the templates (templatesSection),
 *   each linking its `.md`.
 *
 * All of it comes from the records scripts/lib/templates.mjs reads and the
 * files git tracks, so a new template needs nothing done here.
 * plugins/templates.js writes the files, and plugins/llms.js the section.
 *
 * The code is what teaches how a template is composed: its components and
 * its stylesheets (isShown), in the order its imports reach them with the
 * stylesheets last, up to MAX_CODE, which its layouts, its first pages and
 * then the files that use the most of bestax fill first (shownOf). Its data, its mock APIs and whatever does not fit are
 * listed with links to GitHub instead, and a scene, which is a drawing, with
 * a link to its folder.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, posix } from 'node:path';
import {
  featuredFirst,
  importSpecifiers,
  sourceUrl,
  templatePaths,
} from '../../scripts/lib/templates.mjs';
import {
  BLOCKS,
  blockTextPath,
  templatePath,
  textPath,
} from '../src/components/TemplateGallery/paths.mjs';

/**
 * The code one file holds, at most, in characters. Tools that fetch a page
 * for a model often cut a long one short, and a limit also keeps the site's
 * size in step with the number of templates rather than with the largest.
 */
export const MAX_CODE = 80_000;

const REPO_LICENSE = 'https://github.com/allxsmith/bestax/blob/main/LICENSE';
const RAW = 'https://raw.githubusercontent.com/allxsmith/bestax/main';

/** A file of a project's source that is code. */
const CODE = /\.(?:[jt]sx?|css|scss)$/;

const isStylesheet = path => /\.(?:css|scss)$/.test(path);

/** The code worth showing: components, and stylesheets. */
const isShown = path => /\.[jt]sx$/.test(path) || isStylesheet(path);

/** `[text](url)`, with what would end the text early escaped. */
const link = (text, url) => `[${text.replace(/[\\[\]]/g, '\\$&')}](${url})`;

/**
 * The address of `path` on the site: `site` is its URL with the base URL on
 * the end, which ends with a slash, and every path starts with one.
 */
const on = (site, path) => `${site}${path.slice(1)}`;

/** `site`, for `on`, from the site's configuration. */
export const siteOf = ({ url, baseUrl }) => `${url}${baseUrl}`;

/**
 * A code fence round `text`, longer than any run of backticks in it, so
 * nothing the code holds closes it.
 */
function fence(text, language) {
  const runs = text.match(/`+/g) ?? [];
  const ticks = '`'.repeat(Math.max(3, ...runs.map(run => run.length + 1)));
  return `${ticks}${language}\n${text.trimEnd()}\n${ticks}`;
}

/** The file of `files` that `specifier` names in `from`, if it is one. */
function importedFile(from, specifier, files) {
  if (!specifier.startsWith('.')) return undefined;
  const path = posix.join(posix.dirname(from), specifier);
  return [
    path,
    `${path}.tsx`,
    `${path}.ts`,
    `${path}/index.tsx`,
    `${path}/index.ts`,
  ].find(file => files.has(file));
}

/**
 * The paths of `sources` (path to text) in the order to read them: from
 * `entry`, each file and then what it imports, in the order it imports them,
 * so a page comes just before the pieces it is made of. Then any file no
 * import reaches, and the stylesheets last.
 */
export function readingOrder(sources, entry) {
  const seen = new Set();
  const visit = path => {
    if (seen.has(path)) return;
    seen.add(path);
    if (!/\.[jt]sx?$/.test(path)) return;
    for (const specifier of importSpecifiers(sources.get(path))) {
      const file = importedFile(path, specifier, sources);
      if (file) visit(file);
    }
  };
  if (sources.has(entry)) visit(entry);
  for (const path of sources.keys()) seen.add(path);
  const order = [...seen];
  return [
    ...order.filter(path => !isStylesheet(path)),
    ...order.filter(isStylesheet),
  ];
}

/** A template's app, which holds its routes. */
const APP = 'src/App.tsx';

/**
 * The component `app` gives the route at `path`, whose segments are looked
 * for one after another, as nested routes hold them.
 */
function componentAt(app, path) {
  let at = 0;
  for (const segment of path.split('/').filter(Boolean)) {
    const found = app.indexOf(`path: '${segment}',`, at);
    if (found < 0) return undefined;
    at = found + 1;
  }
  // No brace, so nothing past the route's own properties.
  return app.slice(at).match(/^[^{}]*?\bComponent:\s*(\w+)/)?.[1];
}

/**
 * The files of a template's first pages: the component each index route in
 * its App shows, at any depth, and that of a route at `/`, found in the file
 * App imports it from. So the site's home page, and in a template that signs
 * a visitor in the app's too, with the first page of any section that has
 * routes of its own. Where every index route redirects, they're the pages the
 * redirects lead to. None for a template with no routes, or a block.
 */
export function firstPages(sources) {
  const app = sources.get(APP) ?? '';
  const pages = new Set();
  const routes = /(?:\bindex:\s*true|\bpath:\s*'\/'),\s*Component:\s*(\w+)/g;
  const redirects =
    /\bindex:\s*true,\s*loader:\s*\(\)\s*=>\s*redirect\('([^']+)'\)/g;
  const names = new Set([...app.matchAll(routes)].map(([, name]) => name));
  if (!names.size) {
    for (const [, path] of app.matchAll(redirects)) {
      names.add(componentAt(app, path));
    }
  }
  const imports = /^import\s+([^'";]+?)\s+from\s+['"]([^'"]+)['"]/gm;
  for (const [, clause, specifier] of app.matchAll(imports)) {
    if (!clause.match(/\w+/g)?.some(word => names.has(word))) continue;
    const file = importedFile(APP, specifier, sources);
    if (file) pages.add(file);
  }
  return pages;
}

/** How many of the bestax packages' exports `text` imports, by name. */
export function bestaxImports(text) {
  const names = new Set();
  const imports =
    /^import\s+\{([^}]*)\}\s*from\s*['"]@allxsmith\/bestax-[^'"]+['"]/gm;
  for (const [, list] of text.matchAll(imports)) {
    for (const item of list.split(',')) {
      const name = item.trim().split(/\s+as\s+/)[0];
      if (name && !name.startsWith('type ')) names.add(name);
    }
  }
  return names.size;
}

/**
 * Which of `sources` (path to text) to show, as a set of paths: each of
 * `always`, which say what the project or the block is made of, then the
 * code worth showing (isShown) as long as each fits in `max` characters: the
 * layouts and the first pages, which show how the whole goes together, then
 * the files that use the most of bestax.
 */
function shownOf(sources, always, max) {
  const first = firstPages(sources);
  const isFrame = path => path.endsWith('Layout.tsx') || first.has(path);
  const shown = new Set(always.filter(path => sources.has(path)));
  let size = [...shown].reduce(
    (sum, path) => sum + sources.get(path).length,
    0
  );
  const ranked = [...sources]
    .filter(([path, text]) => isShown(path) && !shown.has(path) && text.trim())
    .map(([path, text]) => ({
      path,
      text,
      rank: isFrame(path) ? Infinity : bestaxImports(text),
    }))
    .sort((a, b) => (a.rank === b.rank ? 0 : b.rank - a.rank));
  for (const { path, text } of ranked) {
    if (size + text.length > max) continue;
    size += text.length;
    shown.add(path);
  }
  return shown;
}

/**
 * The `## Code` section for a project's `sources` (path to text) read from
 * the first of `always`, the files shown whatever their size, and a `## The
 * rest of the code` one listing what it leaves out, whose files are at `raw`.
 */
function codeSections(sources, always, raw, max) {
  const picked = shownOf(sources, always, max);
  const shown = [];
  const rest = [];
  for (const path of readingOrder(sources, always[0])) {
    if (picked.has(path)) {
      const language = posix.extname(path).slice(1);
      shown.push(`### ${path}\n\n${fence(sources.get(path), language)}`);
    } else {
      rest.push(`- ${link(path, `${raw}/${path}`)}`);
    }
  }
  return [
    '## Code',
    ...shown,
    ...(rest.length ? ['## The rest of the code', rest.join('\n')] : []),
  ];
}

/** A template's or a block's name and what it is, as every text opens. */
const opening = ({ title, description }) => `# ${title}\n\n> ${description}`;

/** A part's folder on GitHub. */
const folderUrl = part => sourceUrl(part.dir.replace(/^templates\//, ''));

/** A list line for a block: its name, linking its text, and what it is. */
const blockLine = (block, site) =>
  `- ${link(block.title, on(site, blockTextPath(block.name)))}: ` +
  block.description;

/**
 * A template's text. `record` is the reader's, `parts` its parts by id,
 * `components` the bestax components it uses (`{ name, page }`, as usageOf
 * in template-gallery.mjs gives them), `sources` its code by path, and
 * `license` its LICENSE, which a port's code has to carry with it.
 */
export function templateText(
  record,
  { site, parts, components = [], sources, license, max = MAX_CODE }
) {
  const { slug, origin } = record;
  const held = record.parts.map(id => parts.get(id));
  const blocks = held.filter(part => part.kind === 'block');
  const scenes = held.filter(part => part.kind === 'scene' && !part.internal);
  return `${[
    opening(record),
    [
      `- Its page in the gallery: ${on(site, templatePath(slug))}`,
      `- The whole project: ${sourceUrl(slug)}`,
      ...(origin.type === 'ported'
        ? [`- Ported to bestax from ${origin.author.name}'s ${origin.source}`]
        : []),
      `- License: ${record.license}, in full at the end`,
    ].join('\n'),
    ...(components.length
      ? [
          '## Bestax components it uses',
          components
            .map(({ name, page }) =>
              link(name, on(site, textPath(`/docs/api/${page}`)))
            )
            .join(', '),
        ]
      : []),
    ...(blocks.length
      ? [
          '## Blocks it uses',
          'Sections shared between templates, which its project holds in ' +
            '`src/blocks/`. Each link has the code.',
          blocks.map(block => blockLine(block, site)).join('\n'),
        ]
      : []),
    ...(scenes.length
      ? [
          '## Pictures it draws',
          'React components too, which its project holds in `src/scenes/`.',
          scenes
            .map(scene => `- ${link(scene.title, folderUrl(scene))}`)
            .join('\n'),
        ]
      : []),
    ...codeSections(
      sources,
      ['src/main.tsx', APP],
      `${RAW}/${record.dir}`,
      max
    ),
    '## License',
    fence(license, 'text'),
  ].join('\n\n')}\n`;
}

/**
 * A block's text: `block` is the reader's part, `parts` all of them by id,
 * `templates` the records that hold it, and `sources` its code by path.
 */
export function blockText(
  block,
  { site, parts, templates = [], sources, max = MAX_CODE }
) {
  const entry = [...sources.keys()].find(path =>
    /^src\/index\.tsx?$/.test(path)
  );
  const uses = block.blocks.map(name => parts.get(`block:${name}`));
  return `${[
    opening(block),
    [
      `- Its folder: ${folderUrl(block)}`,
      `- In a template's project: \`src/blocks/${block.name}/\``,
      `- License: MIT, ${REPO_LICENSE}`,
    ].join('\n'),
    ...(templates.length
      ? [
          '## Templates that use it',
          templates
            .map(({ title, slug }) =>
              link(title, on(site, textPath(templatePath(slug))))
            )
            .join(', '),
        ]
      : []),
    ...(uses.length
      ? [
          '## Blocks it uses',
          uses.map(other => blockLine(other, site)).join('\n'),
        ]
      : []),
    ...codeSections(sources, [entry], `${RAW}/${block.dir}`, max),
  ].join('\n\n')}\n`;
}

/** The blocks among `parts`, by name. */
const blocksOf = parts =>
  [...parts.values()]
    .filter(part => part.kind === 'block')
    .sort((a, b) => a.name.localeCompare(b.name, 'en'));

const BLOCKS_INTRO =
  'The sections the templates share, each with its code, built from bestax ' +
  'components.';

/** The text that lists the blocks. */
export const blocksText = (blocks, site) =>
  `${[
    opening({ title: 'Template blocks', description: BLOCKS_INTRO }),
    blocks.map(block => blockLine(block, site)).join('\n'),
  ].join('\n\n')}\n`;

/**
 * The section of llms.txt that lists the templates, in the gallery's order,
 * or '' when there are none. It is a heading and a list of links and nothing
 * else, which is all llmstxt.org allows a section, so the heading says what
 * the links hold.
 */
export function templatesSection({ templates, parts }, site) {
  if (!templates.length) return '';
  const line = (title, path, description) =>
    `- ${link(title, on(site, textPath(path)))}: ${description}`;
  return [
    '## Templates, each with its source code',
    '',
    ...featuredFirst(templates).map(record =>
      line(record.title, templatePath(record.slug), record.description)
    ),
    ...(blocksOf(parts).length
      ? [line('Template blocks', BLOCKS, BLOCKS_INTRO)]
      : []),
  ].join('\n');
}

/** The code among `files` of the folder `dir`, by path, as `src/App.tsx`. */
async function readSources(root, dir, files) {
  const code = files.filter(file => file.startsWith('src/') && CODE.test(file));
  return new Map(
    await Promise.all(
      code.map(async file => [
        file,
        await readFile(join(root, dir, file), 'utf8'),
      ])
    )
  );
}

/**
 * Every text for the repo at `root`, by its path on the site. `templates`
 * and `parts` are the reader's, `tracked` its listing, and `usage` what each
 * template uses, by slug.
 */
export async function templateTexts(
  root,
  { templates, parts, tracked, usage = new Map() },
  site
) {
  const texts = new Map();
  if (!templates.length) return texts;
  const files = new Map(templates.map(({ slug }) => [slug, []]));
  for (const { path } of templatePaths(tracked).files) {
    const slash = path.indexOf('/');
    files.get(path.slice(0, slash))?.push(path.slice(slash + 1));
  }
  const ordered = featuredFirst(templates);
  for (const record of ordered) {
    texts.set(
      textPath(templatePath(record.slug)),
      templateText(record, {
        site,
        parts,
        components: usage.get(record.slug)?.components,
        sources: await readSources(root, record.dir, files.get(record.slug)),
        license: await readFile(join(root, record.dir, 'LICENSE'), 'utf8'),
      })
    );
  }
  const blocks = blocksOf(parts);
  for (const block of blocks) {
    texts.set(
      blockTextPath(block.name),
      blockText(block, {
        site,
        parts,
        templates: ordered.filter(record => record.parts.includes(block.id)),
        sources: await readSources(root, block.dir, block.files),
      })
    );
  }
  if (blocks.length) texts.set(textPath(BLOCKS), blocksText(blocks, site));
  return texts;
}

/** Writes every text into the build at `outDir`. */
export async function writeTemplateTexts(root, source, { outDir, site }) {
  const texts = await templateTexts(root, source, site);
  for (const [path, text] of texts) {
    const file = join(outDir, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, text);
  }
}
