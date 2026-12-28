#!/usr/bin/env node
/**
 * Runs a template's, a block's or a scene's browser tests against its
 * project, built as the reader writes it (#2722). The auth kit's flows were
 * the first: real passkeys against its mock API, which only a browser can
 * drive. A template's own tests measure its pages as a visitor's browser
 * lays them out, such as at a phone's width.
 *
 * Usage:
 *   pnpm --filter @allxsmith/bestax-docs browser-test <target> [scenario ...]
 *   pnpm --filter @allxsmith/bestax-docs browser-test --all
 *   pnpm --filter @allxsmith/bestax-docs browser-test --since <ref>
 *
 *   <target>      a template's slug, `block:<name>` or `scene:<name>`
 *   scenario      the target's scenarios to run, by name; all of them when
 *                 none is named
 *   --all         every template and part whose folder has test/browser.mjs
 *   --since <ref> those of them a change since `ref`'s merge base reaches,
 *                 committed or not, as touchedParts and touchedTemplates in
 *                 scripts/lib/template-shots.mjs decide: its own folder, a
 *                 part its project holds, or what every project is built
 *                 from, and this runner's own code (RUNNER_CODE)
 *
 * Each target is built with buildTemplate (an npm install, `tsc -b` and
 * `vite build`) into a folder of its own under the system's temp folder: a
 * template as the project a visitor gets, which leaves its tests out
 * (TEMPLATE_TESTS in scripts/lib/templates.mjs), and a part as its own
 * project. The build is served with serveBuild and handed to the target's
 * test/browser.mjs, which exports
 *
 *   run({ playwright, url, dist, serveInFolders, scenarios, log })
 *     => Promise<results>
 *
 * with `results` an array of `{ scenario, step, ok, detail }`, `ok` false for
 * a failure and null for a fact that passes or fails nothing, and a target
 * whose run checks nothing fails. `serveInFolders(names, { shared })` builds
 * the project again for each name, to be served from the folder `/<name>/`,
 * and serves them together on one host, `shared` as the live demos are to be
 * (buildInFolder). It resolves to `{ url, close }`, `url` the host's root. The tests take Playwright from here, the
 * docs package, so a template's or a part's folder declares no test package
 * of its own. The build is served at localhost rather than 127.0.0.1:
 * WebAuthn takes a host name, never an address, as the relying party. It
 * exits 1 when a check failed or a target didn't build.
 *
 * On a Mac with a locked screen, WebKit's mouse can land far from where a
 * test points it, so each WebKit a test launches is checked first
 * (withCheckedWebkit), and the target fails with that reason.
 */
