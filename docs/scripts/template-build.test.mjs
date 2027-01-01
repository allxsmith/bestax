/**
 * serveBuild serves a template's build the way a static host does, and logs
 * every request with the status it got, which the captures read for a file
 * the build does not have. buildTemplate needs npm and the network, so it is
 * run by screenshot-template.mjs, not here.
 */
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  Failure,
  copyBuild,
  filesIn,
  run,
  serveBuild,
  serveBuilds,
} from './template-build.mjs';

let root;

beforeAll(() => {
  const dir = mkdtempSync(join(tmpdir(), 'template-build-'));
  root = join(dir, 'dist');
  mkdirSync(join(root, 'media'), { recursive: true });
  mkdirSync(join(root, 'about'), { recursive: true });
  writeFileSync(join(root, 'index.html'), '<p>home</p>');
  writeFileSync(join(root, 'about', 'index.html'), '<p>about</p>');
  writeFileSync(join(root, 'media', 'hero image.svg'), '<svg/>');
  writeFileSync(join(dir, 'secret.txt'), 'outside the build');
});

afterAll(() => rmSync(join(root, '..'), { recursive: true, force: true }));

/** Serves the fixture at `base`, runs `use`, and stops the server. */
async function served(base, use) {
  const server = await serveBuild(root, base);
  try {
    return await use(server);
  } finally {
    await server.close();
  }
}

describe('serveBuild', () => {
  it('serves the build at the root, a folder by its index.html', async () => {
    await served('/', async ({ url, requests }) => {
      expect(url).toMatch(/^http:\/\/127\.0\.0\.1:\d+\/$/);
      const home = await fetch(url);
      expect(home.status).toBe(200);
      expect(home.headers.get('content-type')).toBe('text/html; charset=utf-8');
      expect(await home.text()).toBe('<p>home</p>');
      expect(await (await fetch(`${url}about/`)).text()).toBe('<p>about</p>');
      const image = await fetch(`${url}media/hero%20image.svg`);
      expect(image.headers.get('content-type')).toBe('image/svg+xml');
      expect(requests).toEqual([
        { path: '/', status: 200 },
        { path: '/about/', status: 200 },
        { path: '/media/hero%20image.svg', status: 200 },
      ]);
    });
  });

  it('sends a folder named without its last slash to the folder', async () => {
    await served('/', async ({ url, requests }) => {
      const reply = await fetch(`${url}about`, { redirect: 'manual' });
      expect(reply.status).toBe(301);
      expect(reply.headers.get('location')).toBe('/about/');
      expect(requests).toEqual([{ path: '/about', status: 301 }]);
    });
  });

  it("answers a router's page with the app, and a missing file with 404", async () => {
    await served('/', async ({ url }) => {
      for (const path of ['services', 'shop/cart', 'services/', 'shop/cart/']) {
        const page = await fetch(`${url}${path}`);
        expect(page.status).toBe(200);
        expect(await page.text()).toBe('<p>home</p>');
      }
      expect((await fetch(`${url}media/missing.svg`)).status).toBe(404);
      expect(await (await fetch(`${url}about/`)).text()).toBe('<p>about</p>');
    });
  });

  it.skipIf(process.getuid?.() === 0)(
    'answers 500 for a file it cannot read, and goes on serving',
    async () => {
      const locked = join(root, 'media', 'locked.svg');
      writeFileSync(locked, '<svg/>');
      chmodSync(locked, 0o000);
      try {
        await served('/', async ({ url, requests }) => {
          expect((await fetch(`${url}media/locked.svg`)).status).toBe(500);
          expect((await fetch(url)).status).toBe(200);
          expect(requests).toEqual([
            { path: '/media/locked.svg', status: 500 },
            { path: '/', status: 200 },
          ]);
        });
      } finally {
        rmSync(locked, { force: true });
      }
    }
  );

  it('serves several builds on one host, each with its own pages', async () => {
    const other = mkdtempSync(join(tmpdir(), 'template-build-'));
    writeFileSync(join(other, 'index.html'), '<p>other</p>');
    const server = await serveBuilds({ '/one/': root, '/two/': other });
    try {
      expect(server.url).toMatch(/\/one\/$/);
      const text = async path =>
        (await fetch(new URL(path, server.url))).text();
      expect(await text('/one/')).toBe('<p>home</p>');
      expect(await text('/two/')).toBe('<p>other</p>');
      expect(await text('/two/about')).toBe('<p>other</p>');
      expect((await fetch(new URL('/', server.url))).status).toBe(404);
    } finally {
      await server.close();
      rmSync(other, { recursive: true, force: true });
    }
  });

  it('serves the build under a base path, and nothing outside it', async () => {
    await served('/hotel/', async ({ url, requests }) => {
      expect(url).toMatch(/\/hotel\/$/);
      const origin = new URL(url).origin;
      expect((await fetch(url)).status).toBe(200);
      expect((await fetch(`${url}media/hero%20image.svg`)).status).toBe(200);
      expect((await fetch(`${origin}/media/hero%20image.svg`)).status).toBe(
        404
      );
      expect(requests.at(-1)).toEqual({
        path: '/media/hero%20image.svg',
        status: 404,
      });
    });
  });

  it('answers 404 for a path that leaves the build or does not decode', async () => {
    await served('/', async ({ url, requests }) => {
      // %2F survives the URL parser, so the server decodes `../secret.txt`.
      expect((await fetch(`${url}..%2Fsecret.txt`)).status).toBe(404);
      expect((await fetch(`${url}bad%zzname`)).status).toBe(404);
      expect((await fetch(url, { method: 'POST', body: 'x' })).status).toBe(
        404
      );
      expect(requests).toEqual([
        { path: '/..%2Fsecret.txt', status: 404 },
        { path: '/bad%zzname', status: 404 },
        { path: '/', status: 404 },
      ]);
    });
  });

  it('answers HEAD without a body', async () => {
    await served('/', async ({ url }) => {
      const head = await fetch(url, { method: 'HEAD' });
      expect(head.status).toBe(200);
      expect(await head.text()).toBe('');
    });
  });
});

