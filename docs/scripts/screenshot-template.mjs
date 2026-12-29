#!/usr/bin/env node
/**
 * Screenshots of the templates, for the gallery (#2704): every page each
 * manifest lists, at desktop and phone width, in each color scheme the
 * template shows, plus a tall capture of the page its card shows (its
 * manifest's `card`, or its home page), as WebP at full and card size, with
 * an index of them.
 *
 * Usage:
 *   pnpm --filter @allxsmith/bestax-docs screenshot:template <slug>...
 *   node docs/scripts/screenshot-template.mjs <slug>...
 *   node docs/scripts/screenshot-template.mjs --all
 *   node docs/scripts/screenshot-template.mjs --since origin/main
 *   node docs/scripts/screenshot-template.mjs --since origin/main --stale
 *
 *   --all            every template
 *   --since <ref>    the templates the changes since <ref> reach, committed
 *                    or not, a change to a block or scene reaching each
 *                    template that holds it, less those whose source the
 *                    index already records (touchedTemplates and sourceHash
 *                    in scripts/lib/template-shots.mjs)
 *   --stale          also every template, block and scene whose entry the
 *                    index in <out> lacks or records another source for,
 *                    and with --demos, every template whose entry the demo
 *                    index lacks or records another source for
 *                    (staleTemplates), so what an earlier run missed is
 *                    captured by the next. With no index, that is all of
 *                    them. It joins any of the choices above, or stands
 *                    alone. One that fails the reader's checks, whose
 *                    source can't be read or whose slug can't name a demo
 *                    is left to a run that names it or reaches it. One
 *                    that fails to capture stays behind, so each --stale
 *                    run takes it again, and fails, until it passes
 *   --out <dir>      where the images and index.json go; default
 *                    docs/static/template-shots, which git ignores and the
 *                    docs build serves
 *   --base <url>     where a reader finds the images, written into the index:
 *                    a site path or an https URL ending in "/"; default
 *                    /template-shots/
 *   --demos <dir>    also hand each template's build on as its live demo
 *                    (#2705): <dir>/<slug> for each build whose files the
 *                    demo index in <dir> does not already record, and that
 *                    index, demos.json (scripts/lib/template-demos.mjs), when
 *                    it changed. The folder starts new, empty, or with the
 *                    last demos.json, and ends empty when nothing changed.
 *                    A template whose demo comes from a commit the checkout
 *                    doesn't reach, as on a re-run of an old run, keeps it
 *   --refresh-demos  with --demos, hand on every demo the run builds, also
 *                    one whose files are the ones deployed, so its
 *                    deployment never ages out of the host
 *   --no-card-jpg    leave docs/static/img/templates/<slug>.jpg alone
 *
 * scripts/lib/template-shots.mjs decides what is captured, names each image
 * by its content's hash and holds the index's shape. A run keeps the index
 * already in <out> for the templates it does not capture, drops the
 * templates the checkout no longer has, and removes the images in <out> the
 * index no longer names. A run with a template that fails its checks, its
 * build or a capture exits 1 once the rest are done. One run at a time
 * writes to an <out> folder: two at once would each merge into the index
 * the other is replacing, which is why CI runs them one after another.
 *
 * Each template is built as a visitor's copy builds (template-build.mjs) and
 * served on 127.0.0.1, then captured in headless Chromium with the clock
 * frozen, reduced motion, lazy images loaded, the network idle and the fonts
 * ready, so a capture changes when the template does. A frame that opens
 * another site, such as a map, is a plain panel (emptyOutsideFrames in
 * scripts/lib/template-shots.mjs). A template that holds the auth kit (signsIn
 * in scripts/lib/template-shots.mjs) is captured as a visitor sees each page: a
 * page a signed-out visitor stays on, such as its sign-in page, signed out, and
 * a page that sends them to the kit's sign-in page, signed in as the kit's
 * first demo account, through the demo endpoints its mock API serves
 * (openSignedIn). Each page is waited for in real time until its app has drawn
 * more than a loading state (untilDrawn), since the frozen clock says nothing
 * about a slow computation. A capture fails on a page that hasn't drawn by
 * then, on a picture that is all but blank (blankProblem), so neither reaches
 * the gallery, on an uncaught error in the page, on a
 * request to the build that does not succeed, and on the page viewer warning
 * that it can't list one of the template's routes (consoleProblem). These are
 * our captures of each template, never an upstream's preview images.
 *
 * A demo is the same build the captures are taken from, so a template that
 * captures cleanly has loaded every page its manifest lists from that build,
 * served here, with no failed request to it.
 *
 * Each block and scene with a project of its own (partPreviews in
 * scripts/lib/templates.mjs) is captured the same way, its one page in both
 * color schemes, under its partSlug (`block-hero`), for the gallery's Blocks
 * page. A part gets no demo and no card, and a change to it, or to a part it
 * needs, captures it again as it does the templates that hold it. Building
 * it is also what checks the types of a part's own preview.
 *
 * Until the images have a home outside git, each template also keeps the
 * card the Templates page shows today, static/img/templates/<slug>.jpg,
 * which this writes at 1280x800 too, of the card's page, and
 * scripts/templates.test.mjs holds each template to.
 *
 * It needs the network for npm and a browser. If Chromium is missing,
 * install it once:
 *   pnpm --filter @allxsmith/bestax-docs exec playwright install chromium
 */
