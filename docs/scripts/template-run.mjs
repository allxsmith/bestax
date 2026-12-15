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

/**
 * The file that records the package.json the last install that passed was
 * of, so a run installs again after one that failed, or after a change.
 */
export const INSTALLED = '.template-run-installed';

/** What an install or a build writes in the folder, which a write keeps. */
export const KEPT = [
  'node_modules',
  'dist',
  'package-lock.json',
  MARK,
  INSTALLED,
];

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
 * Removes every folder under `dir` that holds nothing, but those under
 * KEPT, so a path a project had as a folder can take a file of that name.
 */
function removeEmptyFolders(dir, prefix = '') {
  for (const entry of readdirSync(join(dir, prefix), { withFileTypes: true })) {
    if (!entry.isDirectory() || (!prefix && KEPT.includes(entry.name)))
      continue;
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    removeEmptyFolders(dir, path);
    if (readdirSync(join(dir, path)).length === 0) {
      rmSync(join(dir, path), { recursive: true });
    }
  }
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
  removeEmptyFolders(dir);
  const written = [];
  for (const { path, content, mode } of files) {
    const file = join(dir, ...path.split('/'));
    const same =
      existsSync(file) &&
      statSync(file).isFile() &&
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

/**
 * Whether the project in `dir` needs an install: it has none, or the last
 * one that passed was of another package.json (INSTALLED).
 */
export function needsInstall(dir) {
  const installed = join(dir, INSTALLED);
  return (
    !existsSync(join(dir, 'node_modules')) ||
    !existsSync(installed) ||
    !readFileSync(installed).equals(readFileSync(join(dir, 'package.json')))
  );
}

/**
 * Installs the project in `dir`, as StackBlitz would, and records the
 * package.json it installed once the install passes.
 */
async function install(dir) {
  await run('npm', ['install', '--no-audit', '--no-fund'], dir);
  writeFileSync(join(dir, INSTALLED), readFileSync(join(dir, 'package.json')));
}

/**
 * What `dev` does on a change, as a function that queues each run behind
 * the last, so two never overlap: `sync()` writes the project again and
 * returns `{ written, removed }`; when `needsInstall()` says so, as after a
 * change to package.json, it stops the server, installs, and starts the
 * server again, the last install serving when the new one fails. After an
 * install fails, only a change to package.json tries again, or the next run
 * of the command, so a save that leaves it alone reloads in place rather
 * than waiting on npm. A run that fails says why, keeps the last copy, and
 * waits for the next change. `log` and `warn` hear what happened. Returns a
 * function that queues a run and returns the queue's promise.
 */
export function reloader({
  sync,
  needsInstall,
  install,
  stop,
  start,
  log,
  warn,
}) {
  let queue = Promise.resolve();
  let failed = false;
  const once = async () => {
    try {
      const { written, removed } = await sync();
      for (const path of written) log(`template-run: wrote ${path}`);
      for (const path of removed) log(`template-run: removed ${path}`);
      if (!needsInstall()) return;
      if (failed && !written.includes('package.json')) return;
      stop();
      try {
        await install();
        failed = false;
      } catch (err) {
        failed = true;
        warn(
          'template-run: the install failed, so the last one serves until ' +
            `package.json changes or the command runs again:\n${err.message}`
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
  let fail;
  const finished = new Promise((done, failed) => {
    finish = done;
    fail = failed;
  });
  // The server ends the run, unless it was stopped to install again, and a
  // server that fails fails the run.
  const start = () => {
    const child = spawn('npm', COMMANDS.dev, { cwd: dir, stdio: 'inherit' });
    child.once('close', code => {
      if (child !== server) return;
      if (code) fail(new Failure(`the dev server exited with ${code}`));
      else finish();
    });
    server = child;
  };
  const again = reloader({
    sync: () => write(root, target, dir),
    needsInstall: () => needsInstall(dir),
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
  try {
    await finished;
  } finally {
    watcher.close();
  }
}

export async function main(argv = process.argv.slice(2), root = REPO) {
  const { command, target, dir } = parseArgs(argv);
  await write(root, target, dir);
  console.log(
    `template-run: ${target} is in ${relative(process.cwd(), dir) || '.'}`
  );
  if (needsInstall(dir)) await install(dir);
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