describe('filesIn', () => {
  it('lists every file under a folder, with its content and mode', () => {
    const files = filesIn(root).sort((a, b) => (a.path < b.path ? -1 : 1));
    expect(files.map(({ path, mode }) => [path, mode])).toEqual([
      ['about/index.html', 0o644],
      ['index.html', 0o644],
      ['media/hero image.svg', 0o644],
    ]);
    expect(files[1].content.toString()).toBe('<p>home</p>');
  });
});

describe('run', () => {
  const node = process.execPath;

  /** Whether `check` came true within ten seconds, which a busy runner needs. */
  const soon = async check => {
    for (const end = Date.now() + 10_000; Date.now() < end;) {
      if (check()) return true;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    return check();
  };

  /** Whether the process `pid` has ended. */
  const gone = pid => {
    try {
      process.kill(pid, 0);
      return false;
    } catch (error) {
      return error.code === 'ESRCH';
    }
  };

  it('resolves once the command succeeds', async () => {
    await expect(run(node, ['-e', ''], root)).resolves.toBeUndefined();
  });

  it('fails when the command fails or does not start', async () => {
    await expect(run(node, ['-e', 'process.exit(3)'], root)).rejects.toThrow(
      /`.+ -e process\.exit\(3\)` failed in /
    );
    await expect(run('no-such-command-here', [], root)).rejects.toThrow(
      Failure
    );
  });

  it('stops a command that runs too long, and what it started', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'template-run-'));
    const pidFile = join(dir, 'pid');
    // The command starts a process of its own that writes its pid, then both
    // wait forever.
    const script = `
      const { spawn } = require('node:child_process');
      const kid = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
      require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(kid.pid));
      setInterval(() => {}, 1000);
    `;
    try {
      await expect(run(node, ['-e', script], dir, 1500)).rejects.toThrow(
        /ran longer than 1500 ms in .*, so it was stopped/
      );
      const kid = Number(readFileSync(pidFile, 'utf8'));
      expect(kid).toBeGreaterThan(0);
      expect(await soon(() => gone(kid))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('ends the process on a termination another listener would swallow, stopping its commands', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'template-signal-'));
    const pidFile = join(dir, 'pid');
    const module = pathToFileURL(
      join(import.meta.dirname, 'template-build.mjs')
    );
    // A listener that does not exit, as Playwright's for its browser does,
    // and then a command that writes its pid and waits forever.
    const script = `
      import { run } from ${JSON.stringify(module.href)};
      process.on('SIGTERM', () => {});
      run(process.execPath, ['-e', ${JSON.stringify(
        `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid)); setInterval(() => {}, 1000)`
      )}], ${JSON.stringify(dir)}, 60000).catch(() => {});
    `;
    try {
      const parent = spawn(
        process.execPath,
        ['--input-type=module', '-e', script],
        { stdio: 'ignore' }
      );
      const exited = new Promise(done =>
        parent.on('exit', (code, signal) => done({ code, signal }))
      );
      // The file is there, and empty, a moment before the pid is in it, and an
      // empty one would read as 0, which is this test's own process group.
      const readPid = () =>
        existsSync(pidFile) ? Number(readFileSync(pidFile, 'utf8')) : 0;
      expect(await soon(() => readPid() > 0)).toBe(true);
      const command = readPid();
      parent.kill('SIGTERM');
      expect(await exited).toEqual({ code: 143, signal: null });
      expect(await soon(() => gone(command))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('copyBuild', () => {
  it('copies a build to a new folder, leaving nothing beside it', () => {
    const out = mkdtempSync(join(tmpdir(), 'template-copy-'));
    try {
      copyBuild(root, join(out, 'demos', 'hotel'));
      expect(readdirSync(join(out, 'demos'))).toEqual(['hotel']);
      expect(
        filesIn(join(out, 'demos', 'hotel'))
          .map(({ path }) => path)
          .sort()
      ).toEqual(['about/index.html', 'index.html', 'media/hero image.svg']);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });

  it('leaves nothing behind when the copy fails', () => {
    const out = mkdtempSync(join(tmpdir(), 'template-copy-'));
    try {
      expect(() =>
        copyBuild(join(out, 'no-build'), join(out, 'demos', 'hotel'))
      ).toThrow();
      expect(readdirSync(join(out, 'demos'))).toEqual([]);
      mkdirSync(join(out, 'demos', 'cv', 'taken'), { recursive: true });
      expect(() => copyBuild(root, join(out, 'demos', 'cv'))).toThrow();
      expect(readdirSync(join(out, 'demos'))).toEqual(['cv']);
      expect(existsSync(join(out, 'demos', 'cv', 'index.html'))).toBe(false);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