/* global document, createImageBitmap, MutationObserver, OffscreenCanvas -- page.evaluate() callbacks execute in the browser */
import { spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import {
  INDEX_FILE,
  VIEWPORTS,
  capturePlan,
  cardSize,
  checkShotIndex,
  emptyIndex,
  CaptureError,
  blankProblem,
  cardPage,
  consoleProblem,
  emptyOutsideFrames,
  filesHash,
  openSignedIn,
  signsIn,
  mergeShotIndex,
  paintedShare,
  quietNetwork,
  OUTSIDE_FRAME_STYLE,
  schemesOf,
  shotFile,
  shotFiles,
  sourceHash,
  staleTemplates,
  templateEntry,
  touchedTemplates,
  untilDrawn,
  watchRequests,
} from '../../scripts/lib/template-shots.mjs';
import {
  PAGE_VIEWER,
  PAGE_VIEWER_HIDDEN,
  TemplateError,
  materializeTemplate,
  hasPreview,
  pageUrl,
  parsePartId,
  partDir,
  partPreviews,
  partSlug,
  projectDirs,
  projectFiles,
  readTemplates,
  sharedPaths,
  templatePaths,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import {
  DEMO_INDEX_FILE,
  DEMO_PROJECT,
  checkDemoIndex,
  demoChange,
  demoSlugProblem,
  indexAction,
  mergeDemoIndex,
  withDemoLinks,
} from '../../scripts/lib/template-demos.mjs';
import {
  Failure,
  buildProject,
  copyBuild,
  filesIn,
  serveBuild,
} from './template-build.mjs';

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)));
const REPO = dirname(DOCS);

/** The default home of the images, which the docs build serves. */
const OUT = join(DOCS, 'static', 'template-shots');
const BASE = '/template-shots/';

/** The Templates page's card today, and its size. */
const CARDS = join(DOCS, 'static', 'img', 'templates');
const CARD_JPG = { width: 1280, height: 800 };

/** WebP quality, from 0 to 1. */
const QUALITY = 0.8;

/**
 * The time the page's clock stands at, so a template that shows a date or
 * counts down shows the same thing on every run.
 */
const CLOCK = new Date('2027-01-15T12:00:00Z');

/** How far the frozen clock is moved on after load, for timers that set up the page. */
const SETTLE_MS = 2000;

