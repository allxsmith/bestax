/**
 * Builds a template the way a visitor's copy builds, and serves the build on
 * 127.0.0.1, for the scripts that capture it (screenshot-template.mjs).
 *
 * The template is written out first, as the standalone project a visitor
 * gets (`materializeTemplate` in scripts/lib/templates.mjs), into a folder
 * the caller makes and removes, so nothing lands in the repo: no
 * node_modules, no dist and no lockfile. It installs with npm, as StackBlitz
 * does and the template's README tells a reader to, so the build is of the
 * newest release each range admits, the one a reader gets. pnpm would not do
 * that here: its release-age cooldown holds a release published since the
 * cooldown began back to an older one in range.
 */
import { spawn } from 'node:child_process';
import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { withDemoStorage } from '../../scripts/lib/demo-storage.mjs';
import { materializeTemplate } from '../../scripts/lib/templates.mjs';

/** A failure the message explains, so it prints without a stack. */
export class Failure extends Error {}

/** How long an install or a build may run before it counts as stuck. */
export const STEP_MS = 10 * 60 * 1000;

/** The process groups of the commands running now, by their leader's pid. */
const running = new Set();

/** Stops every process `run` started that is still running. */
function stopAll() {
  for (const pid of running) {
    try {
      process.kill(-pid, 'SIGKILL');
    } catch {
      // Already gone.
    }
  }
}

/** The exit code a shell gives a process each signal ended. */
const SIGNAL_CODES = { SIGINT: 130, SIGTERM: 143 };

let hooked = false;

/**
 * Makes an interrupt or a termination stop the commands `run` started too,
 * which run in process groups of their own and so don't get the signal, and
 * then end the process. It exits rather than re-raising the signal, since
 * another listener, such as Playwright's for the browser it launched, keeps
 * the signal from ending the process on its own.
 */
function hookSignals() {
  if (hooked) return;
  hooked = true;
  for (const [signal, code] of Object.entries(SIGNAL_CODES)) {
    process.on(signal, () => {
      stopAll();
      process.exit(code);
    });
  }
}

/**
 * Runs `command` in `cwd`, its output shown, and resolves once it succeeds.
 * It fails when the command fails, and when it runs past `limit`
 * milliseconds, which stops it and every process it started, so one stuck
 * template fails on its own rather than holding up the rest.
 */
export function run(command, args, cwd, limit = STEP_MS) {
  const shown = `\`${command} ${args.join(' ')}\``;
  hookSignals();
  return new Promise((done, fail) => {
    const child = spawn(command, args, {
      cwd,
      stdio: 'inherit',
      detached: true,
    });
    if (child.pid) running.add(child.pid);
    let late = false;
    const timer = setTimeout(() => {
      late = true;
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        // Already gone.
      }
    }, limit);
    const settle = () => {
      clearTimeout(timer);
      running.delete(child.pid);
    };
    child.on('error', err => {
      settle();
      fail(new Failure(`${shown} did not start in ${cwd}: ${err.message}`));
    });
    child.on('close', status => {
      settle();
      if (late) {
        fail(
          new Failure(
            `${shown} ran longer than ${limit} ms in ${cwd}, so it was stopped`
          )
        );
      } else if (status !== 0) {
        fail(new Failure(`${shown} failed in ${cwd}`));
      } else {
        done();
      }
    });
  });
}

/**
 * Writes `slug` out into `dir`, a new or empty folder, installs it with npm
 * and builds it with its own `build` script, into `dir`/dist. Returns the
 * release of the library the install resolved.
 */
export async function buildTemplate(repo, slug, dir) {
  await materializeTemplate(repo, slug, dir);
  return buildProject(dir);
}

/**
 * Installs the project a template was written out to in `dir` with npm and
 * builds it with its own `build` script, into `dir`/dist, each within
 * STEP_MS. Resolves to the release of the library the install resolved.
 */
export async function buildProject(dir) {
  await run('npm', ['install', '--no-audit', '--no-fund'], dir);
  await run('npm', ['run', 'build'], dir);
  const pkg = join(dir, 'node_modules', '@allxsmith', 'bestax-bulma');
  return JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
}

/**
 * Builds the installed project in `dir` again, into the folder `out`, to be
 * served from the folder `/<slug>/` of a host, as Vite's `base` has a reader
 * do. With `shared`, the host holds other demos too, so what this one keeps
 * in the browser goes by its slug (withDemoStorage).
 */
export async function buildInFolder(dir, slug, out, { shared = false } = {}) {
  const args = [`--base=/${slug}/`, `--outDir=${out}`, '--emptyOutDir'];
  await run('npx', ['--no-install', 'vite', 'build', ...args], dir);
  if (!shared) return;
  const page = join(out, 'index.html');
  writeFileSync(page, withDemoStorage(readFileSync(page, 'utf8'), slug));
}

