/**
 * The templates' screenshots, worked out from their manifests (#2704, from
 * the plan in #2700): which captures a template gets, what each image is
 * called, which templates a change reaches, which ones an index is behind
 * on, and the index of the images.
 * docs/scripts/screenshot-template.mjs takes the captures;
 * everything it decides without a browser is here, where the root scripts
 * suite tests it.
 *
 * The index. One JSON file maps each template's pages to their images:
 *
 *   index.templates[slug].pages[path][viewport][scheme][size]
 *     -> { file, width, height }
 *
 * `path` is a page's path as the manifest lists it, `viewport` a key of
 * VIEWPORTS, `scheme` one the manifest's `scheme` shows (SCHEMES), and `size`
 * a key of SIZES. An image's address is the index's `base` and its `file`
 * (shotUrl), so the same index serves images from the docs build, with a site
 * path for a base, or from storage, with an https URL. Each file is named by
 * its content's hash under its template's folder, so a file never changes
 * once written and a host can cache it for good. Each template's entry also
 * records the source its images were taken from (sourceHash), so a later run
 * can tell which templates a change left as they were. A template the index
 * lacks has no screenshots yet.
 *
 * It imports node: builtins and local modules only, as the reader does.
 */
import { createHash } from 'node:crypto';
import { byCodePoint } from './skills.mjs';
import {
  BASE_DIR,
  TEMPLATES_DIR,
  partOfPath,
  templatePaths,
} from './templates.mjs';

/** The index's shape; a change a reader would misread raises it. */
export const INDEX_VERSION = 1;

/** The index's name, at the top of the folder that holds the images. */
export const INDEX_FILE = 'index.json';

/**
 * The windows each page is captured in, in CSS pixels, and the device pixel
 * ratio each is captured at. `tall` is the card's page only (cardPage), the
 * page's whole length up to `maxHeight`.
 */
export const VIEWPORTS = {
  desktop: { width: 1440, height: 900, scale: 1 },
  phone: { width: 390, height: 844, scale: 2 },
  tall: { width: 1440, height: 900, scale: 1, maxHeight: 7200 },
};

/** The viewport the card's page alone is captured in. */
const CARD_ONLY = ['tall'];

/** Each image's sizes: the capture, and the card's at half each way. */
export const SIZES = { full: 1, card: 0.5 };

/** The color schemes a capture emulates, for each value of `scheme`. */
export const SCHEMES = {
  light: ['light'],
  dark: ['dark'],
  both: ['light', 'dark'],
};

/**
 * The code that decides how a template is captured, and how its build is
 * handed on as its demo: a change to any of it recaptures every template. A release of the browser or of a package a
 * template installs changes none of these paths, so it reaches the captures
 * through a run of every template (--all).
 */
export const CAPTURE_CODE = [
  'docs/scripts/screenshot-template.mjs',
  'docs/scripts/template-build.mjs',
  'scripts/lib/template-demos.mjs',
  'scripts/lib/template-shots.mjs',
];

/**
 * The code that decides what a template's project is, the reader. A change
 * to it may change any template, so every template is a candidate, and the
 * ones whose source (sourceHash) it left as it was keep their captures.
 */
export const SOURCE_CODE = ['scripts/lib/templates.mjs'];

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const HASH = /^[0-9a-f]{16}$/;
const isObject = value =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** The schemes a template is captured in, from its manifest's `scheme`. */
export function schemesOf(record) {
  const schemes = SCHEMES[record.scheme];
  if (!schemes) {
    throw new Error(
      `${TEMPLATES_DIR}/${record.slug} has scheme "${record.scheme}", which ` +
        'SCHEMES in scripts/lib/template-shots.mjs does not list; add it ' +
        'with the color schemes to capture'
    );
  }
  return schemes;
}

/**
 * The page a template's card shows, and the preview at the top of its own
 * page: its manifest's `card`, or else its home page.
 */
export const cardPage = record => record.card ?? record.pages[0].path;

