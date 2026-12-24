/**
 * The templates' live demos (#2705, from the plan in #2700): where each
 * template's demo is served, which slugs can be served there, and the index
 * that records which demos are deployed. docs/scripts/screenshot-template.mjs
 * writes the builds a deploy publishes; everything decided without a browser
 * or a host is here, where the root scripts suite tests it.
 *
 * A demo is the template's static build, the same build its screenshots are
 * taken from, served at the root of an origin of its own: a subdomain of
 * DEMO_DOMAIN named by the slug, which the Worker in demos-worker/ answers
 * from an R2 bucket (#3178). Its own origin keeps a template's storage, and
 * the cookies and passkeys it scopes to its own host, apart from another's.
 * The demos share bestax.io with each other and the main site, though, and a
 * browser lets a page set a cookie or a passkey for a parent domain, so no
 * template may name one: the root scripts suite holds every template to that.
 * The root keeps every path the template names working as it does in
 * StackBlitz. demoAddress is the one place here that knows the host.
 *
 * The index has a home of its own, demo.bestax.io (DEMO_HOME): the custom
 * domain of the production branch of a Cloudflare Pages project. It serves
 * demos.json, which the next run reads back from there, and sends a visitor
 * at its root to the gallery:
 *
 *   { version, project, templates: { [slug]: { domain, source, build, commit, bestax } } }
 *
 * `domain` is the DEMO_DOMAIN the demo was published under. An entry without
 * one is a demo from before #3178, still a branch of the Pages project, and
 * demoUrl gives it that address until a run that builds it moves it.
 * `source` is the template's sourceHash (scripts/lib/template-shots.mjs) and
 * `build` the hash of the files the deploy published, so a run that builds
 * the same files again has nothing to deploy. A template the index lacks has
 * no demo, and demoUrl gives it none; one that leaves templates/ leaves the
 * index, though its branch serves its last demo until its deployments are
 * deleted.
 *
 * It imports node: builtins and local modules only, as the reader does.
 */
import { mergeEntries } from './template-shots.mjs';

/** The index's shape; a change a reader would misread raises it. */
export const DEMO_INDEX_VERSION = 1;

/** The index's name, at the root of the production branch. */
export const DEMO_INDEX_FILE = 'demos.json';

/** The domain each demo is a subdomain of; demos-worker/ answers for it. */
export const DEMO_DOMAIN = 'bestax-demos.bestax.io';

/** The R2 bucket they are served from, a folder each, named by the slug. */
export const DEMO_BUCKET = 'bestax-template-demos';

/**
 * The Pages project whose production branch serves the index. A demo that
 * hasn't moved to DEMO_DOMAIN is another of its branches.
 */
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
 * The longest slug a demo takes, from the ones that are still branches of
 * the Pages project. Pages names a branch's alias after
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

/**
 * Where a template's demo is served: the root of its subdomain, or of its
 * branch's alias in the Pages project for one with no `domain`.
 */
export const demoAddress = (slug, { domain, project }) =>
  `https://${slug}.${domain ?? `${project}.pages.dev`}/`;

/** A template's demo URL, from the index, or null when it has no demo. */
export function demoUrl(index, slug) {
  return index && Object.hasOwn(index.templates, slug)
    ? demoAddress(slug, {
        domain: index.templates[slug].domain,
        project: index.project,
      })
    : null;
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
    if (entry.domain !== undefined && entry.domain !== DEMO_DOMAIN) {
      problems.push(`${at}.domain is not ${DEMO_DOMAIN}`);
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
 * when the files are new or the demo hasn't moved to DEMO_DOMAIN, and
 * `record` a new entry when it copies or the source is new.
 */
export function demoChange(deployed, { source, build }) {
  const copy = deployed?.build !== build || deployed.domain !== DEMO_DOMAIN;
  return { copy, record: copy || deployed?.source !== source };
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
 * when nothing changed, so the folder holds nothing to deploy; `'write'`
 * the new one when anything did; `'none'` when there was no index and
 * nothing to deploy.
 */
export function indexAction(last, next, copies) {
  if (last && canonical(last) === canonical(next)) return 'remove';
  return last || copies > 0 ? 'write' : 'none';
}
