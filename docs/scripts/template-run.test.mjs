/**
 * template-run.mjs writes a template, or a part's own project, into a
 * folder and keeps it in step with templates/. Its install and its dev
 * server need npm and the network, so these tests hold what it decides and
 * writes without them: the command line, the folder, and the write that
 * keeps what the install made.
 */
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Failure } from './template-build.mjs';
import {
  INSTALLED,
  KEPT,
  MARK,
  needsInstall,
  parseArgs,
  projectDir,
  reloader,
  syncProject,
  workingListing,
} from './template-run.mjs';

const REPO = join(import.meta.dirname, '..', '..');

const dirs = [];
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

const scratch = () => {
  const dir = mkdtempSync(join(tmpdir(), 'template-run-'));
  dirs.push(dir);
  return dir;
};

const file = (path, text, mode = 0o644) => ({
  path,
  content: Buffer.from(text),
  mode,
});

describe('the command line', () => {
  it('takes a command, a target and a folder', () => {
    expect(parseArgs(['dev', 'block:auth-kit'])).toEqual({
      command: 'dev',
      target: 'block:auth-kit',
      dir: projectDir('block:auth-kit'),
    });
    expect(parseArgs(['build', 'login', '--dir', '/tmp/x'])).toEqual({
      command: 'build',
      target: 'login',
      dir: '/tmp/x',
    });
    expect(projectDir('scene:sky')).toBe(
      join(tmpdir(), 'bestax-template-scene-sky')
    );
  });

  it('says how to call it when the call is wrong', () => {
    for (const argv of [
      [],
      ['serve', 'login'],
      ['dev'],
      ['dev', 'login', 'extra'],
      ['dev', 'login', '--dir'],
      ['dev', 'login', '--dir', '--other'],
    ]) {
      expect(() => parseArgs(argv), argv.join(' ')).toThrow(Failure);
    }
  });
});

describe('the write', () => {
  it('writes what changed, removes what went, and keeps the install', () => {
    const dir = scratch();
    // What the install and the build wrote, and a file no project has.
    for (const path of ['node_modules/x', 'dist/index.html', 'stray.txt']) {
      mkdirSync(join(dir, path, '..'), { recursive: true });
      writeFileSync(join(dir, path), '');
    }
    writeFileSync(join(dir, 'package-lock.json'), '{}');
    // An earlier run's, so the folder is this script's to write.
    writeFileSync(join(dir, MARK), 'login');
    const first = syncProject(
      dir,
      [
        file('package.json', '{}'),
        file('src/App.tsx', 'a'),
        file('src/old.tsx', 'old'),
        file('bin/run.sh', '#!/bin/sh\n', 0o755),
      ],
      'login'
    );
    expect(first.written).toEqual([
      'package.json',
      'src/App.tsx',
      'src/old.tsx',
      'bin/run.sh',
    ]);
    expect(first.removed).toEqual(['stray.txt']);
    expect(statSync(join(dir, 'bin/run.sh')).mode & 0o777).toBe(0o755);

    chmodSync(join(dir, 'bin/run.sh'), 0o644);
    const second = syncProject(
      dir,
      [
        file('package.json', '{}'),
        file('src/App.tsx', 'b'),
        file('bin/run.sh', '#!/bin/sh\n', 0o755),
      ],
      'login'
    );
    expect(second.written).toEqual(['src/App.tsx', 'bin/run.sh']);
    expect(second.removed).toEqual(['src/old.tsx']);
    expect(KEPT).toEqual([
      'node_modules',
      'dist',
      'package-lock.json',
      MARK,
      INSTALLED,
    ]);
    expect(readFileSync(join(dir, MARK), 'utf8')).toBe('login');
    expect(readFileSync(join(dir, 'src/App.tsx'), 'utf8')).toBe('b');
    for (const kept of [
      'node_modules/x',
      'dist/index.html',
      'package-lock.json',
    ]) {
      expect(existsSync(join(dir, kept)), kept).toBe(true);
    }
  });

  it("refuses a folder of someone's own, or another target's", () => {
    const dir = scratch();
    writeFileSync(join(dir, 'notes.md'), 'mine');
    expect(() => syncProject(dir, [file('a.txt', 'a')], 'login')).toThrow(
      /holds files this script didn't write for login/
    );
    expect(existsSync(join(dir, MARK))).toBe(false);
    expect(readFileSync(join(dir, 'notes.md'), 'utf8')).toBe('mine');
    writeFileSync(join(dir, MARK), 'hotel');
    expect(() => syncProject(dir, [], 'login')).toThrow(Failure);
    expect(syncProject(dir, [], 'hotel').removed).toEqual(['notes.md']);
  });

  it('puts a file where a folder was, and a folder where a file was', () => {
    const dir = scratch();
    syncProject(dir, [file('public/piece/index.html', 'a')], 'login');
    syncProject(dir, [file('public/piece', 'b')], 'login');
    expect(readFileSync(join(dir, 'public/piece'), 'utf8')).toBe('b');
    syncProject(dir, [file('public/piece/index.html', 'c')], 'login');
    expect(readFileSync(join(dir, 'public/piece/index.html'), 'utf8')).toBe(
      'c'
    );
  });

  it('makes the folder it is given', () => {
    const dir = join(scratch(), 'new', 'folder');
    expect(syncProject(dir, [file('a.txt', 'a')], 'login').written).toEqual([
      'a.txt',
    ]);
  });
});

