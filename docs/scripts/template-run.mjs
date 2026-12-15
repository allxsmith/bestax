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

/**
 * The file that marks a folder as one this script writes, naming the
 * target it holds. A folder without it that holds anything is refused, so
 * `--dir` never empties a folder of someone's own.
 */
export const MARK = '.template-run';

/** What an install or a build writes in the folder, which a write keeps. */
export const KEPT = ['node_modules', 'dist', 'package-lock.json', MARK];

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
 * projectFiles gives them) for `target`: writes each one whose bytes or mode
 * differ, and removes every other file but those under KEPT. Returns the
 * paths it wrote and removed. Throws a Failure, touching nothing, for a
 * folder that holds anything and wasn't written for `target` (MARK).
 */
export function syncProject(dir, files, target) {
  const mark = join(dir, MARK);
  const held = existsSync(dir) ? readdirSync(dir) : [];
  const marked = existsSync(mark) ? readFileSync(mark, 'utf8') : null;
  if (held.length && marked !== target) {
    throw new Failure(
      `${dir} holds files this script didn't write for ${target}; give a ` +
        'new or empty folder with --dir, or the one an earlier run used'
    );
  }
  mkdirSync(dir, { recursive: true });
  writeFileSync(mark, target);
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
  return syncProject(dir, files, target);
}

/** Installs the project in `dir`, as StackBlitz would. */
const install = dir => run('npm', ['install', '--no-audit', '--no-fund'], dir);

/**
 * What `dev` does on a change, as a function that queues each run behind
 * the last, so two never overlap: `sync()` writes the project again and
 * returns `{ written, removed }`; when package.json is among what it
 * wrote, `restart(install)` stops the server, installs, and starts the
 * server again, the last copy's install kept when the new one fails. A
 * run that fails says why, keeps the last copy, and waits for the next
 * change. `log` and `warn` hear what happened. Returns a function that
 * queues a run and returns the queue's promise.
 */
export function reloader({ sync, install, stop, start, log, warn }) {
  let queue = Promise.resolve();
  const once = async () => {
    try {
      const { written, removed } = await sync();
      for (const path of written) log(`template-run: wrote ${path}`);
      for (const path of removed) log(`template-run: removed ${path}`);
      if (!written.includes('package.json')) return;
      stop();
      try {
        await install();
      } catch (err) {
        warn(
          `template-run: the install failed, so the last one serves:\n${err.message}`
        );
      } finally {
        start();
      }
    } catch (err) {
      const known = err instanceof TemplateError || err instanceof Failure;
      warn(
        `template-run: kept the last copy:\n${known ? err.message : err.stack}`
      );
    }
  };
  return () => (queue = queue.then(once));
}

/**
 * Runs the dev server, and writes the project again on each change, which
 * the server reloads; a change to package.json installs again and starts
 * the server anew (reloader).
 */
async function dev(root, target, dir) {
  let server = null;
  let finish;
  const finished = new Promise(done => (finish = done));
  // The server ends the run, unless it was stopped to install again.
  const start = () => {
    const child = spawn('npm', COMMANDS.dev, { cwd: dir, stdio: 'inherit' });
    child.once('close', () => {
      if (child === server) finish();
    });
    server = child;
  };
  const again = reloader({
    sync: () => write(root, target, dir),
    install: () => install(dir),
    stop: () => {
      const stopped = server;
      server = null;
      stopped?.kill();
    },
    start,
    log: message => console.log(message),
    warn: message => console.error(message),
  });
  let timer;
  start();
  const watcher = watch(join(root, TEMPLATES_DIR), { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(again, 100);
  });
  await finished;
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
  if (changed || !existsSync(join(dir, 'node_modules'))) await install(dir);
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