/**
 * Every capture a template gets, in the order the index lists them: each
 * page in the manifest's order, in each viewport (the record's `viewports`,
 * or every one) and scheme, with the tall captures on the card's page.
 * `{ path, viewport, scheme }` each.
 */
export function capturePlan(record) {
  const schemes = schemesOf(record);
  // A record may ask for fewer viewports, as a part's own project does.
  const viewports = record.viewports ?? Object.keys(VIEWPORTS);
  const card = cardPage(record);
  const plan = [];
  for (const { path } of record.pages) {
    for (const viewport of viewports) {
      if (path !== card && CARD_ONLY.includes(viewport)) continue;
      for (const scheme of schemes) plan.push({ path, viewport, scheme });
    }
  }
  return plan;
}

/**
 * The part a template sits behind a sign-in with: the auth kit, whose mock
 * API signs a visitor in as one of its demo accounts.
 */
export const SIGN_IN_PART = 'block:auth-kit';

/** Whether a template's captures may sign in: it holds SIGN_IN_PART. */
export const signsIn = record =>
  [record.target, ...(record.parts ?? [])].includes(SIGN_IN_PART);

/** A capture that could not be taken as its page should be seen. */
export class CaptureError extends Error {}

/**
 * How the page viewer's warning about a route it can't list starts
 * (UNLISTED_WARNING in its src/pages.ts): a route with a title whose path
 * takes a parameter that none of the template's pages fits. The warning
 * names the route and the fix, and the viewer gives it while it's hidden
 * too, as it is in a capture.
 */
export const PAGE_VIEWER_UNLISTED = 'Page viewer: no page of the template fits';

/**
 * What a console message on a captured page fails the capture with: the
 * page viewer's warning about a route it can't list, which says how to fix
 * that, or null for any other message. So a template's routes and the pages
 * its manifest lists can't drift apart unseen.
 */
export function consoleProblem(type, text) {
  return type === 'warning' && text.startsWith(PAGE_VIEWER_UNLISTED)
    ? `the page viewer warned: ${text}`
    : null;
}

/**
 * The kit's sign-in page, where its guards send a visitor who isn't signed
 * in (`signInUrl` in its `src/session.ts`), with the page they asked for in
 * its query.
 */
export const SIGN_IN_PAGE = '/sign-in';

/** Whether a visitor at the URL `landed` was sent to the kit's sign-in page. */
export const sentToSignIn = landed =>
  new URL(landed).pathname.endsWith(SIGN_IN_PAGE);

/**
 * Opens `url` for a capture, signed out first: `open(url)` opens a fresh
 * page and gives `{ page, check }`. With `signIn`, for a template that signs
 * in (signsIn), a page that sends a signed-out visitor to the kit's sign-in
 * page is signed in there (`signIn(page)`), and `url` is opened again in the
 * same browser context, signed in. Any other page, the sign-in page itself
 * and one that moves its visitor on to another of its pages included, is
 * captured where a signed-out visitor stays. A page that still sends the
 * visitor to sign in once signed in is a CaptureError.
 */
export async function openSignedIn(open, url, signIn) {
  const first = await open(url);
  if (!signIn || sentToSignIn(url) || !sentToSignIn(first.page.url())) {
    return first;
  }
  await signIn(first.page);
  first.check();
  await first.page.close();
  const again = await open(url);
  if (sentToSignIn(again.page.url())) {
    throw new CaptureError(
      `${url} still sends the visitor to sign in after signing in as the ` +
        "kit's first demo account, so the sign-in didn't hold; check that " +
        "the kit's demo endpoints and its session answer"
    );
  }
  return again;
}

/** A capture's size as the card shows it: half each way, rounded. */
export function cardSize({ width, height }) {
  return {
    width: Math.round(width * SIZES.card),
    height: Math.round(height * SIZES.card),
  };
}

