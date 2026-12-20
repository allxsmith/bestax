#!/usr/bin/env node
/**
 * Runs a block's or a scene's browser tests against its own project, built
 * as the reader writes it (#2722). The auth kit's flows are the first: real
 * passkeys against its mock API, which only a browser can drive.
 *
 * Usage:
 *   pnpm --filter @allxsmith/bestax-docs browser-test <part> [scenario ...]
 *   pnpm --filter @allxsmith/bestax-docs browser-test --all
 *   pnpm --filter @allxsmith/bestax-docs browser-test --since <ref>
 *
 *   <part>        `block:<name>` or `scene:<name>`
 *   scenario      the part's scenarios to run, by name; all of them when
 *                 none is named
 *   --all         every part whose folder has test/browser.mjs
 *   --since <ref> those of them a change since `ref`'s merge base reaches,
 *                 committed or not, as touchedParts in
 *                 scripts/lib/template-shots.mjs decides: its own folder, a
 *                 part its project holds, or what every project is built
 *                 from, and this runner's own code (RUNNER_CODE)
 *
 * Each part is built with buildTemplate (an npm install, `tsc -b` and
 * `vite build`) into a folder of its own under the system's temp folder,
 * served with serveBuild, and handed to its test/browser.mjs, which exports
 *
 *   run({ playwright, url, dist, scenarios, log }) => Promise<results>
 *
 * with `results` an array of `{ scenario, step, ok, detail }`, `ok` false for
 * a failure and null for a fact that passes or fails nothing, and a part
 * whose run checks nothing fails. The part's
 * tests take Playwright from here, the docs package, so a part's folder
 * declares no test package of its own. The build is served at localhost
 * rather than 127.0.0.1: WebAuthn takes a host name, never an address, as
 * the relying party. It exits 1 when a check failed or a part didn't build.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { touchedParts } from '../../scripts/lib/template-shots.mjs';
import {
  PART_KINDS,
  parsePartId,
  partClosure,
  partId,
  readParts,
} from '../../scripts/lib/templates.mjs';
import { buildTemplate, Failure, serveBuild } from './template-build.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** Where a part keeps its browser tests, inside its folder. */
export const BROWSER_TEST = 'test/browser.mjs';

/**
 * This runner's own code, and the package.json that gives it Playwright: a
 * change to either reaches every part it runs.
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

/** The parts each part's project holds, itself included, from the reader. */
function partNeeds(root) {
  const { parts, broken } = readParts(root);
  return id =>
    parts.has(id) ? partClosure([id], parts, broken, id).ids : null;
}

/** A part's browser test file, from the repo at `root`. */
export function browserTestFile(root, id) {
  const part = parsePartId(id);
  if (!part)
    throw new Failure(
      `"${id}" is not a part: give block:<name> or scene:<name>`
    );
  return join(root, PART_KINDS[part.kind].dir, part.name, BROWSER_TEST);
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
 * The command line, as `{ parts, scenarios }`. `changed` and `needs` stand
 * in for git and the reader in tests.
 */
export function parseArgs(
  argv,
  { root = REPO, changed = changedSince, needs } = {}
) {
  const usage =
    'usage: part-browser-test.mjs <block:<name>|scene:<name>> [scenario ...] ' +
    '| --all | --since <ref>';
  if (argv[0] === '--all') {
    if (argv.length > 1) throw new Failure(`${usage}\n--all takes no scenario`);
    return { parts: partsWithBrowserTests(root), scenarios: [] };
  }
  if (argv[0] === '--since') {
    if (argv.length !== 2) throw new Failure(`${usage}\n--since takes a ref`);
    const parts = touchedParts(
      changed(argv[1], root),
      partsWithBrowserTests(root),
      needs ?? partNeeds(root),
      RUNNER_CODE
    );
    return { parts, scenarios: [] };
  }
  const [id, ...scenarios] = argv;
  if (!id) throw new Failure(usage);
  const file = browserTestFile(root, id);
  if (!existsSync(file))
    throw new Failure(
      `${id} has no ${BROWSER_TEST}, so there is nothing to run`
    );
  return { parts: [id], scenarios };
}

/** One line per check, as the part's run printed it, and the tally. */
export function summary(results) {
  const failed = results.filter(result => result.ok === false);
  const passed = results.filter(result => result.ok === true);
  return { failed: failed.length, passed: passed.length };
}

// A run that checked nothing proves nothing, so it fails too.
export const runFailed = ({ passed, failed }) => failed > 0 || passed === 0;

async function runPart(id, scenarios, log) {
  const dir = mkdtempSync(
    join(tmpdir(), `bestax-browser-${id.replace(':', '-')}-`)
  );
  try {
    await buildTemplate(REPO, id, dir);
    const server = await serveBuild(join(dir, 'dist'));
    try {
      const { run } = await import(
        pathToFileURL(browserTestFile(REPO, id)).href
      );
      const { createRequire } = await import('node:module');
      const playwright = createRequire(import.meta.url)('playwright');
      return await run({
        playwright,
        url: server.url.replace('://127.0.0.1:', '://localhost:'),
        dist: join(dir, 'dist'),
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
  const { parts, scenarios } = parseArgs(process.argv.slice(2));
  if (parts.length === 0) {
    console.log('No part with browser tests is reached, so nothing runs.');
    return;
  }
  let failed = 0;
  for (const id of parts) {
    console.log(`\n${id}`);
    try {
      const counts = summary(
        await runPart(id, scenarios, line => console.log(`  ${line}`))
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