function git(...args) {
  const result = spawnSync('git', args, { cwd: REPO, encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Failure(
      `\`git ${args.join(' ')}\` failed: ${result.stderr.trim()}`
    );
  }
  return result.stdout;
}

/**
 * The commit a template's captures were taken at, marked `-dirty` when a
 * folder its project is written from (projectDirs) has changes git has not
 * committed, which the captures include.
 */
function commitOf(record) {
  const head = git('rev-parse', 'HEAD').trim();
  const dirty = git(
    'status',
    '--porcelain',
    '--',
    ...projectDirs(record)
  ).trim();
  return dirty ? `${head}-dirty` : head;
}

/** Every repo path changed since `ref`'s merge base, committed or not. */
function changedSince(ref) {
  const base = git('merge-base', ref, 'HEAD').trim();
  return git('diff', '--name-only', '-z', '--no-renames', base)
    .split('\0')
    .filter(Boolean);
}

const USAGE =
  'usage: screenshot-template.mjs [<slug>... | --all | --since <ref>] ' +
  '[--stale] [--out <dir>] [--base <url>] [--demos <dir>] [--refresh-demos] ' +
  '[--no-card-jpg], with at least one of the choices or --stale';

function options() {
  let parsed;
  try {
    parsed = parseArgs({
      allowPositionals: true,
      options: {
        all: { type: 'boolean' },
        since: { type: 'string' },
        stale: { type: 'boolean' },
        out: { type: 'string' },
        base: { type: 'string' },
        demos: { type: 'string' },
        'refresh-demos': { type: 'boolean' },
        'no-card-jpg': { type: 'boolean' },
      },
    });
  } catch (err) {
    throw new Failure(`${err.message}\n${USAGE}`);
  }
  const { values, positionals } = parsed;
  const odd = positionals.filter(
    slug => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  );
  if (odd.length) {
    throw new Failure(`${odd.join(', ')}: not a template's slug\n${USAGE}`);
  }
  const modes = [positionals.length > 0, values.all, values.since].filter(
    Boolean
  );
  if (modes.length > 1 || (modes.length === 0 && !values.stale)) {
    throw new Failure(USAGE);
  }
  if (values['refresh-demos'] && !values.demos) throw new Failure(USAGE);
  const base = values.base ?? BASE;
  const bad = checkShotIndex(emptyIndex(base));
  if (bad.length) throw new Failure(`--base "${base}": ${bad.join('; ')}`);
  return {
    slugs: positionals,
    all: Boolean(values.all),
    since: values.since,
    stale: Boolean(values.stale),
    out: resolve(values.out ?? OUT),
    base,
    demos: values.demos ? resolve(values.demos) : null,
    refreshDemos: Boolean(values['refresh-demos']),
    cardJpg: !values['no-card-jpg'],
  };
}

/**
 * The demo index already in `dir`, checked, or null for none. The folder
 * must be new, empty, or hold that index alone, so every build a run leaves
 * in it is one the run made.
 */
function previousDemos(dir) {
  const held = existsSync(dir) ? readdirSync(dir) : [];
  if (held.some(name => name !== DEMO_INDEX_FILE)) {
    throw new Failure(
      `${dir} holds more than ${DEMO_INDEX_FILE}; give --demos a new or ` +
        `empty folder, or one with the last ${DEMO_INDEX_FILE} alone`
    );
  }
  if (!held.length) return null;
  const file = join(dir, DEMO_INDEX_FILE);
  let index;
  try {
    index = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Failure(`${file} is not valid JSON: ${err.message}`);
  }
  const problems = checkDemoIndex(index);
  if (problems.length) {
    throw new Failure(
      `${file} is not a demo index this script writes:\n` +
        problems.map(p => `  ${p}`).join('\n')
    );
  }
  return index;
}

/** Every file under `dir`, as filesHash reads files. */
function treeFiles(dir, prefix = '') {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap(
    entry => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return treeFiles(dir, path);
      const full = join(dir, path);
      return [
        {
          path,
          mode: statSync(full).mode & 0o100 ? 0o755 : 0o644,
          content: readFileSync(full),
        },
      ];
    }
  );
}

/** The index already in `out`, checked, or null for none. */
function previousIndex(out) {
  const file = join(out, INDEX_FILE);
  if (!existsSync(file)) return null;
  let index;
  try {
    index = JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    throw new Failure(`${file} is not valid JSON: ${err.message}`);
  }
  const problems = checkShotIndex(index);
  if (problems.length) {
    throw new Failure(
      `${file} is not an index this script writes:\n` +
        problems.map(p => `  ${p}`).join('\n')
    );
  }
  return index;
}

/** `bytes` as base64, for page.evaluate(), which takes JSON. */
const base64 = bytes => Buffer.from(bytes).toString('base64');

/**
 * Encodes a PNG as `type` at `width` x `height`, in the browser, which has
 * the WebP encoder Chromium ships, so no image package is needed.
 */
async function encode(page, png, { width, height }, type = 'image/webp') {
  const out = await page.evaluate(
    async ({ png, width, height, type, quality }) => {
      const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
      const bitmap = await createImageBitmap(
        new Blob([bytes], { type: 'image/png' }),
        { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' }
      );
      const canvas = new OffscreenCanvas(width, height);
      canvas.getContext('2d').drawImage(bitmap, 0, 0);
      const blob = await canvas.convertToBlob({ type, quality });
      if (blob.type !== type) throw new Error(`no ${type} encoder`);
      const data = new Uint8Array(await blob.arrayBuffer());
      let text = '';
      for (let i = 0; i < data.length; i += 0x8000) {
        text += String.fromCharCode(...data.subarray(i, i + 0x8000));
      }
      return btoa(text);
    },
    { png: base64(png), width, height, type, quality: QUALITY }
  );
  return Buffer.from(out, 'base64');
}

/** Fails when `png` is all but blank (blankProblem). `page` is the encoder. */
async function checkPainted(page, png) {
  const share = await page.evaluate(async png => {
    const bytes = Uint8Array.from(atob(png), c => c.charCodeAt(0));
    const bitmap = await createImageBitmap(new Blob([bytes]));
    const { width, height } = bitmap;
    const context = new OffscreenCanvas(width, height).getContext('2d');
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, width, height);
    return globalThis.paintedShare(new Uint32Array(data.buffer));
  }, base64(png));
  const problem = blankProblem(share);
  if (problem) throw new Failure(problem);
}