describe('the install', () => {
  it('is needed until one passes for the package.json there', () => {
    const dir = scratch();
    writeFileSync(join(dir, 'package.json'), '{"a":1}');
    expect(needsInstall(dir)).toBe(true);
    mkdirSync(join(dir, 'node_modules'));
    expect(needsInstall(dir)).toBe(true);
    writeFileSync(join(dir, INSTALLED), '{"a":1}');
    expect(needsInstall(dir)).toBe(false);
    writeFileSync(join(dir, 'package.json'), '{"a":2}');
    expect(needsInstall(dir)).toBe(true);
  });
});

describe('the reload on a change', () => {
  /**
   * A reloader whose steps write what they do into `events`. A run needs an
   * install when it wrote package.json, or the last install failed.
   */
  const harness = ({ writes, installs = [] }) => {
    const events = [];
    let installed = true;
    let wrote = [];
    const again = reloader({
      sync: async () => {
        const next = writes.shift();
        if (next instanceof Error) throw next;
        events.push(`sync ${next.join(',')}`);
        wrote = next;
        return { written: next, removed: [] };
      },
      needsInstall: () => !installed || wrote.includes('package.json'),
      install: async () => {
        events.push('install');
        installed = installs.shift() !== 'fail';
        if (!installed) throw new Error('ETARGET');
      },
      stop: () => events.push('stop'),
      start: () => events.push('start'),
      log: () => {},
      warn: message => events.push(`warn ${message.split('\n')[0]}`),
    });
    return { again, events };
  };

  it('restarts the server when package.json changes, and not otherwise', async () => {
    const { again, events } = harness({
      writes: [['src/App.tsx'], ['package.json']],
    });
    await again();
    await again();
    expect(events).toEqual([
      'sync src/App.tsx',
      'sync package.json',
      'stop',
      'install',
      'start',
    ]);
  });

  it('starts the server again when the install fails, and retries it on a new package.json', async () => {
    const { again, events } = harness({
      writes: [
        ['package.json'],
        ['src/App.tsx'],
        ['package.json'],
        ['src/b.tsx'],
      ],
      installs: ['fail', 'pass'],
    });
    for (let i = 0; i < 4; i++) await again();
    const failed =
      'warn template-run: the install failed, so the last one serves until ' +
      'package.json changes or the command runs again:';
    expect(events).toEqual([
      'sync package.json',
      'stop',
      'install',
      failed,
      'start',
      // A save that leaves package.json alone reloads in place, not npm.
      'sync src/App.tsx',
      'sync package.json',
      'stop',
      'install',
      'start',
      // Once an install passes, a source change installs nothing.
      'sync src/b.tsx',
    ]);
  });

  it('runs one change after another, and keeps going past a failed write', async () => {
    const { again, events } = harness({
      writes: [['package.json'], new Failure('no such part'), ['src/a.tsx']],
    });
    await Promise.all([again(), again(), again()]);
    expect(events).toEqual([
      'sync package.json',
      'stop',
      'install',
      'start',
      'warn template-run: kept the last copy:',
      'sync src/a.tsx',
    ]);
  });

  it('prints the stack of a failure it did not expect', async () => {
    const warned = [];
    const again = reloader({
      sync: async () => {
        throw new TypeError('boom');
      },
      needsInstall: () => false,
      install: async () => {},
      stop: () => {},
      start: () => {},
      log: () => {},
      warn: message => warned.push(message),
    });
    await again();
    expect(warned[0]).toMatch(/kept the last copy:\nTypeError: boom\n/);
  });
});

describe('the listing', () => {
  it('reads the templates as git tracks them, and what it would', () => {
    const listing = workingListing(REPO);
    expect(listing).toContain('templates/_base/package.json');
    expect(listing.every(path => path.startsWith('templates/'))).toBe(true);
  });
});
