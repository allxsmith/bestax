/**
 * The templates' live demos (#2705, from the plan in #2700): where each
 * template's demo is served, which slugs can be served there, and the index
 * that records which demos are deployed. docs/scripts/screenshot-template.mjs
 * writes the builds a deploy publishes; everything decided without a browser
 * or a host is here, where the root scripts suite tests it.
 *
 * A demo is the template's static build, the same build its screenshots are
 * taken from with a few links added to its HTML (withDemoLinks), served at
 * the root of an origin of its own: a branch of one
 * Cloudflare Pages project, named by the slug, which the Worker in
 * demos-worker/ answers for at that name under DEMO_DOMAIN (#3178). Its own
 * origin keeps a template's storage, and the cookies and passkeys it scopes
 * to its own host, apart from another's. The demos share bestax.io with each
 * other and the main site, though, and a browser lets a page set a cookie or
 * a passkey for a parent domain, so no template may name one: the root
 * scripts suite holds every template to that. The root keeps every path the
 * template names working as it does in StackBlitz. demoAddress is the one
 * place here that knows the host.
 *
 * The project's production branch is no template's. Its custom domain,
 * demo.bestax.io (DEMO_HOME), serves the index, demos.json, which the next
 * run reads back from there, and sends a visitor at its root to the gallery:
 *
 *   { version, project, templates: { [slug]: { source, build, commit, bestax } } }
 *
 * `source` is the template's sourceHash (scripts/lib/template-shots.mjs) and
 * `build` the hash of the files the deploy published, so a run that builds
 * the same files again has nothing to deploy, unless it is a run that
 * refreshes them. Pages deletes a deployment past 30 days old that isn't
 * among the project's newest 100, a branch's current one included, so the
 * weekly run deploys every demo again, changed or not. A template the index
 * lacks has no demo, and demoUrl gives it none; one that leaves templates/
 * leaves the index, though its branch serves its last demo until Pages
 * deletes it.
 *
 * It imports node: builtins and local modules only, as the reader does.
 */
import { mergeEntries } from './template-shots.mjs';
import { GALLERY_PAGE, sourceUrl } from './templates.mjs';

/** The index's shape; a change a reader would misread raises it. */
export const DEMO_INDEX_VERSION = 1;

/** The index's name, at the root of the production branch. */
export const DEMO_INDEX_FILE = 'demos.json';

/** The domain each demo is a subdomain of; demos-worker/ answers for it. */
export const DEMO_DOMAIN = 'templates.bestax.io';

/** The Pages project the demos are branches of. */
export const DEMO_PROJECT = 'bestax-demos';

/**
 * The custom domain on the project's production branch: the home of the
 * index, and of the landing that sends a visitor to the gallery.
 */
export const DEMO_HOME = 'https://demo.bestax.io/';

/** Where the index is read: the one address the docs build and CI use. */
export const DEMO_INDEX_URL = `${DEMO_HOME}${DEMO_INDEX_FILE}`;

/** The project's production branch, which serves the index, not a demo. */
export const DEMO_PRODUCTION_BRANCH = 'main';

/**
 * The longest slug a demo branch takes. Pages names a branch's alias after
 * the branch, lowercased, with what is not a letter or a digit made a
 * hyphen, which leaves a slug as it is, and it cuts a long name short; a
 * slug this long or shorter stays whole. The deploy checks the alias Pages
 * reports as well.
 */
export const DEMO_SLUG_MAX = 28;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HASH = /^[0-9a-f]{16}$/;
const PROJECT = /^[a-z0-9](?:[a-z0-9-]{0,56}[a-z0-9])?$/;
const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * Why a template's slug cannot name its demo's branch, or null when it can:
 * a branch whose alias is not the slug would serve the demo at an address
 * demoUrl does not give, or share one with another template.
 */
export function demoSlugProblem(slug) {
  if (!SLUG.test(slug)) return `"${slug}" is not a template's slug`;
  if (slug.length > DEMO_SLUG_MAX) {
    return (
      `"${slug}" is longer than ${DEMO_SLUG_MAX} characters, where Pages ` +
      "cuts a branch's alias short; give the template a shorter slug"
    );
  }
  if (slug === DEMO_PRODUCTION_BRANCH) {
    return (
      `"${slug}" is the demo project's production branch, which serves ` +
      'the index; give the template another slug'
    );
  }
  return null;
}

/** Where a template's demo is served: the root of its subdomain. */
export const demoAddress = slug => `https://${slug}.${DEMO_DOMAIN}/`;

/** A template's demo URL, from the index, or null when it has no demo. */
export function demoUrl(index, slug) {
  return index && Object.hasOwn(index.templates, slug)
    ? demoAddress(slug)
    : null;
}

/** The empty element each template's index.html gives React to draw into. */
const ROOT = '<div id="root"></div>';