/**
 * Opens `url` in a fresh page of `context` and waits for it to draw and
 * settle (untilDrawn), failing on a page that doesn't, an uncaught error in
 * it, a request to `origin` that does not succeed, or a console message
 * consoleProblem takes for one.
 */
async function openPage(context, url, origin, { viewer = false } = {}) {
  const page = await context.newPage();
  // A capture shows the template, not the gallery's page viewer in its
  // corner, but for the viewer's own project, which is a picture of it.
  if (!viewer) {
    await page.addInitScript(({ key, value }) => {
      try {
        localStorage.setItem(key, value);
      } catch {
        // A page that refuses storage shows the viewer; nothing fails.
      }
    }, PAGE_VIEWER_HIDDEN);
  }
  const problems = [];
  const ours = address => new URL(address).origin === origin;
  page.on('pageerror', err => problems.push(`the page threw: ${err.message}`));
  page.on('console', message => {
    const problem = consoleProblem(message.type(), message.text());
    if (problem) problems.push(problem);
  });
  page.on('response', response => {
    if (ours(response.url()) && response.status() >= 400) {
      problems.push(`${response.status()} for ${response.url()}`);
    }
  });
  page.on('requestfailed', request => {
    if (ours(request.url())) {
      problems.push(`${request.url()} failed: ${request.failure()?.errorText}`);
    }
  });
  /** Fails on anything the page has done wrong so far. */
  const check = () => {
    if (problems.length) {
      throw new Failure(`${url}:\n${problems.map(p => `  ${p}`).join('\n')}`);
    }
  };
  // Lazy images and frames load as the page opens, so a tall capture shows
  // the ones below the window too, and the network going idle covers them.
  await page.addInitScript(() => {
    const eager = node => {
      if (node.getAttribute?.('loading') === 'lazy') {
        node.setAttribute('loading', 'eager');
      }
      node.querySelectorAll?.('[loading="lazy"]').forEach(eager);
    };
    new MutationObserver(records => {
      for (const record of records) {
        eager(record.target);
        record.addedNodes.forEach(eager);
      }
    }).observe(document, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['loading'],
    });
  });
  // Installed, the clock runs on from its time; paused, it stands still
  // until runFor moves it.
  await page.clock.install({ time: new Date(CLOCK.getTime() - 1000) });
  await page.clock.pauseAt(CLOCK);
  const network = await watchRequests(await context.newCDPSession(page));
  await emptyOutsideFrames(page, origin);
  await page.goto(url, { waitUntil: 'networkidle' });
  await page.addStyleTag({ content: OUTSIDE_FRAME_STYLE });
  try {
    await untilDrawn(page, {
      quiet: () => quietNetwork(network),
      settle: () => page.clock.runFor(SETTLE_MS),
    });
  } catch (err) {
    // What the page did wrong is likelier why it never drew.
    check();
    throw err;
  }
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images].map(image => image.decode().catch(() => {}))
    );
    await document.fonts.ready;
  });
  check();
  return { page, check };
}

/**
 * Signs the visitor of `page`, an auth kit template's, in as the kit's first
 * demo account, through the endpoints the kit's mock API serves for the
 * demo: the accounts it lists, and signing in as one by email.
 */
async function signInDemo(page) {
  const problem = await page.evaluate(async () => {
    const listed = await fetch('/api/demo/accounts');
    if (!listed.ok) return `/api/demo/accounts answered ${listed.status}`;
    const [first] = (await listed.json()).accounts ?? [];
    if (!first) return 'the demo lists no account';
    const signed = await fetch('/api/demo/sign-in-as', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: first.email }),
    });
    if (!signed.ok) return `/api/demo/sign-in-as answered ${signed.status}`;
    // The session the next page reads, so a sign-in that didn't hold says so.
    const session = await fetch('/api/session');
    const { user } = session.ok ? await session.json() : {};
    return user
      ? null
      : `${first.email} is signed in, but /api/session has no user`;
  });
  if (problem) {
    throw new Failure(`signing in to capture ${page.url()}: ${problem}`);
  }
}