/**
 * Every file under `dir`, as filesHash in scripts/lib/template-shots.mjs
 * reads files: `{ path, mode, content }`, with `mode` 0o755 for a file its
 * owner may run and 0o644 for the rest, as materializeTemplate writes them.
 */
export function filesIn(dir, prefix = '') {
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap(
    entry => {
      const path = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) return filesIn(dir, path);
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

/**
 * Copies the folder `from` to `to`, a path where nothing is, through a
 * folder beside it that is renamed into place, so a copy that fails leaves
 * nothing at `to` and nothing beside it.
 */
export function copyBuild(from, to) {
  const partial = join(dirname(to), `.${basename(to)}.partial`);
  try {
    mkdirSync(dirname(to), { recursive: true });
    cpSync(from, partial, { recursive: true });
    renameSync(partial, to);
  } catch (err) {
    rmSync(partial, { recursive: true, force: true });
    throw err;
  }
}

/** The types a template's build serves, by extension. */
const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.jpg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/**
 * What `rel` names under `root`: `{ file }`, null when it is no file, with
 * `folder` for a folder and `outside` for a path that leaves `root`.
 */
function fileAt(root, rel) {
  const file = resolve(root, rel);
  if (!file.startsWith(root + sep)) return { outside: true };
  try {
    const info = statSync(file);
    return { file: info.isFile() ? file : null, folder: info.isDirectory() };
  } catch {
    return { file: null };
  }
}

/**
 * How a static host answers `pathname` from the build at `root` served at
 * `base`: `{ status, file }` for a file, `{ status, location }` for a
 * redirect, `{ status }` for nothing.
 */
function answer(root, base, pathname) {
  let rel;
  try {
    rel = decodeURIComponent(pathname.slice(base.length));
  } catch {
    return { status: 404 };
  }
  const route = rel;
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const found = fileAt(root, rel);
  if (found.outside) return { status: 404 };
  if (found.file) return { status: 200, file: found.file };
  if (found.folder) return { status: 301, location: `${pathname}/` };
  // A path with no extension is a page a router draws, with its last `/`
  // or without, so it gets the app's index.html, as a single-page app's
  // host gives it.
  const last = route.replace(/\/$/, '').split('/').pop();
  const app = fileAt(root, 'index.html').file;
  if (!last.includes('.') && app) return { status: 200, file: app };
  return { status: 404 };
}

/**
 * Serves the folder `root` at `base` (a path starting and ending with `/`)
 * on a port the system picks on 127.0.0.1, as a static host serves a
 * single-page app: a folder's index.html for the folder (a path naming the
 * folder without its last `/` redirects to it), the app's index.html for a
 * path with no extension that names no file, a 404 for anything else, and a
 * 500 for a file it can't read. Resolves to `{ url, requests, close }`: the base's address, every request
 * it answered as `{ path, status }`, and a function that stops it.
 */
export const serveBuild = (root, base = '/') => serveBuilds({ [base]: root });

/**
 * Serves several builds on one host, as serveBuild serves one: `builds` is
 * each one's folder by the base it's served at, none inside another's. The
 * `url` it resolves to is the first one's.
 */
export function serveBuilds(builds) {
  const served = Object.entries(builds).map(([base, root]) => ({
    base,
    dir: resolve(root),
  }));
  const requests = [];
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    const build = served.find(({ base }) => pathname.startsWith(base));
    let reply =
      build && (req.method === 'GET' || req.method === 'HEAD')
        ? answer(build.dir, build.base, pathname)
        : { status: 404 };
    let body;
    if (reply.file) {
      try {
        body = readFileSync(reply.file);
      } catch {
        // A file it can't read fails that request, which fails the capture
        // that asked for it, rather than the process and every capture.
        reply = { status: 500 };
      }
    }
    requests.push({ path: pathname, status: reply.status });
    if (reply.location) {
      res.writeHead(reply.status, { location: reply.location });
      res.end();
    } else if (!reply.file) {
      res.writeHead(reply.status, { 'content-type': TYPES['.txt'] });
      res.end(reply.status === 500 ? 'Unreadable' : 'Not found');
    } else {
      res.writeHead(200, {
        'content-type':
          TYPES[extname(reply.file).toLowerCase()] ??
          'application/octet-stream',
      });
      res.end(req.method === 'HEAD' ? undefined : body);
    }
  });
  return new Promise((done, fail) => {
    server.on('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      done({
        url: `http://127.0.0.1:${port}${served[0].base}`,
        requests,
        close: () => new Promise(closed => server.close(closed)),
      });
    });
  });
}