const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escape = text => text.replace(/[&<>"]/g, char => ENTITIES[char]);

/** How long a page may take to draw itself before the text shows. */
const SHOWS_AFTER = '5s';

/**
 * `html`, the index.html of a demo's build, saying before any script runs
 * what `record`, a template as the reader gives it, is, with plain links to
 * its page on bestax.io, that page as text, its code on GitHub, and the
 * library's own two homes. A demo draws everything in the browser, so to a
 * reader that runs no scripts, as many of the crawlers that AI models learn
 * from don't, its HTML was a title over an empty page.
 *
 * Only the build a demo is published from gets it: a template's own project
 * never holds it, so a downloaded copy has none. It sits inside the element
 * React draws into, so React's first draw takes it away and nobody meets it
 * twice. Until then it is `visibility: hidden`, which keeps it off the
 * screen and away from screen readers, and it shows after a few seconds,
 * for a visitor whose browser runs no scripts.
 *
 * It throws on a page without the one empty root, or with no head, where
 * the links would go missing.
 */
export function withDemoLinks(html, { slug, title, description }) {
  if (html.split(ROOT).length !== 2 || html.split('</head>').length !== 2) {
    throw new Error(
      `${slug}'s index.html needs one ${ROOT} and one </head>, where its ` +
        "demo's links go"
    );
  }
  const page = `${GALLERY_PAGE}/${slug}`;
  const name = escape(title);
  const about = `<div class="demo-about">
      <style>
        .demo-about { padding: 1.5rem; visibility: hidden; animation: demo-about 0s ${SHOWS_AFTER} forwards; }
        @keyframes demo-about { to { visibility: visible; } }
      </style>
      <h1>${name}, a React template built with bestax</h1>
      <p>${escape(description)}</p>
      <p>This is the live demo of a free, open source template. It is built with bestax-bulma, a library of React components for the Bulma CSS framework.</p>
      <ul>
        <li><a href="${page}">${name} on bestax.io</a>, with its screenshots and code</li>
        <li><a href="${page}.md">${name} as text</a>, with its main code, for AI assistants</li>
        <li><a href="${sourceUrl(slug)}">${name}'s source code on GitHub</a></li>
        <li><a href="https://bestax.io">The bestax documentation</a></li>
        <li><a href="https://github.com/allxsmith/bestax">bestax on GitHub</a></li>
      </ul>
    </div>`;
  // Replaced by a function, so a `$` in the text stays as it is.
  return html
    .replace(
      '</head>',
      () =>
        `  <link rel="alternate" type="text/markdown" href="${page}.md" />\n  </head>`
    )
    .replace(ROOT, () => `<div id="root">${about}</div>`);
}

/** An index with no demos, for `project`. */
export const emptyDemoIndex = (project = DEMO_PROJECT) => ({
  version: DEMO_INDEX_VERSION,
  project,
  templates: {},
});

/**
 * Problems with a demo index, as JSON gives it; empty when it is one this
 * module writes. The index is read back from the host, so it is data.
 */
export function checkDemoIndex(value) {
  if (!isObject(value)) return ['the demo index is not a JSON object'];
  const problems = [];
  if (value.version !== DEMO_INDEX_VERSION) {
    problems.push(
      `the demo index's version is ${JSON.stringify(value.version)}, not ` +
        `${DEMO_INDEX_VERSION}`
    );
  }
  if (typeof value.project !== 'string' || !PROJECT.test(value.project)) {
    problems.push("the demo index's project is not a Pages project's name");
  }
  if (!isObject(value.templates)) {
    return [...problems, 'the demo index has no `templates` object'];
  }
  for (const [slug, entry] of Object.entries(value.templates)) {
    const at = `templates.${slug}`;
    const bad = demoSlugProblem(slug);
    if (bad) {
      problems.push(`${at}: ${bad}`);
      continue;
    }
    if (!isObject(entry)) {
      problems.push(`${at} is not an object`);
      continue;
    }
    for (const field of ['source', 'build']) {
      if (typeof entry[field] !== 'string' || !HASH.test(entry[field])) {
        problems.push(`${at}.${field} is not 16 hex digits`);
      }
    }
    for (const field of ['commit', 'bestax']) {
      if (typeof entry[field] !== 'string') {
        problems.push(`${at}.${field} is not a string`);
      }
    }
  }
  return problems;
}

/**
 * The index after a run: `previous` (an index, or null) with each template
 * the run deployed (`deployed`, entries by slug) replaced and every template
 * no longer in `slugs` dropped. `newer` names the templates whose entries
 * in `previous` come from commits the checkout doesn't reach, such as on a
 * re-run of an old run: those stay as they are, deployed or not, in the
 * checkout or not. Throws when `previous` is another project's.
 */
export function mergeDemoIndex(
  previous,
  deployed,
  slugs,
  project,
  newer = new Set()
) {
  if (previous && previous.project !== project) {
    throw new Error(
      `the demo index is project ${previous.project}'s, and this run ` +
        `deploys to ${project}`
    );
  }
  return {
    ...emptyDemoIndex(project),
    templates: mergeEntries(previous?.templates, deployed, slugs, newer),
  };
}

/**
 * What a run hands on for one template whose build hashes to `build`, given
 * `deployed`, its entry in the demo index (or undefined): `copy` its build
 * when the files are new, or when the run is to `refresh` every demo it
 * builds, and `record` a new entry when the files or the source are.
 */
export function demoChange(deployed, { source, build }, refresh = false) {
  const changed = deployed?.build !== build;
  return {
    copy: changed || refresh,
    record: changed || deployed?.source !== source,
  };
}

/**
 * `value` as JSON with every object's keys sorted, to compare two indexes,
 * which hold objects and strings and no arrays.
 */
function canonical(value) {
  if (value && typeof value === 'object') {
    const keys = Object.keys(value).sort();
    return `{${keys.map(key => `${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/**
 * What a run does with the demo index it read (`last`, or null) once it has
 * merged `next` and handed on `copies` builds: `'remove'` the index it read
 * when nothing changed and there is no build to deploy, so the folder is
 * left empty; `'write'` the new one otherwise, since a deploy of any demo
 * takes the index with it; `'none'` when there was no index and nothing to
 * deploy.
 */
export function indexAction(last, next, copies) {
  if (copies > 0) return 'write';
  if (!last) return 'none';
  return canonical(last) === canonical(next) ? 'remove' : 'write';
}