/** The context a capture runs in: its window, its scheme, reduced motion. */
function contextFor(browser, viewport, scheme) {
  const { width, height, scale } = VIEWPORTS[viewport];
  return browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: scale,
    isMobile: viewport === 'phone',
    hasTouch: viewport === 'phone',
    colorScheme: scheme,
    reducedMotion: 'reduce',
  });
}

/**
 * One capture as a PNG, with its size in pixels, signed in where the page
 * needs it when `signIn` is given (openSignedIn), and with the page viewer
 * as `opening` says (openPage).
 */
async function capture(
  browser,
  url,
  origin,
  { viewport, scheme },
  signIn,
  opening
) {
  const context = await contextFor(browser, viewport, scheme);
  try {
    const { page, check } = await openSignedIn(
      address => openPage(context, address, origin, opening),
      url,
      signIn
    );
    const { width, height, scale, maxHeight } = VIEWPORTS[viewport];
    let clip;
    if (maxHeight) {
      const length = await page.evaluate(
        () => document.documentElement.scrollHeight
      );
      clip = {
        x: 0,
        y: 0,
        width,
        height: Math.max(height, Math.min(length, maxHeight)),
      };
    }
    const png = await page.screenshot({
      type: 'png',
      animations: 'disabled',
      caret: 'hide',
      fullPage: Boolean(clip),
      clip,
    });
    check();
    const size = clip ?? { width, height };
    return {
      png,
      size: { width: size.width * scale, height: size.height * scale },
    };
  } finally {
    await context.close();
  }
}

/** Runs `take`, and says which capture it was when it fails. */
async function naming({ path, viewport, scheme }, take) {
  try {
    return await take();
  } catch (err) {
    const where = `${path} ${viewport} ${scheme}: `;
    // main prints the one or the other, by the kind of error.
    err.message = where + err.message;
    err.stack = where + err.stack;
    throw err;
  }
}

/**
 * Captures one template's pages into `out`, and returns its index entry as
 * `shots`, whose source is the hash of the files the build was made from.
 * With `demos`, a folder, its build is that template's demo too, with
 * withDemoLinks' links in its HTML: `demo` is its entry in the demo index,
 * and the build is copied to `demos`/<slug> unless `deployed`, the demo
 * index's entry, already has the same files and `refreshDemos` isn't set.
 */
async function shootTemplate(
  browser,
  encoder,
  record,
  { out, cardJpg, demos, refreshDemos },
  deployed
) {
  const work = mkdtempSync(join(tmpdir(), `template-${record.slug}-`));
  let server;
  try {
    await materializeTemplate(REPO, record.target ?? record.slug, work);
    const source = sourceHash(filesIn(work), capturePlan(record));
    const bestax = await buildProject(work);
    server = await serveBuild(join(work, 'dist'));
    const origin = new URL(server.url).origin;
    const signIn = signsIn(record) ? signInDemo : null;
    const opening = { viewer: record.target === PAGE_VIEWER };
    const shots = [];
    for (const step of capturePlan(record)) {
      const url = pageUrl(server.url, step.path);
      const { png, size } = await naming(step, async () => {
        const taken = await capture(
          browser,
          url,
          origin,
          step,
          signIn,
          opening
        );
        await checkPainted(encoder, taken.png);
        return taken;
      });
      const image = {};
      for (const [name, dims] of [
        ['full', size],
        ['card', cardSize(size)],
      ]) {
        const bytes = await encode(encoder, png, dims);
        const file = shotFile(record.slug, bytes);
        writeOnce(join(out, file), bytes);
        image[name] = { file, ...dims };
      }
      shots.push({ ...step, ...image });
      console.log(
        `screenshot-template: ${record.slug} ${step.path} ` +
          `${step.viewport} ${step.scheme}`
      );
    }
    // A part has no card of its own on the Templates page.
    if (cardJpg && !record.target) {
      const step = {
        path: cardPage(record),
        viewport: 'card JPG',
        scheme: schemesOf(record)[0],
      };
      const context = await browser.newContext({
        viewport: CARD_JPG,
        deviceScaleFactor: 1,
        colorScheme: step.scheme,
        reducedMotion: 'reduce',
      });
      try {
        const png = await naming(step, async () => {
          const { page, check } = await openSignedIn(
            address => openPage(context, address, origin, opening),
            pageUrl(server.url, step.path),
            signIn
          );
          const taken = await page.screenshot({
            type: 'png',
            animations: 'disabled',
            caret: 'hide',
          });
          check();
          await checkPainted(encoder, taken);
          return taken;
        });
        const jpg = await encode(encoder, png, CARD_JPG, 'image/jpeg');
        writeAtomic(join(CARDS, `${record.slug}.jpg`), jpg);
      } finally {
        await context.close();
      }
    }
    const commit = commitOf(record);
    let demo;
    if (demos) {
      const dist = join(work, 'dist');
      // The demo alone says what it is before a script runs: the screenshots
      // are of the build as a visitor's copy has it.
      const index = join(dist, 'index.html');
      writeFileSync(index, withDemoLinks(readFileSync(index, 'utf8'), record));
      const build = filesHash(treeFiles(dist));
      const change = demoChange(deployed, { source, build }, refreshDemos);
      if (change.copy) {
        copyBuild(dist, join(demos, record.slug));
      }
      if (change.record) demo = { source, build, commit, bestax };
    }
    return { shots: templateEntry({ commit, bestax, source }, shots), demo };
  } finally {
    await server?.close();
    rmSync(work, { recursive: true, force: true });
  }
}

