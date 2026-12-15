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
import { spawnSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { materializeTemplate } from '../../scripts/lib/templates.mjs';

/** A failure the message explains, so it prints without a stack. */
export class Failure extends Error {}

/** Runs `command` in `cwd`, its output shown, and fails when it fails. */
export function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit' });
  if (result.status !== 0) {
    throw new Failure(`\`${command} ${args.join(' ')}\` failed in ${cwd}`);
  }
}

/**
 * Writes `slug` out into `dir`, a new or empty folder, installs it with npm
 * and builds it with its own `build` script, into `dir`/dist. Returns the
 * release of the library the install resolved.
 */
export async function buildTemplate(repo, slug, dir) {
  await materializeTemplate(repo, slug, dir);
  run('npm', ['install', '--no-audit', '--no-fund'], dir);
  run('npm', ['run', 'build'], dir);
  const pkg = join(dir, 'node_modules', '@allxsmith', 'bestax-bulma');
  return JSON.parse(readFileSync(join(pkg, 'package.json'), 'utf8')).version;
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

/** The file under `root` a request's path names, or null for none. */
function fileFor(root, base, pathname) {
  if (!pathname.startsWith(base)) return null;
  let rel;
  try {
    rel = decodeURIComponent(pathname.slice(base.length));
  } catch {
    return null;
  }
  if (rel === '' || rel.endsWith('/')) rel += 'index.html';
  const file = resolve(root, rel);
  if (!file.startsWith(root + sep)) return null;
  try {
    const info = statSync(file);
    if (info.isFile()) return file;
    if (info.isDirectory()) return fileFor(root, base, `${pathname}/`);
  } catch {
    // not there
  }
  return null;
}

/**
 * Serves the folder `root` at `base` (a path starting and ending with `/`)
 * on a port the system picks on 127.0.0.1, as a static host does: a folder's
 * index.html for the folder, a 404 for anything else that is not a file.
 * Resolves to `{ url, requests, close }`: the base's address, every request
 * it answered as `{ path, status }`, and a function that stops it.
 */
export function serveBuild(root, base = '/') {
  const dir = resolve(root);
  const requests = [];
  const server = createServer((req, res) => {
    const { pathname } = new URL(req.url, 'http://127.0.0.1');
    const file =
      req.method === 'GET' || req.method === 'HEAD'
        ? fileFor(dir, base, pathname)
        : null;
    const status = file ? 200 : 404;
    requests.push({ path: pathname, status });
    if (!file) {
      res.writeHead(404, { 'content-type': TYPES['.txt'] });
      res.end('Not found');
      return;
    }
    res.writeHead(200, {
      'content-type':
        TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
    });
    res.end(req.method === 'HEAD' ? undefined : readFileSync(file));
  });
  return new Promise((done, fail) => {
    server.on('error', fail);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      done({
        url: `http://127.0.0.1:${port}${base}`,
        requests,
        close: () => new Promise(closed => server.close(closed)),
      });
    });
  });
}
