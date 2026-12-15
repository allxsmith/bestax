#!/usr/bin/env node
/**
 * Runs a template, or a block's or a scene's own project, as the standalone
 * project the reader writes out (`projectFiles` in scripts/lib/templates.mjs),
 * which is how you work on one (#2721). Nothing in templates/ resolves on its
 * own: a template's `./blocks/<name>` import, and its config and package.json,
 * exist only in the project the reader writes.
 *
 * Usage:
 *   pnpm --filter @allxsmith/bestax-docs template <command> <target> [--dir <folder>]
 *   node docs/scripts/template-run.mjs <command> <target> [--dir <folder>]
 *
 *   <target>   a template's slug, or `block:<name>` or `scene:<name>` for the
 *              project a part's preview/ runs in
 *   dev        writes the project, installs it with npm and runs its dev
 *              server, and writes each file again as you change it in
 *              templates/, so the dev server reloads it; a new file counts
 *              once it is saved, before `git add`
 *   build      writes and installs it, and builds it with its `build` script
 *   test       writes and installs it, and runs its `test` script
 *   --dir      the folder it goes in, kept between runs so the install is
 *              reused; by default one per target under the system's temp
 *              folder (projectDir)
 *
 * It installs with npm, as StackBlitz does and template-build.mjs explains.
 * Edit in templates/, never in the folder: the next write replaces what you
 * changed there, and removes a file the project no longer has, but leaves
 * what the install and the build write (KEPT).
 */
import { execFileSync, spawn } from 'node:child_process';
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  watch,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TEMPLATES_DIR,
  TemplateError,
  projectFiles,
} from '../../scripts/lib/templates.mjs';
import { Failure, run } from './template-build.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

/** What the commands are, each with what it runs after the install. */
export const COMMANDS = {
  dev: ['run', 'dev'],
  build: ['run', 'build'],
  test: ['test'],
};

/** What an install or a build writes in the folder, which a write keeps. */
export const KEPT = ['node_modules', 'dist', 'package-lock.json'];

/** The folder a target's project goes in unless --dir names one. */
export const projectDir = target =>
  join(tmpdir(), `bestax-template-${target.replace(':', '-')}`);

/**
 * The command line, as `{ command, target, dir }`. Throws a Failure that
 * says how to call it.
 */
export function parseArgs(argv) {
  const usage =
    'usage: template-run.mjs <dev|build|test> <slug|block:<name>|scene:<name>> ' +
    '[--dir <folder>]';
  const args = [...argv];
  let dir;
  const at = args.indexOf('--dir');
  if (at !== -1) {
    dir = args[at + 1];
    if (!dir || dir.startsWith('--'))
      throw new Failure(`--dir needs a folder; ${usage}`);
    args.splice(at, 2);
  }
  const [command, target, ...rest] = args;
  if (!Object.hasOwn(COMMANDS, command ?? '') || !target || rest.length) {
    throw new Failure(usage);
  }
  return { command, target, dir: dir ?? projectDir(target) };
}

/**
 * The paths under templates/ the project is read from: what git tracks and
 * what it would track once added, so a new file shows before `git add`,
 * less a tracked file deleted on disk.
 */
export function workingListing(root) {
  return execFileSync(
    'git',
    [
      '-C',
      root,
      'ls-files',
      '--cached',
      '--others',
      '--exclude-standard',
      '--',
      TEMPLATES_DIR,
    ],
    { encoding: 'utf8' }
  )
    .split('\n')
    .filter(path => path && existsSync(join(root, path)));
}

/** Every file under `dir` but those under KEPT, relative to it. */
function filesUnder(dir, prefix = '') {
  if (!existsSync(join(dir, prefix))) return [];
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap(
    entry => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (!prefix && KEPT.includes(entry.name)) return [];
      return entry.isDirectory() ? filesUnder(dir, path) : [path];
    }
  );
}

/**
 * Makes the folder `dir` hold `files` (`{ path, content, mode }`, as
 * projectFiles gives them): writes each one whose bytes or mode differ, and
 * removes every other file but those under KEPT. Returns the paths it wrote
 * and removed.
 */
export function syncProject(dir, files) {
  mkdirSync(dir, { recursive: true });
  const wanted = new Map(files.map(file => [file.path, file]));
  const removed = [];
  for (const path of filesUnder(dir)) {
    if (wanted.has(path)) continue;
    rmSync(join(dir, ...path.split('/')));
    removed.push(path);
  }
  const written = [];
  for (const { path, content, mode } of files) {
    const file = join(dir, ...path.split('/'));
    const same =
      existsSync(file) &&
      readFileSync(file).equals(content) &&
      (statSync(file).mode & 0o777) === mode;
    if (same) continue;
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, content);
    chmodSync(file, mode);
    written.push(path);
  }
  return { written, removed };
}

/** Writes the project for `target` into `dir`, from the working tree. */
async function write(root, target, dir) {
  const files = await projectFiles(root, target, {
    tracked: workingListing(root),
  });
  return syncProject(dir, files);
}

/** Runs the dev server, and writes the project again on each change. */
async function dev(root, target, dir) {
  const server = spawn('npm', COMMANDS.dev, { cwd: dir, stdio: 'inherit' });
  let timer;
  const again = () => {
    clearTimeout(timer);
    timer = setTimeout(async () => {
      try {
        const { written, removed } = await write(root, target, dir);
        for (const path of written) console.log(`template-run: wrote ${path}`);
        for (const path of removed)
          console.log(`template-run: removed ${path}`);
      } catch (err) {
        if (!(err instanceof TemplateError)) throw err;
        console.error(`template-run: kept the last copy:\n${err.message}`);
      }
    }, 100);
  };
  const watcher = watch(join(root, TEMPLATES_DIR), { recursive: true }, again);
  await new Promise(done => server.on('close', done));
  watcher.close();
}

export async function main(argv = process.argv.slice(2), root = REPO) {
  const { command, target, dir } = parseArgs(argv);
  const before = existsSync(join(dir, 'package.json'))
    ? readFileSync(join(dir, 'package.json'))
    : null;
  await write(root, target, dir);
  console.log(
    `template-run: ${target} is in ${relative(process.cwd(), dir) || '.'}`
  );
  const changed = !before?.equals(readFileSync(join(dir, 'package.json')));
  if (changed || !existsSync(join(dir, 'node_modules'))) {
    await run('npm', ['install', '--no-audit', '--no-fund'], dir);
  }
  if (command === 'dev') await dev(root, target, dir);
  else await run('npm', COMMANDS[command], dir);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(err => {
    const known = err instanceof Failure || err instanceof TemplateError;
    console.error(`template-run: ${known ? err.message : err.stack}`);
    process.exit(1);
  });
}
