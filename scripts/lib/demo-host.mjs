/**
 * The live demos' permanent host (#3178): every template's demo is a folder
 * of one address, templates.bestax.io/<slug>/, served as plain files by
 * Cloudflare Workers that hold no script.
 *
 * docs/scripts/publish-demos.mjs builds the folders, and
 * docs/scripts/deploy-demos.mjs puts them on Cloudflare, from
 * .github/workflows/demos-publish.yml. What they decide without a build, a
 * browser or the network is here, where the root scripts suite tests it.
 * The gallery links here (hostedDemoUrl). The addresses it linked before, the
 * ones template-demos.mjs describes, still open the demos deployed there.
 *
 * Nothing here can charge. Cloudflare neither bills nor caps a request that
 * a Worker answers with a file, as long as it runs no script for it, and the
 * files take no paid storage. So workerConfig names files and routes and
 * nothing else: no script, no binding, no cache (Workers Caching bills the
 * requests it serves, files' included), and its test holds it to that.
 *
 * One Worker holds a limited number of files (WORKER_FILES), so the demos
 * are split between Workers by their slug's first letter, each on a route of
 * its own (`templates.bestax.io/a*`). A visitor can't see the split, and a
 * letter that fills up splits again (SPLITS) without a demo's address
 * changing. One more Worker, HOME, answers for the rest of the host: its
 * root, which goes to the gallery, and the index, demos.json.
 *
 * The index has the shape template-demos.mjs gives one (checkDemoIndex): for
 * each demo, `source`, what it was built from (hostSource), and `build`, the
 * hash of its files. A deploy replaces every file of a Worker, so changing
 * one demo needs its letter's others too. Each demo carries a list of its
 * files (FILE_LIST), and a run copies an unchanged one from the live host by
 * that list, and builds it again if the copy's hash isn't the index's.
 *
 * It imports node: builtins and local modules only, as the reader does.
 */
import {
  DEMO_DOMAIN,
  DEMO_INDEX_FILE,
  checkDemoIndex,
  demoSlugProblem,
  emptyDemoIndex,
  withDemoLinks,
} from './template-demos.mjs';
import { filesHash } from './template-shots.mjs';
import { GALLERY_PAGE } from './templates.mjs';

/** The one host of every demo. */
export const HOST = `https://${DEMO_DOMAIN}/`;

/** Where a template's demo is, for good. */
export const hostedDemo = slug => `${HOST}${slug}/`;

/** Where this host's index is read, by the docs build too. */
export const HOST_INDEX_URL = `${HOST}${DEMO_INDEX_FILE}`;

/** A template's demo URL, from this host's index, or null when it has none. */
export const hostedDemoUrl = (index, slug) =>
  index && Object.hasOwn(index.templates, slug) ? hostedDemo(slug) : null;

/** The Worker for the host's root and index; a letter's adds the letter. */
export const HOME = 'bestax-templates';

/**
 * Prefixes longer than a letter that have a Worker of their own, such as
 * `co` once the `c` Worker is full. The longest one a slug starts with has
 * its demo.
 */
export const SPLITS = [];

/** The files Cloudflare lets one Worker hold on the free plan. */
export const WORKER_FILES = 20_000;

/**
 * Where a published demo went when its template left `templates/`: the slug
 * that replaced it, or null for one that is gone for good. An address that
 * was once published never just stops, so a run fails on a demo the live
 * index has and neither the checkout nor this names.
 */
export const MOVED = {};

/** The code a demo's files come from besides its template (hostSource). */
export const PUBLISH_CODE = [
  'docs/scripts/publish-demos.mjs',
  'docs/scripts/template-build.mjs',
  'scripts/lib/demo-host.mjs',
  'scripts/lib/demo-storage.mjs',
  'scripts/lib/template-demos.mjs',
];

/** The live index a run started from, beside the new one, if there was one. */
export const LIVE_INDEX_FILE = 'live.json';

/** A hostSource no demo has. */
const NO_SOURCE = '0'.repeat(16);

/** The list of a demo's files, among them. */
export const FILE_LIST = 'demo-files.json';