/**
 * What a template's captures are taken from, as a hash: its standalone
 * project (`{ path, mode, content }` files, as projectFiles in
 * scripts/lib/templates.mjs gives them) and its capture plan. Two runs with
 * the same source capture the same pages of the same code, so a run that
 * finds the source an index entry records can leave that entry as it is.
 */
export const sourceHash = (files, plan) =>
  filesHash(files, JSON.stringify(plan));

/**
 * A set of files as a hash, 16 hex digits: each `{ path, mode, content }`,
 * in path order, with `extra`, a string, after them. The same files give
 * the same hash whatever order they come in.
 */
export function filesHash(files, extra = '') {
  const hash = createHash('sha256');
  const sorted = [...files].sort((a, b) => byCodePoint(a.path, b.path));
  for (const { path, mode, content } of sorted) {
    hash.update(`${path}\0${mode}\0${content.length}\0`);
    hash.update(content);
  }
  hash.update(extra);
  return hash.digest('hex').slice(0, 16);
}

/** The lowercase hex SHA-256 of `bytes`. */
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

/** An image's file: its content's hash, under its template's folder. */
export const shotFile = (slug, bytes) =>
  `${slug}/${sha256(bytes).slice(0, 16)}.webp`;

/** An image's address: the index's base and the image's file. */
export const shotUrl = (index, image) => `${index.base}${image.file}`;

/** An index with no templates, keeping its images at `base`. */
export const emptyIndex = base => ({
  version: INDEX_VERSION,
  base,
  templates: {},
});

/**
 * A template's entry in the index, from its captures: `meta` (`commit`, the
 * checkout's commit, `bestax`, the library release the build installed, and
 * `source`, the sourceHash the captures were taken from) and `shots`, each
 * `{ path, viewport, scheme, full, card }` with `full` and `card`
 * `{ file, width, height }`, nested in the order given.
 */
export function templateEntry({ commit, bestax, source }, shots) {
  const pages = {};
  for (const { path, viewport, scheme, full, card } of shots) {
    pages[path] ??= {};
    pages[path][viewport] ??= {};
    pages[path][viewport][scheme] = { card, full };
  }
  return { commit, bestax, source, pages };
}

/** Problems with one image of the index, at `at`. */
function imageProblems(image, slug, at) {
  if (!isObject(image)) return [`${at} is not an object`];
  const problems = [];
  if (
    typeof image.file !== 'string' ||
    !new RegExp(`^${slug}/[0-9a-f]{16}\\.webp$`).test(image.file)
  ) {
    problems.push(`${at}.file is not "${slug}/<16 hex>.webp"`);
  }
  for (const side of ['width', 'height']) {
    if (!Number.isInteger(image[side]) || image[side] < 1) {
      problems.push(`${at}.${side} is not a whole number of pixels`);
    }
  }
  return problems;
}