/**
 * Writes `bytes` beside `target` and renames them into place, so a failed
 * write leaves whatever was at `target` as it was, and no part-written file
 * beside it.
 */
function writeAtomic(target, bytes) {
  mkdirSync(dirname(target), { recursive: true });
  const partial = `${target}.${process.pid}.partial`;
  try {
    writeFileSync(partial, bytes);
    renameSync(partial, target);
  } catch (err) {
    rmSync(partial, { force: true });
    throw err;
  }
}

/**
 * Writes an image named by its content's hash, unless the file is there,
 * which is then the same image.
 */
function writeOnce(target, bytes) {
  if (!existsSync(target)) writeAtomic(target, bytes);
}

const reaches = new Map();

/**
 * The templates of `templates`, an index's entries by slug, whose commits
 * the checkout doesn't reach, such as on a re-run of an old run. A commit
 * git can't place, such as one this clone lacks, counts as one it reaches.
 */
function newerThanHead(templates = {}) {
  const newer = new Set();
  for (const [slug, { commit }] of Object.entries(templates)) {
    if (!reaches.has(commit)) {
      const result = spawnSync(
        'git',
        ['merge-base', '--is-ancestor', commit.replace(/-dirty$/, ''), 'HEAD'],
        { cwd: REPO }
      );
      reaches.set(commit, result.status !== 1);
    }
    if (!reaches.get(commit)) newer.add(slug);
  }
  return newer;
}

/** Removes the images in `out` that `index` no longer names. */
function prune(out, index) {
  const keep = new Set(shotFiles(index));
  for (const slug of readdirSync(out)) {
    const dir = join(out, slug);
    if (!/^[a-z0-9-]+$/.test(slug) || !statSync(dir).isDirectory()) continue;
    for (const name of readdirSync(dir)) {
      if (/^[0-9a-f]{16}\.webp$/.test(name) && !keep.has(`${slug}/${name}`)) {
        rmSync(join(dir, name));
      }
    }
    if (readdirSync(dir).length === 0) rmSync(dir, { recursive: true });
  }
}