/* global window */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  CAPTURE_CODE,
  touchedParts,
  touchedTemplates,
} from '../../scripts/lib/template-shots.mjs';
import {
  PART_KINDS,
  SLUG,
  TEMPLATES_DIR,
  parsePartId,
  partClosure,
  partId,
  previewNeeds,
  readParts,
  readTemplates,
  templatePaths,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';
import {
  buildInFolder,
  buildTemplate,
  Failure,
  serveBuild,
  serveBuilds,
} from './template-build.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Where a template or a part keeps its browser tests, inside its folder. */
export const BROWSER_TEST = 'test/browser.mjs';

/**
 * This runner's own code, and the package.json that gives it Playwright: a
 * change to either reaches everything it runs.
 */
export const RUNNER_CODE = [
  'docs/package.json',
  'docs/scripts/part-browser-test.mjs',
  'docs/scripts/template-build.mjs',
];

/** Every repo path changed since `ref`'s merge base, committed or not. */
function changedSince(ref, root) {
  const git = (...args) =>
    execFileSync('git', args, { cwd: root, encoding: 'utf8' });
  const base = git('merge-base', ref, 'HEAD').trim();
  return git('diff', '--name-only', '-z', '--no-renames', base)
    .split('\0')
    .filter(Boolean);
}

/**
 * The parts each part's project holds, itself and its preview's included,
 * from the reader.
 */
function partNeeds(root) {
  const { parts, broken } = readParts(root);
  return id => {
    const part = parts.get(id);
    if (!part) return null;
    return partClosure([id, ...previewNeeds(part)], parts, broken, id).ids;
  };
}

/**
 * The parts each template's project holds, from the reader, or null for a
 * template that fails its checks, which a change to any part reaches.
 */
function templateParts(root) {
  const records = new Map(
    readTemplates(root).templates.map(record => [record.slug, record])
  );
  return slug => records.get(slug)?.parts ?? null;
}

/** Every template in the repo at `root`, by slug, from the reader. */
const templateSlugs = root => templatePaths(trackedTemplates(root)).slugs;

/** A template's or a part's browser test file, from the repo at `root`. */
export function browserTestFile(root, id) {
  const part = parsePartId(id);
  if (part)
    return join(root, PART_KINDS[part.kind].dir, part.name, BROWSER_TEST);
  if (!SLUG.test(id ?? ''))
    throw new Failure(
      `"${id}" is neither a template nor a part: give a template's slug, ` +
        'block:<name> or scene:<name>'
    );
  return join(root, TEMPLATES_DIR, id, BROWSER_TEST);
}

/** Every part with a browser test in the repo at `root`, by name. */
export function partsWithBrowserTests(root) {
  return Object.entries(PART_KINDS).flatMap(([kind, { dir }]) => {
    const full = join(root, dir);
    if (!existsSync(full)) return [];
    return readdirSync(full, { withFileTypes: true })
      .filter(entry => entry.isDirectory())
      .map(entry => partId(kind, entry.name))
      .filter(id => existsSync(browserTestFile(root, id)));
  });
}

/**
 * Every template with a browser test, by slug, among `slugs`: the repo's
 * templates, as the reader lists them. A folder whose name is no slug is no
 * template, as the reader's checks say, so it has none.
 */
export function templatesWithBrowserTests(root, slugs = templateSlugs(root)) {
  return [...slugs]
    .filter(slug => SLUG.test(slug))
    .sort()
    .filter(slug => existsSync(browserTestFile(root, slug)));
}

/**
 * The command line, as `{ targets, scenarios }`: the parts first, then the
 * templates. `changed`, `needs`, `slugs` and `partsOf` stand in for git and
 * the reader in tests.
 */
export function parseArgs(
  argv,
  { root = REPO, changed = changedSince, needs, slugs, partsOf } = {}
) {
  const tested = () =>
    templatesWithBrowserTests(root, slugs ?? templateSlugs(root));
  const usage =
    'usage: part-browser-test.mjs <slug|block:<name>|scene:<name>> ' +
    '[scenario ...] | --all | --since <ref>';
  if (argv[0] === '--all') {
    if (argv.length > 1) throw new Failure(`${usage}\n--all takes no scenario`);
    return {
      targets: [...partsWithBrowserTests(root), ...tested()],
      scenarios: [],
    };
  }
  if (argv[0] === '--since') {
    if (argv.length !== 2) throw new Failure(`${usage}\n--since takes a ref`);
    const paths = changed(argv[1], root);
    const parts = touchedParts(
      paths,
      partsWithBrowserTests(root),
      needs ?? partNeeds(root),
      RUNNER_CODE
    );
    // The capture code reaches every template's screenshots and none of
    // their builds, so only this runner's own code reaches them all here.
    const templates = paths.some(path => RUNNER_CODE.includes(path))
      ? tested()
      : touchedTemplates(
          paths.filter(path => !CAPTURE_CODE.includes(path)),
          tested(),
          partsOf ?? templateParts(root)
        ).slugs;
    return { targets: [...parts, ...templates], scenarios: [] };
  }
  const [id, ...scenarios] = argv;
  if (!id) throw new Failure(usage);
  const file = browserTestFile(root, id);
  if (!existsSync(file))
    throw new Failure(
      `${id} has no ${BROWSER_TEST}, so there is nothing to run` +
        (parsePartId(id)
          ? ''
          : '; a block or a scene goes by block:<name> or scene:<name>')
    );
  return { targets: [id], scenarios };
}

/** One line per check, as the part's run printed it, and the tally. */
export function summary(results) {
  const failed = results.filter(result => result.ok === false);
  const passed = results.filter(result => result.ok === true);
  return { failed: failed.length, passed: passed.length };
}

// A run that checked nothing proves nothing, so it fails too.
export const runFailed = ({ passed, failed }) => failed > 0 || passed === 0;

const PROBE = { x: 200, y: 150 };

/**
 * Where a mouse press at PROBE lands in `browser`, on a blank page of its
 * own, or null when the page gets none.
 */
async function pressLandsAt(browser) {
  const context = await browser.newContext({
    viewport: { width: 400, height: 300 },
  });
  try {
    const page = await context.newPage();
    await page.evaluate(() => {
      window.addEventListener('mousedown', event => {
        window.pressed = { x: event.clientX, y: event.clientY };
      });
    });
    await page.mouse.move(PROBE.x, PROBE.y);
    await page.mouse.down();
    await page.mouse.up();
    for (let tries = 0; tries < 20; tries++) {
      const at = await page.evaluate(() => window.pressed ?? null);
      if (at) return at;
      await page.waitForTimeout(50);
    }
    return null;
  } finally {
    await context.close();
  }
}

/**
 * `playwright`, whose WebKit is checked as it launches. On a Mac whose screen
 * is locked or whose display is off, newer WebKit builds, headless too, read
 * every press at the wrong place: Playwright reports that `<html>` intercepts
 * a button nothing covers. Builds 2388 and 2405 were seen to do it and 2336
 * wasn't. The press is what's checked, since not every locked screen does this.
 */
export function withCheckedWebkit(playwright) {
  const { webkit } = playwright;
  const launch = async (...args) => {
    const browser = await webkit.launch(...args);
    let at;
    try {
      at = await pressLandsAt(browser);
    } catch (error) {
      await browser.close();
      throw error;
    }
    if (at && Math.abs(at.x - PROBE.x) <= 1 && Math.abs(at.y - PROBE.y) <= 1)
      return browser;
    await browser.close();
    throw new Failure(
      `WebKit's mouse is off on this machine: a press at ${PROBE.x},${PROBE.y} ` +
        `on a blank page landed ${at ? `at ${at.x},${at.y}` : 'nowhere'}. ` +
        'Newer WebKit builds do this on a Mac whose screen is locked or whose ' +
        "display is off (build 2336 doesn't). Unlock the screen, keep the " +
        'display on, and run the WebKit checks again; this says nothing about ' +
        'the page under test.'
    );
  };
  return Object.create(playwright, {
    webkit: { value: Object.create(webkit, { launch: { value: launch } }) },
  });
}

async function runTarget(id, scenarios, log) {
  const dir = mkdtempSync(
    join(tmpdir(), `bestax-browser-${id.replace(':', '-')}-`)
  );
  try {
    await buildTemplate(REPO, id, dir);
    const server = await serveBuild(join(dir, 'dist'));
    // WebAuthn's relying party is a host name (the header).
    const onLocalhost = url => url.replace('://127.0.0.1:', '://localhost:');
    const serveInFolders = async (names, options) => {
      const builds = {};
      for (const name of names) {
        builds[`/${name}/`] = join(dir, 'dist-in', name);
        await buildInFolder(dir, name, builds[`/${name}/`], options);
      }
      const { url, close } = await serveBuilds(builds);
      return { url: new URL('/', onLocalhost(url)).href, close };
    };
    try {
      const { run } = await import(
        pathToFileURL(browserTestFile(REPO, id)).href
      );
      const { createRequire } = await import('node:module');
      const playwright = withCheckedWebkit(
        createRequire(import.meta.url)('playwright')
      );
      return await run({
        playwright,
        url: onLocalhost(server.url),
        dist: join(dir, 'dist'),
        serveInFolders,
        ...(scenarios.length ? { scenarios } : {}),
        log,
      });
    } finally {
      await server.close();
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const { targets, scenarios } = parseArgs(process.argv.slice(2));
  if (targets.length === 0) {
    console.log(
      'No template or part with browser tests is reached, so nothing runs.'
    );
    return;
  }
  let failed = 0;
  for (const id of targets) {
    console.log(`\n${id}`);
    try {
      const counts = summary(
        await runTarget(id, scenarios, line => console.log(`  ${line}`))
      );
      console.log(`${id}: ${counts.passed} passed, ${counts.failed} failed`);
      if (runFailed(counts)) failed += 1;
    } catch (err) {
      console.error(
        `${id}: ${err instanceof Failure ? err.message : (err?.stack ?? err)}`
      );
      failed += 1;
    }
  }
  process.exitCode = failed ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch(err => {
    console.error(err instanceof Failure ? err.message : err);
    process.exitCode = 1;
  });
}