/** Whether `base` is where an index may keep its images. */
function isBase(base) {
  if (typeof base !== 'string' || !base.endsWith('/')) return false;
  // A query or a fragment would take in the file named after it.
  if (/[?#]/.test(base)) return false;
  if (base.startsWith('/')) return !base.startsWith('//');
  // An https URL with its host: one written `https:x/` would resolve
  // against the page that names it rather than reach a host.
  if (!base.startsWith('https://')) return false;
  try {
    return new URL(base).hostname !== '';
  } catch {
    return false;
  }
}

/**
 * Problems with an index, as JSON gives it, against the shape this module
 * writes; empty when it is one. An index read from storage is data, so
 * whatever reads it checks it first.
 */
export function checkShotIndex(value) {
  if (!isObject(value)) return ['the index is not a JSON object'];
  const problems = [];
  if (value.version !== INDEX_VERSION) {
    problems.push(
      `the index's version is ${JSON.stringify(value.version)}, not ` +
        `${INDEX_VERSION}`
    );
  }
  if (!isBase(value.base)) {
    problems.push(
      'the index\'s base is not a site path ("/x/") or an https URL ending ' +
        'in "/", with no query or fragment'
    );
  }
  if (!isObject(value.templates)) {
    return [...problems, 'the index has no `templates` object'];
  }
  for (const [slug, entry] of Object.entries(value.templates)) {
    const at = `templates.${slug}`;
    if (!SLUG.test(slug)) {
      problems.push(`${at}: "${slug}" is not a template's slug`);
      continue;
    }
    if (!isObject(entry) || !isObject(entry.pages)) {
      problems.push(`${at} has no \`pages\` object`);
      continue;
    }
    for (const field of ['commit', 'bestax']) {
      if (typeof entry[field] !== 'string') {
        problems.push(`${at}.${field} is not a string`);
      }
    }
    if (typeof entry.source !== 'string' || !HASH.test(entry.source)) {
      problems.push(`${at}.source is not 16 hex digits`);
    }
    for (const [path, viewports] of Object.entries(entry.pages)) {
      const pageAt = `${at}.pages["${path}"]`;
      if (!path.startsWith('/')) {
        problems.push(`${pageAt}: a page's path starts with "/"`);
      }
      if (!isObject(viewports)) {
        problems.push(`${pageAt} is not an object`);
        continue;
      }
      for (const [viewport, schemes] of Object.entries(viewports)) {
        const viewportAt = `${pageAt}.${viewport}`;
        if (!Object.hasOwn(VIEWPORTS, viewport)) {
          problems.push(`${viewportAt}: "${viewport}" is no viewport`);
          continue;
        }
        if (!isObject(schemes)) {
          problems.push(`${viewportAt} is not an object`);
          continue;
        }
        for (const [scheme, sizes] of Object.entries(schemes)) {
          const schemeAt = `${viewportAt}.${scheme}`;
          if (scheme !== 'light' && scheme !== 'dark') {
            problems.push(`${schemeAt}: "${scheme}" is no color scheme`);
            continue;
          }
          if (!isObject(sizes)) {
            problems.push(`${schemeAt} is not an object`);
            continue;
          }
          for (const size of Object.keys(SIZES)) {
            problems.push(
              ...imageProblems(sizes[size], slug, `${schemeAt}.${size}`)
            );
          }
        }
      }
    }
  }
  return problems;
}

/**
 * The index after a run: `previous` (an index, or null for none), with each
 * template the run captured (`captured`, entries by slug) replaced, and
 * every template no longer in `slugs`, the templates the checkout has,
 * dropped. `newer` names the templates whose entries in `previous` come
 * from commits the checkout doesn't reach, such as on a re-run of an old
 * run: those stay as they are, captured or not, in the checkout or not. The
 * run's `base` is the new index's. Throws when templates kept from
 * `previous` keep their images at another base, since their files are not
 * where the new index would send a reader.
 */
export function mergeShotIndex(
  previous,
  captured,
  slugs,
  base,
  newer = new Set()
) {
  const index = emptyIndex(base);
  index.templates = mergeEntries(previous?.templates, captured, slugs, newer);
  const kept = Object.keys(index.templates).filter(
    slug => index.templates[slug] !== captured[slug]
  );
  if (kept.length && previous.base !== base) {
    throw new Error(
      `the index keeps the images of ${kept.join(', ')} at ` +
        `${previous.base}, and this run writes to ${base}; capture every ` +
        'template (--all) to move them'
    );
  }
  return index;
}

/**
 * An index's templates after a run, by slug: each in `fresh` (what the run
 * made) or else in `previous` (the index's templates before, or undefined),
 * for each of `slugs`, the templates the checkout has, sorted. Each of
 * `newer`, the templates whose entries in `previous` come from commits the
 * checkout doesn't reach, keeps that entry, in `fresh` or not, in `slugs`
 * or not.
 */
export function mergeEntries(previous = {}, fresh, slugs, newer = new Set()) {
  const merged = {};
  const ahead = new Set(
    [...newer].filter(slug => Object.hasOwn(previous, slug))
  );
  for (const slug of [...new Set([...slugs, ...ahead])].sort()) {
    if (Object.hasOwn(fresh, slug) && !ahead.has(slug))
      merged[slug] = fresh[slug];
    else if (Object.hasOwn(previous, slug)) merged[slug] = previous[slug];
  }
  return merged;
}

/**
 * The templates an index is behind on, sorted: each slug of `sources`, a Map
 * of slug to the sourceHash of its project in the checkout, whose entry in
 * `entries` (an index's templates, or undefined for no index) is missing or
 * records another source. Each of `newer`, the templates whose entries come
 * from commits the checkout doesn't reach, is ahead rather than behind, and
 * the merge keeps its entry. Only an entry's `source` is read, so the demo
 * index (scripts/lib/template-demos.mjs) is compared the same way. A run
 * that captures these as well as what a change reached catches up on what
 * an earlier run missed, such as one cancelled before it captured.
 */
export function staleTemplates(sources, entries = {}, newer = new Set()) {
  return [...sources]
    .filter(([slug, source]) =>
      Object.hasOwn(entries, slug)
        ? !newer.has(slug) && entries[slug].source !== source
        : true
    )
    .map(([slug]) => slug)
    .sort();
}

/** Every image file an index names, sorted. */
export function shotFiles(index) {
  const files = new Set();
  for (const entry of Object.values(index.templates)) {
    for (const viewports of Object.values(entry.pages)) {
      for (const schemes of Object.values(viewports)) {
        for (const sizes of Object.values(schemes)) {
          for (const size of Object.keys(SIZES)) files.add(sizes[size].file);
        }
      }
    }
  }
  return [...files].sort();
}

const SHARED = new RegExp(`^${TEMPLATES_DIR}/_[^/]+/`);

/**
 * Whether a change to `path` may change every project: the reader
 * (SOURCE_CODE), the base (BASE_DIR), or a folder templates share that holds
 * no part.
 */
function reachesEverything(path) {
  return (
    SOURCE_CODE.includes(path) ||
    path.startsWith(`${BASE_DIR}/`) ||
    (SHARED.test(path) && !partOfPath(path))
  );
}

/**
 * The parts among `ids` a change reaches, given the repo paths it touched,
 * for a tool that runs each part's own project, such as its browser tests.
 * A part is reached by a change to its own folder or to a part it needs:
 * `needs(id)` gives the parts its project holds, itself included, by name,
 * or null when they aren't known, as for a part failing its checks, which a
 * change to any part reaches. Every part is reached by a change that may
 * change every project (the reader, the base, a shared folder that is no
 * part) and by one to `code`, the tool's own files. Only names in `ids` come
 * back, sorted.
 */
export function touchedParts(paths, ids, needs = () => null, code = []) {
  const known = [...ids].sort();
  if (paths.some(path => code.includes(path) || reachesEverything(path))) {
    return known;
  }
  const changed = new Set(paths.map(partOfPath).filter(Boolean));
  if (changed.size === 0) return [];
  return known.filter(id => {
    const held = needs(id);
    return held === null || held.some(part => changed.has(part));
  });
}

/**
 * The templates a change reaches, given the repo paths it touched:
 * `{ slugs, recapture }`. A template is reached by a change to a file in its
 * own folder, or in a block or scene it holds: `partsOf(slug)` gives the
 * parts a template holds, by name (a record's `parts`), or null when they
 * aren't known, as for a template that fails its checks, which any change
 * to a part reaches. Every template in `slugs` is reached by a change to the
 * base (BASE_DIR) or to any other folder under templates/ that templates
 * share (its name starts with `_`), to the reader (SOURCE_CODE) or to the
 * capture code (CAPTURE_CODE). `recapture` is true for the capture code
 * alone: then every template is captured anew, and otherwise one whose
 * source an index entry already records keeps it. Only slugs in `slugs`,
 * the templates the checkout has, come back, sorted.
 */
export function touchedTemplates(paths, slugs, partsOf = () => null) {
  const known = [...slugs].sort();
  if (paths.some(path => CAPTURE_CODE.includes(path))) {
    return { slugs: known, recapture: true };
  }
  const parts = new Set(paths.map(partOfPath).filter(Boolean));
  if (paths.some(reachesEverything)) return { slugs: known, recapture: false };
  const touched = new Set(templatePaths(paths).slugs);
  const holds = slug => {
    if (parts.size === 0) return false;
    const held = partsOf(slug);
    return held === null || held.some(id => parts.has(id));
  };
  return {
    slugs: known.filter(slug => touched.has(slug) || holds(slug)),
    recapture: false,
  };
}

/** A gray panel for each frame that opens another site. */
export const OUTSIDE_FRAME_STYLE =
  'iframe:is([src^="http"], [src^="//"]) { background: #e5e3df; }';

/**
 * Has `page`, a page of `origin`, open an empty page in each frame that would
 * open another site, such as an embedded map. A capture waits for the network
 * to go quiet, so a slow answer from that site would fail a template that is
 * fine, and a map draws nothing while the capture's clock stands still. The
 * empty page lets OUTSIDE_FRAME_STYLE show, which goes on the template's own
 * page because a tall capture doesn't paint what is inside a frame below the
 * window. An image or a font from another host is the template's own, and
 * loads as it does for a visitor.
 */
export async function emptyOutsideFrames(page, origin) {
  await page.route(
    url => /^https?:$/.test(url.protocol) && url.origin !== origin,
    route => {
      const request = route.request();
      return request.isNavigationRequest() && request.frame().parentFrame()
        ? route.fulfill({ contentType: 'text/html', body: '' })
        : route.fallback();
    }
  );
}

/** How long the network stays quiet before a capture, and the most to wait. */
const QUIET_MS = 500;
const QUIET_MAX_MS = 15_000;

/** The most to wait for a page to draw, in real time, and between looks. */
const DRAWN_MAX_MS = 15_000;
const LOOK_MS = 50;

const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

/**
 * The requests a page has open, from `client`, a DevTools session of it:
 * `{ open, last }`, their addresses by id, and when one last started or
 * ended. Playwright's own request events, and its `networkidle`, can't stand
 * in for it: once a page has a route (emptyOutsideFrames), they leave out a
 * request its service worker holds until the worker answers. The auth kit's
 * mock API answers from one, and takes as long as a password's hash does.
 */
export async function watchRequests(client) {
  const network = { open: new Map(), last: Date.now() };
  client.on('Network.requestWillBeSent', ({ requestId, request }) => {
    network.open.set(requestId, request.url);
    network.last = Date.now();
  });
  for (const ended of ['Network.loadingFinished', 'Network.loadingFailed']) {
    client.on(ended, ({ requestId }) => {
      network.open.delete(requestId);
      network.last = Date.now();
    });
  }
  await client.send('Network.enable');
  return network;
}

/**
 * Waits until no request of `network` (watchRequests) has started or ended
 * for `quiet` milliseconds, with none open, or fails after `most`.
 */
export async function quietNetwork(
  network,
  { quiet = QUIET_MS, most = QUIET_MAX_MS } = {}
) {
  const deadline = Date.now() + most;
  while (network.open.size || Date.now() - network.last < quiet) {
    if (Date.now() > deadline) {
      throw new CaptureError(
        network.open.size
          ? `requests never finished: ${[...network.open.values()].join(', ')}`
          : 'the page never stopped making requests'
      );
    }
    await pause(LOOK_MS);
  }
}

/**
 * Why `page`, a document, isn't drawn yet, or null once it shows some text,
 * an image or a control outside a loading state: a progress indicator with
 * no value, or a part marked `aria-busy`. A page that is only a spinner is
 * one still loading. It runs in the captured page, written out as its own
 * source, so it uses nothing from this module.
 */
export function drawnProblem(page = globalThis.document) {
  const LOADING =
    '[role="progressbar"]:not([aria-valuenow]), progress:not([value]), ' +
    '[aria-busy="true"]';
  const SHOWN =
    'img, svg, canvas, video, iframe, button, input, select, textarea';
  let isLoading = false;
  // Text for a screen reader alone sits in a box a pixel wide.
  const isSeen = element => {
    const { width, height } = element.getBoundingClientRect();
    return (
      width > 1 &&
      height > 1 &&
      element.checkVisibility({
        opacityProperty: true,
        visibilityProperty: true,
      })
    );
  };
  const shows = element => {
    if (element.matches('script, style, noscript, template')) return false;
    if (element.matches(LOADING)) {
      isLoading ||= isSeen(element);
      return false;
    }
    if (element.matches(SHOWN)) return isSeen(element);
    for (const node of element.childNodes) {
      if (node.nodeType === 3 && node.data.trim() && isSeen(element)) {
        return true;
      }
      if (node.nodeType === 1 && shows(node)) return true;
    }
    return false;
  };
  if (shows(page.body)) return null;
  return isLoading
    ? 'the page still shows only its loading state'
    : 'the page shows nothing';
}

/** Looks at `page` until it has drawn, for `most` ms; the last problem, or null. */
async function drawnWithin(page, most) {
  const deadline = Date.now() + most;
  for (;;) {
    const problem = await page.evaluate(drawnProblem);
    if (!problem || Date.now() > deadline) return problem;
    await pause(LOOK_MS);
  }
}

/**
 * Waits for `page`, loaded with its clock standing still, to be ready for
 * its picture: the app drawn, and its network quiet (`quiet()`), what it
 * asks for as it draws included. `settle()` then moves the clock on, for the
 * timers that set the page up. It comes after the wait, so how long the app
 * took to load doesn't change the picture. An app that isn't drawn by then,
 * such as one that draws from a timer, gets the same once more, and is a
 * CaptureError if that doesn't do it.
 */
export async function untilDrawn(page, { quiet, settle, most = DRAWN_MAX_MS }) {
  let problem;
  for (let turn = 0; turn < 2; turn += 1) {
    await quiet();
    const isLate = await drawnWithin(page, most);
    await quiet();
    await settle();
    await quiet();
    problem = await page.evaluate(drawnProblem);
    if (!isLate && !problem) return;
  }
  if (problem) throw new CaptureError(`${problem} after ${most / 1000} s`);
}

/**
 * How much of a picture is something, from 0 to 1: the share of its pixels,
 * as a Uint32Array of RGBA, that stand out from its commonest color. It runs
 * in the browser that encodes the pictures, written out as its own source, so
 * it uses nothing from this module.
 */
export function paintedShare(pixels) {
  const counts = new Map();
  for (let i = 0; i < pixels.length;) {
    const color = pixels[i];
    const from = i;
    while (i < pixels.length && pixels[i] === color) i += 1;
    counts.set(color, (counts.get(color) ?? 0) + i - from);
  }
  const [[ground]] = [...counts].sort((a, b) => b[1] - a[1]);
  const standsOut = color =>
    [0, 8, 16].some(
      bits =>
        Math.abs(((color >>> bits) & 255) - ((ground >>> bits) & 255)) > 16
    );
  let painted = 0;
  for (const [color, count] of counts) {
    if (standsOut(color)) painted += count;
  }
  return painted / pixels.length;
}

/**
 * The least of a picture that is painted in one worth publishing. A spinner
 * alone on a page is 0.0001 of it, and the sparsest page the templates and
 * parts have, a block's own project with one control on it, is over 0.006.
 */
export const PAINTED_MIN = 0.002;

/** What's wrong with a picture painted by `share` (paintedShare), or null. */
export const blankProblem = share =>
  share < PAINTED_MIN
    ? `the picture is all but blank: ${(share * 100).toFixed(3)}% of it is ` +
      `painted, and a page has at least ${PAINTED_MIN * 100}%`
    : null;
