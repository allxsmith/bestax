import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  REFERENCE,
  blockingLimit,
  blockingTime,
  kb,
  median,
  overBudget,
  parseArgs,
} from './page-weight-lib.mjs';

const DOCS = dirname(dirname(fileURLToPath(import.meta.url)));

describe('REFERENCE', () => {
  it('names a page the docs still have', () => {
    expect(existsSync(join(DOCS, `${REFERENCE.replace(/^\//, '')}.md`))).toBe(
      true
    );
  });
});

describe('parseArgs', () => {
  it('takes the pages, with the local server and five runs by default', () => {
    expect(parseArgs(['/docs/a', '/docs/b'])).toEqual({
      base: 'http://localhost:3005',
      runs: 5,
      paths: ['/docs/a', '/docs/b'],
    });
  });

  it('takes another server and number of runs', () => {
    expect(
      parseArgs(['--base=http://127.0.0.1:4000/', '--runs=3', '/docs/a'])
    ).toEqual({ base: 'http://127.0.0.1:4000', runs: 3, paths: ['/docs/a'] });
  });

  it('refuses no pages, an unknown argument, a bad server or run count', () => {
    expect(() => parseArgs([])).toThrow(/Name the pages/);
    expect(() => parseArgs(['docs/a'])).toThrow(/Unknown argument: docs\/a/);
    expect(() => parseArgs(['--base=localhost:3005', '/docs/a'])).toThrow(
      /origin/
    );
    expect(() =>
      parseArgs(['--base=http://localhost:3005/docs', '/docs/a'])
    ).toThrow(/origin/);
    expect(() => parseArgs(['--runs=0', '/docs/a'])).toThrow(/whole number/);
    expect(() => parseArgs(['--runs=2.5', '/docs/a'])).toThrow(/whole number/);
  });
});

describe('blockingTime', () => {
  it("counts each long task's time past 50 ms from first contentful paint", () => {
    const tasks = [
      [100, 300], // ends before first paint: not counted
      [600, 120], // 70
      [900, 50], // 0
      [1200, 80], // 30
    ];
    expect(blockingTime(tasks, 500)).toBe(100);
    expect(blockingTime([], 500)).toBe(0);
  });

  it('counts a task that runs past first contentful paint from the paint', () => {
    // 600 ms long, 10 ms of it before the paint: 590 - 50 blocks.
    expect(blockingTime([[490, 600]], 500)).toBe(540);
    // 80 ms long, but only 40 ms of it after the paint.
    expect(blockingTime([[460, 80]], 500)).toBe(0);
  });
});

describe('median', () => {
  it('takes the middle value, or the mean of the middle two', () => {
    expect(median([30, 10, 20])).toBe(20);
    expect(median([40, 10, 30, 20])).toBe(25);
    expect(median([7])).toBe(7);
  });
});

describe('blockingLimit', () => {
  it('allows a quarter more, or 50 ms more where that is larger', () => {
    expect(blockingLimit(400)).toBe(500);
    expect(blockingLimit(100)).toBe(150);
    expect(blockingLimit(0)).toBe(50);
  });
});

describe('overBudget', () => {
  const reference = { blockingMs: 200, scriptBytes: 1000 * 1024 };

  it('passes a page within both numbers', () => {
    expect(
      overBudget({ blockingMs: 250, scriptBytes: 1000 * 1024 }, reference)
    ).toEqual([]);
  });

  it('names each number a page goes past', () => {
    expect(
      overBudget({ blockingMs: 251, scriptBytes: 1001 * 1024 }, reference)
    ).toEqual([
      "It loads 1001.0 KB of JavaScript, past the reference's 1000.0 KB.",
      'It blocks the main thread for 251 ms, past the 250 ms the reference allows.',
    ]);
  });
});

describe('kb', () => {
  it('writes bytes as kilobytes to one place', () => {
    expect(kb(1536)).toBe('1.5 KB');
  });
});