/**
 * An empty file in the folder of each Worker to deploy, so one whose last
 * demo is gone is deployed without it. No slug has a `_`.
 */
export const DEPLOY_MARK = '_deploy';

/** The prefix whose Worker holds `slug`'s demo. */
export const prefixOf = (slug, splits = SPLITS) =>
  splits
    .filter(prefix => slug.startsWith(prefix))
    .sort((a, b) => b.length - a.length)[0] ?? slug[0];

/** The name of a prefix's Worker, or of HOME for null. */
export const workerName = prefix => (prefix ? `${HOME}-${prefix}` : HOME);

/**
 * The wrangler configuration of a prefix's Worker, or of HOME for null, that
 * serves the files in `directory`. `404-page` has a path that names no file
 * answered with the nearest 404.html above it, which is the demo's own app
 * (withPages), so its router draws the page.
 */
export const workerConfig = (prefix, directory) => ({
  name: workerName(prefix),
  compatibility_date: '2026-12-01',
  workers_dev: false,
  preview_urls: false,
  routes: (prefix ? [`${prefix}*`] : ['*', DEMO_INDEX_FILE]).map(path => ({
    pattern: `${DEMO_DOMAIN}/${path}`,
    zone_name: DEMO_DOMAIN.split('.').slice(-2).join('.'),
  })),
  assets: {
    directory,
    html_handling: 'auto-trailing-slash',
    not_found_handling: '404-page',
  },
});

const NOT_FOUND = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>No demo here</title>
  </head>
  <body>
    <h1>No demo here</h1>
    <p><a href="${GALLERY_PAGE}">See every bestax template</a></p>
  </body>
</html>
`;

/**
 * The files at the top of a prefix's Worker, or of HOME for null, by name:
 * the page for a path no demo has, the header that keeps the demos out of
 * search results, whose pages are the gallery's, and the redirects.
 */
export function topFiles(prefix, moved = MOVED) {
  const redirects = prefix
    ? Object.entries(moved)
        .filter(([from, to]) => to && prefixOf(from) === prefix)
        .flatMap(([from, to]) => [
          `/${from} /${to}/ 301`,
          `/${from}/* /${to}/:splat 301`,
        ])
    : [`/ ${GALLERY_PAGE} 302`];
  return {
    '404.html': NOT_FOUND,
    _headers: '/*\n  X-Robots-Tag: noindex\n',
    ...(redirects.length ? { _redirects: `${redirects.join('\n')}\n` } : {}),
  };
}

/**
 * The files a demo's pages are, from its manifest: `work.html` for `/work`,
 * so each page it lists answers 200 rather than the 404 its app would still
 * draw, and `404.html` for every other address its router knows. The root is
 * `index.html`, which the build has.
 */