async function main() {
  const opts = options();
  const previous = previousIndex(opts.out);
  const lastDemos = opts.demos ? previousDemos(opts.demos) : null;
  if (previous && previous.base !== opts.base && !opts.all) {
    throw new Failure(
      `${join(opts.out, INDEX_FILE)} keeps its images at ${previous.base}, ` +
        `and this run would write to ${opts.base}; capture every template ` +
        '(--all) to move them'
    );
  }
  const tracked = trackedTemplates(REPO);
  const { templates, problems, shared } = readTemplates(REPO, { tracked });
  // Each block's and scene's own project is captured beside the templates,
  // under its partSlug, for the gallery's Blocks page; none gets a demo.
  const previews = partPreviews(shared);
  // Every template folder, and every part folder with a project of its own,
  // whether its checks pass or not, so one that fails them keeps its entry
  // rather than losing it to the merge.
  const partFolders = new Map(
    [...sharedPaths(tracked).parts]
      .map(([id, files]) => ({ id, kind: parsePartId(id).kind, files }))
      .filter(hasPreview)
      .map(part => [partSlug(part.id), partDir(part.id)])
  );
  const folders = [...templatePaths(tracked).slugs, ...partFolders.keys()];
  const bySlug = new Map(
    [...templates, ...previews].map(record => [record.slug, record])
  );
  let wanted = opts.slugs;
  let recapture = true;
  if (opts.all) wanted = folders;
  else if (opts.since) {
    // A part's own captures change with it as well as with what it needs.
    const partsOf = slug => {
      const record = bySlug.get(slug);
      if (!record) return null;
      return record.target ? [record.target, ...record.parts] : record.parts;
    };
    ({ slugs: wanted, recapture } = touchedTemplates(
      changedSince(opts.since),
      folders,
      partsOf
    ));
  }

  const failed = [];
  /**
   * Records a template that failed, and carries on with the rest. A failure
   * of our own explains itself; anything else prints its stack.
   */
  const failure = (slug, err) => {
    failed.push(slug);
    const known =
      err instanceof Failure ||
      err instanceof TemplateError ||
      err instanceof CaptureError;
    console.error(
      `screenshot-template: ${slug}: ${known ? err.message : err.stack}`
    );
  };
  // A problem is a template's when it names the template's folder, with or
  // without a slash after it, and a part's when it names the part's. One
  // that names no such folder, such as a schema's, can refuse every
  // template, so each refused template prints it too.
  const names = (problem, slug) =>
    new RegExp(
      `${(partFolders.get(slug) ?? `templates/${slug}`).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9-])`
    ).test(problem);
  for (const slug of wanted.filter(slug => !bySlug.has(slug))) {
    const own = problems.filter(
      p => names(p, slug) || !folders.some(other => names(p, other))
    );
    failure(
      slug,
      new Failure(
        folders.includes(slug)
          ? `fails its checks:\n${own.map(p => `  ${p}`).join('\n')}`
          : `is no template; the templates are ${folders.join(', ')}`
      )
    );
  }
  wanted = wanted.filter(slug => bySlug.has(slug));

  // Moving the images to a new base keeps nothing from the old one, so a
  // template that failed on the move has no screenshots until it passes.
  const keep = previous?.base === opts.base ? previous : null;
  // An entry from a commit this checkout doesn't reach, such as on a re-run
  // of an old run, stays as it is, so the run can't roll the index back.
  const newer = newerThanHead(keep?.templates);
  if (newer.size) {
    console.log(
      `screenshot-template: ${[...newer].join(', ')} keep their entries, ` +
        'from commits this checkout does not reach'
    );
  }
  // A demo from a commit this checkout doesn't reach stays as it is, so the
  // run neither deploys an older build over it nor records an older entry.
  const demosNewer = newerThanHead(lastDemos?.templates);
  if (demosNewer.size) {
    console.log(
      `screenshot-template: ${[...demosNewer].join(', ')} keep their demos, ` +
        'from commits this checkout does not reach'
    );
  }

  /** Each template's sourceHash at the checkout, by slug, once read. */
  const sources = new Map();
  const readSource = async slug => {
    const record = bySlug.get(slug);
    const files = await projectFiles(REPO, record.target ?? slug, {
      tracked,
      shared,
    });
    sources.set(slug, sourceHash(files, capturePlan(record)));
  };
  // A part's own project gets captures and no demo.
  const demoProblem = slug =>
    opts.demos && !bySlug.get(slug).target ? demoSlugProblem(slug) : null;
  if (opts.stale) {
    // One that can't be read, or can't have the demo --demos asks for, is
    // left to a run that names it or reaches it, which says why it fails.
    const unread = new Map();
    for (const slug of bySlug.keys()) {
      if (demoProblem(slug)) continue;
      await readSource(slug).catch(err => unread.set(slug, err));
    }
    for (const [slug, err] of unread) {
      if (wanted.includes(slug)) continue;
      console.error(
        `screenshot-template: ${slug}: --stale leaves it out, since its ` +
          `source can't be read: ${err.message}`
      );
    }
    // A part has no demo, so only the screenshot index decides for it.
    const ofTemplates = new Map(
      [...sources].filter(([slug]) => !bySlug.get(slug).target)
    );
    const behind = new Set([
      ...staleTemplates(sources, keep?.templates, newer),
      ...(opts.demos
        ? staleTemplates(ofTemplates, lastDemos?.templates, demosNewer)
        : []),
    ]);
    const added = [...behind].filter(slug => !wanted.includes(slug)).sort();
    if (added.length) {
      console.log(
        `screenshot-template: ${added.join(', ')}: missing from the index ` +
          'or taken from another source'
      );
    }
    wanted = [...wanted, ...added];
  }

  if (opts.demos) {
    for (const slug of wanted) {
      const problem = demoProblem(slug);
      if (problem) failure(slug, new Failure(`has no demo: ${problem}`));
    }
    wanted = wanted.filter(slug => !demoProblem(slug));
  }

  for (const slug of wanted.filter(slug => !sources.has(slug))) {
    try {
      await readSource(slug);
    } catch (err) {
      failure(slug, err);
    }
  }
  wanted = wanted.filter(slug => {
    if (!sources.has(slug)) return false;
    // A change that reached a template without changing its source leaves
    // the captures the index holds, and its demo, once the demo index
    // records the same source.
    // A part has no demo, so only its captures decide.
    const kept =
      !recapture &&
      previous?.templates[slug]?.source === sources.get(slug) &&
      (!opts.demos ||
        bySlug.get(slug).target ||
        lastDemos?.templates[slug]?.source === sources.get(slug));
    if (kept) console.log(`screenshot-template: ${slug} is unchanged`);
    return !kept;
  });
  if (wanted.length === 0) {
    console.log('screenshot-template: no template to capture');
  }

  const captured = {};
  const built = {};
  if (wanted.length) {
    let chromium;
    try {
      ({ chromium } = await import('playwright'));
    } catch {
      throw new Failure(
        'playwright is not installed. Run `pnpm install`; it is a ' +
          'devDependency of @allxsmith/bestax-docs.'
      );
    }
    let browser;
    try {
      browser = await chromium.launch();
    } catch (err) {
      throw new Failure(
        `could not launch Chromium (${err?.message ?? err}). Install it ` +
          'once with:\n' +
          '  pnpm --filter @allxsmith/bestax-docs exec playwright install chromium'
      );
    }
    try {
      const encoder = await browser.newPage();
      await encoder.addScriptTag({
        content: `globalThis.paintedShare = ${paintedShare};`,
      });
      for (const slug of wanted) {
        try {
          const record = bySlug.get(slug);
          const { shots, demo } = await shootTemplate(
            browser,
            encoder,
            record,
            {
              ...opts,
              demos: record.target || demosNewer.has(slug) ? null : opts.demos,
            },
            lastDemos?.templates[slug]
          );
          captured[slug] = shots;
          if (demo) built[slug] = demo;
        } catch (err) {
          failure(slug, err);
        }
      }
    } finally {
      await browser.close();
    }
  }

  if (previous && !keep) {
    const lost = folders.filter(
      slug => !captured[slug] && previous.templates[slug]
    );
    if (lost.length) {
      console.error(
        `screenshot-template: ${lost.join(', ')} keep no screenshots at ` +
          `${opts.base} until a run captures them`
      );
    }
  }
  if (previous || Object.keys(captured).length) {
    let index;
    try {
      index = mergeShotIndex(keep, captured, folders, opts.base, newer);
    } catch (err) {
      throw new Failure(err.message);
    }
    const shape = checkShotIndex(index);
    if (shape.length) {
      throw new Failure(`the index came out wrong:\n  ${shape.join('\n  ')}`);
    }
    writeAtomic(
      join(opts.out, INDEX_FILE),
      `${JSON.stringify(index, null, 2)}\n`
    );
    prune(opts.out, index);
    console.log(
      `screenshot-template: wrote ${relative(process.cwd(), join(opts.out, INDEX_FILE))}`
    );
  }
  if (opts.demos) {
    let demos;
    try {
      demos = mergeDemoIndex(
        lastDemos,
        built,
        folders.filter(slug => !bySlug.get(slug)?.target),
        DEMO_PROJECT,
        demosNewer
      );
    } catch (err) {
      throw new Failure(err.message);
    }
    const file = join(opts.demos, DEMO_INDEX_FILE);
    const deploys = (
      existsSync(opts.demos) ? readdirSync(opts.demos) : []
    ).filter(name => name !== DEMO_INDEX_FILE);
    const action = indexAction(lastDemos, demos, deploys.length);
    if (action === 'remove') {
      rmSync(file, { force: true });
      console.log('screenshot-template: no demo to deploy');
    } else if (action === 'write') {
      mkdirSync(opts.demos, { recursive: true });
      writeFileSync(file, `${JSON.stringify(demos, null, 2)}\n`);
      console.log(
        `screenshot-template: ${deploys.length} demo(s) to deploy, and ` +
          `the demo index, in ${relative(process.cwd(), opts.demos)}`
      );
    }
  }
  if (failed.length) {
    throw new Failure(`${failed.join(', ')} failed; see above`);
  }
}

main().catch(err => {
  console.error(
    err instanceof Failure ? `screenshot-template: ${err.message}` : err
  );
  process.exit(1);
});