export const pageFiles = ({ pages }) => [
  '404.html',
  ...new Set(
    pages
      .map(({ path }) => path.replace(/[?#].*$/, '').replace(/^\/|\/$/g, ''))
      .filter(Boolean)
      .map(path => `${path}.html`)
  ),
];

/**
 * A demo's files from its `build`, `{ path, content }` for each: index.html
 * with the links every demo has (withDemoLinks), a copy of it for each of
 * the template's pages, and the list of them all. The list holds the page
 * itself, not only its name, since something between here and a browser may
 * rewrite HTML on its way and leave a copy that isn't the file.
 */
export function demoFiles(build, record) {
  const shell = build.find(({ path }) => path === 'index.html');
  if (!shell) throw new Error(`${record.slug}'s build has no index.html`);
  const html = withDemoLinks(shell.content.toString('utf8'), record);
  const pages = ['index.html', ...pageFiles(record)];
  const rest = build.filter(({ path }) => path !== 'index.html');
  const taken = rest.find(({ path }) => [FILE_LIST, ...pages].includes(path));
  if (taken) {
    throw new Error(
      `${record.slug}'s build has a ${taken.path}, which its demo writes itself`
    );
  }
  return withList([...pages.map(path => page(path, html)), ...rest], html);
}

const page = (path, html) => ({ path, content: Buffer.from(html) });

/** `files` and the list of them, whose pages all hold `html`. */
function withList(files, html) {
  const isPage = ({ content }) => content.equals(Buffer.from(html));
  const names = list => list.map(({ path }) => path).sort();
  const list = {
    html,
    pages: names(files.filter(isPage)),
    files: names(files.filter(file => !isPage(file))),
  };
  return [...files, page(FILE_LIST, `${JSON.stringify(list)}\n`)];
}

/** A demo's `build` in the index: its files as a hash, whatever their mode. */
export const demoHash = files =>
  filesHash(files.map(file => ({ ...file, mode: 0o644 })));

const isPath = path =>
  typeof path === 'string' &&
  /^[^/\\]+(?:\/[^/\\]+)*$/.test(path) &&
  !path.split('/').some(part => part === '.' || part === '..');

/**
 * A live demo's files, or null when they aren't the ones the index's `entry`
 * records. `read(path)` resolves to a file's bytes from the live demo's
 * folder, or null. The list comes from the host, so it is data: a path that
 * would leave the demo's folder makes it no list.
 */
export async function copyDemo(entry, read) {
  const kept = await read(FILE_LIST);
  if (!kept) return null;
  let list;
  try {
    list = JSON.parse(kept.toString('utf8'));
  } catch {
    return null;
  }
  const { html, pages, files } = list ?? {};
  if (
    typeof html !== 'string' ||
    ![pages, files].every(paths => Array.isArray(paths) && paths.every(isPath))
  ) {
    return null;
  }
  const copies = await Promise.all(
    files.map(async path => ({ path, content: await read(path) }))
  );
  if (copies.some(({ content }) => !content)) return null;
  const all = [
    ...pages.map(path => page(path, html)),
    ...copies,
    { path: FILE_LIST, content: kept },
  ];
  return demoHash(all) === entry.build ? all : null;
}

const EMPTY_PAGE = '<head></head><div id="root"></div>';

/**
 * What a demo is built from, as a hash: the template's own project (`files`,
 * from projectFiles in templates.mjs), its links as a page has them, its
 * pages, and `code`, the contents of PUBLISH_CODE. A demo whose entry
 * records the same one has nothing to build.
 */
export const hostSource = (files, record, code) =>
  filesHash(
    files,
    JSON.stringify([withDemoLinks(EMPTY_PAGE, record), pageFiles(record), code])
  );

/** An index with no demos. */
export const emptyIndex = () => emptyDemoIndex(HOME);

/** The index in `text`, or null when it isn't one this module writes. */
export function readIndex(text) {
  let index;
  try {
    index = JSON.parse(text);
  } catch {
    return null;
  }
  return checkDemoIndex(index).length === 0 && index.project === HOME
    ? index
    : null;
}

/**
 * What a run does, given `sources`, each template's hostSource by slug, and
 * `live`, the index on the host, or null when it has none yet:
 *
 *   build      the slugs whose demo is new, or all of them with `all` or
 *              without a live index
 *   copy       the other slugs of the Workers those are in
 *   prefixes   the Workers to deploy
 *   lost       the slugs on the host that neither the checkout nor `moved`
 *              has, which stop the run
 */
export function publishPlan(
  sources,
  live,
  { all = false, moved = MOVED, splits = SPLITS } = {}
) {
  const slugs = Object.keys(sources).sort();
  const had = live?.templates ?? {};
  const gone = Object.keys(had).filter(slug => !Object.hasOwn(sources, slug));
  const build = slugs.filter(
    slug => all || !live || had[slug]?.source !== sources[slug]
  );
  const prefixes = [
    ...new Set([...build, ...gone].map(slug => prefixOf(slug, splits))),
  ].sort();
  return {
    build,
    copy: slugs.filter(
      slug => !build.includes(slug) && prefixes.includes(prefixOf(slug, splits))
    ),
    prefixes,
    lost: gone.filter(slug => !Object.hasOwn(moved, slug)),
  };
}

/**
 * The index to put up once `failed`, some of the prefixes `index` was made
 * for, turn out not to be deployed. Their demos are the ones `live`, the
 * index before the run, has, with no source, so the next run deploys those
 * Workers again, and one whose template is gone isn't forgotten.
 */
export function indexAfter(index, live, failed) {
  const lost = ([slug]) => failed.includes(prefixOf(slug));
  return {
    ...index,
    templates: Object.fromEntries([
      ...Object.entries(index.templates).filter(entry => !lost(entry)),
      ...Object.entries(live.templates)
        .filter(lost)
        .map(([slug, entry]) => [slug, { ...entry, source: NO_SOURCE }]),
    ]),
  };
}

/** Problems with MOVED for the templates `slugs`, empty when there are none. */
export function movedProblems(slugs, moved = MOVED) {
  return Object.entries(moved).flatMap(([from, to]) => [
    ...(slugs.includes(from)
      ? [`"${from}" is a template, so it hasn't moved`]
      : []),
    ...(to && !slugs.includes(to)
      ? [`"${from}" moved to "${to}", which is no template`]
      : []),
  ]);
}

/**
 * What `prefix`'s Worker still waits for, empty when it can be deployed:
 * `slugs` whose demo isn't `ready`, and the demo an address it had moved to,
 * unless that one is `up`, live before this run, or goes up with it. So no
 * redirect goes live ahead of the demo it leads to: one to a new demo in
 * another Worker is for the run after the one that publishes it.
 */
export function waitsFor(prefix, slugs, { ready, up, moved = MOVED }) {
  return [
    ...slugs.filter(slug => prefixOf(slug) === prefix && !ready(slug)),
    ...Object.entries(moved)
      .filter(
        ([from, to]) =>
          to && prefixOf(from) === prefix && prefixOf(to) !== prefix && !up(to)
      )
      .map(([, to]) => to),
  ];
}

/**
 * Problems with what publish-demos.mjs handed on, empty when it can be
 * deployed: `files`, every file in the folder it wrote, `{ path, content }`
 * for each, and `index`, the demos.json there (readIndex). A template's dependencies run where that folder is
 * written, so it is data here. Every path is a file of a demo, in the folder
 * of its prefix's Worker, which leaves the files a Worker's top may hold to
 * topFiles. Each Worker has every demo the index puts in it, and each demo
 * the files the index records.
 */
export function handedProblems(files, index) {
  const problems = index ? [] : [`${DEMO_INDEX_FILE} is not a demo index`];
  const demos = new Map();
  const workers = new Map();
  for (const { path, content } of files) {
    if (path === DEMO_INDEX_FILE || path === LIVE_INDEX_FILE) continue;
    const [prefix, slug, ...rest] = path.split('/');
    if (
      slug === DEPLOY_MARK &&
      rest.length === 0 &&
      (/^[a-z0-9]$/.test(prefix) || SPLITS.includes(prefix))
    ) {
      if (!workers.has(prefix)) workers.set(prefix, 0);
      continue;
    }
    if (
      rest.length === 0 ||
      demoSlugProblem(slug) ||
      prefix !== prefixOf(slug)
    ) {
      problems.push(`${JSON.stringify(path)} is no demo's file`);
      continue;
    }
    workers.set(prefix, (workers.get(prefix) ?? 0) + 1);
    if (!demos.has(slug)) demos.set(slug, []);
    demos.get(slug).push({ path: rest.join('/'), content });
  }
  const listed = index?.templates ?? {};
  for (const [slug, held] of demos) {
    if (listed[slug]?.build !== demoHash(held)) {
      problems.push(`${slug}'s files aren't the ones the index has`);
    }
  }
  for (const slug of Object.keys(listed)) {
    if (workers.has(prefixOf(slug)) && !demos.has(slug)) {
      problems.push(`${slug} is in the index and missing from its Worker`);
    }
  }
  for (const [prefix, count] of workers) {
    const all = count + Object.keys(topFiles(prefix)).length;
    if (all > WORKER_FILES) {
      problems.push(
        `the ${workerName(prefix)} Worker would hold ${all} files, over the ` +
          `${WORKER_FILES} one can: give part of "${prefix}" a Worker of its ` +
          'own in SPLITS (scripts/lib/demo-host.mjs)'
      );
    }
  }
  return problems;
}
