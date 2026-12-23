/**
 * What screenshot-template.mjs chooses to capture with --stale, run over the
 * repo's own templates against indexes written here. Playwright is pointed
 * at a folder with no browser in it, so a run that chose something stops
 * where it would launch Chromium, and nothing is built or captured: the
 * captures need npm and the network, so the script takes them by hand and
 * in CI, not here. staleTemplates, the comparison itself, is tested in the
 * root suite (scripts/template-shots.test.mjs).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  capturePlan,
  emptyIndex,
  sourceHash,
} from '../../scripts/lib/template-shots.mjs';
import {
  emptyDemoIndex,
  DEMO_INDEX_FILE,
} from '../../scripts/lib/template-demos.mjs';
import {
  partPreviews,
  projectFiles,
  readTemplates,
  trackedTemplates,
} from '../../scripts/lib/templates.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = join(HERE, '..', '..');
const SCRIPT = join(HERE, 'screenshot-template.mjs');
const BASE = '/template-shots/';
const ANOTHER = 'fedcba9876543210';

let work;
let commit;
/** Every template's, block's and scene's source at the checkout, by slug. */
const sources = new Map();
/** The slugs of the templates, which have demos, as against the parts. */
const templateSlugs = [];

beforeAll(async () => {
  work = mkdtempSync(join(tmpdir(), 'screenshot-template-test-'));
  commit = spawnSync('git', ['rev-parse', 'HEAD'], {
    cwd: REPO,
    encoding: 'utf8',
  }).stdout.trim();
  const tracked = trackedTemplates(REPO);
  const { templates, shared } = readTemplates(REPO, { tracked });
  // Side by side, since on a busy runner each file read on its own waits its
  // turn, and the projects hold thousands between them.
  const records = [...templates, ...partPreviews(shared)];
  const hashes = await Promise.all(
    records.map(async record => {
      const target = record.target ?? record.slug;
      const files = await projectFiles(REPO, target, { tracked, shared });
      return sourceHash(files, capturePlan(record));
    })
  );
  records.forEach((record, i) => {
    sources.set(record.slug, hashes[i]);
    if (!record.target) templateSlugs.push(record.slug);
  });
  // Every template adds to this, so it has longer than Vitest's own limit.
}, 60_000);

afterAll(() => {
  if (work) rmSync(work, { recursive: true, force: true });
});

/** A screenshot index recording `recorded`, a Map of slug to source. */
const shotIndex = recorded => ({
  ...emptyIndex(BASE),
  templates: Object.fromEntries(
    [...recorded].map(([slug, source]) => [
      slug,
      { commit, bestax: '0.0.0', source, pages: {} },
    ])
  ),
});

/** A demo index recording `recorded`, a Map of slug to source. */
const demoIndex = recorded => ({
  ...emptyDemoIndex(),
  templates: Object.fromEntries(
    [...recorded].map(([slug, source]) => [
      slug,
      { source, build: ANOTHER, commit, bestax: '0.0.0' },
    ])
  ),
});

let runs = 0;

/**
 * Runs the script with `args`, merging into `index` when there is one, and
 * with `demos`, a demo index, in the folder it gives --demos.
 * `{ status, stdout, stderr }`.
 */
function run(args, { index, demos } = {}) {
  const dir = join(work, String(runs++));
  const out = join(dir, 'out');
  mkdirSync(out, { recursive: true });
  if (index) {
    writeFileSync(join(out, 'index.json'), JSON.stringify(index));
  }
  const extra = [];
  if (demos) {
    const folder = join(dir, 'demos');
    mkdirSync(folder);
    writeFileSync(join(folder, DEMO_INDEX_FILE), JSON.stringify(demos));
    extra.push('--demos', folder);
  }
  const browsers = join(dir, 'no-browsers');
  mkdirSync(browsers);
  const result = spawnSync(
    process.execPath,
    [SCRIPT, ...args, '--out', out, '--base', BASE, '--no-card-jpg', ...extra],
    {
      cwd: REPO,
      encoding: 'utf8',
      env: { ...process.env, PLAYWRIGHT_BROWSERS_PATH: browsers },
      // A run that found a browser after all would build a template.
      timeout: 120_000,
    }
  );
  expect(result.error).toBeUndefined();
  return result;
}

/** The slugs a run's --stale line names, or [] when it names none. */
const behind = stdout =>
  stdout
    .match(
      /^screenshot-template: (.+): missing from the index or taken from another source$/m
    )?.[1]
    .split(', ') ?? [];

/** `recorded` less `drop`, with `change`'s slugs given another source. */
const altered = (recorded, { drop = [], change = [] } = {}) =>
  new Map(
    [...recorded]
      .filter(([slug]) => !drop.includes(slug))
      .map(([slug, source]) => [slug, change.includes(slug) ? ANOTHER : source])
  );

/** The sources of the templates alone, which have demos. */
const ofTemplates = () =>
  new Map(templateSlugs.map(slug => [slug, sources.get(slug)]));

describe('screenshot-template.mjs --stale', () => {
  it('captures nothing when the index records every source the checkout has', () => {
    const { status, stdout } = run(['--stale'], { index: shotIndex(sources) });
    expect(behind(stdout)).toEqual([]);
    expect(stdout).toContain('no template to capture');
    expect(status).toBe(0);
  });

  it('adds each template, block and scene the index lacks or records another source for', () => {
    const part = [...sources.keys()].find(
      slug => !templateSlugs.includes(slug)
    );
    const [lacked, changed] = templateSlugs;
    const { status, stdout, stderr } = run(['--stale'], {
      index: shotIndex(
        altered(sources, { drop: [lacked, part], change: [changed] })
      ),
    });
    expect(behind(stdout)).toEqual([lacked, part, changed].sort());
    // It went on to capture them, and stopped for want of a browser.
    expect(stderr).toMatch(/could not launch Chromium|playwright/);
    expect(status).toBe(1);
  });

  it('joins a choice, adding only what the choice left out', () => {
    const [lacked, named] = templateSlugs;
    const { stdout } = run([named, '--stale'], {
      index: shotIndex(altered(sources, { drop: [lacked, named] })),
    });
    expect(behind(stdout)).toEqual([lacked]);
  });

  it('with --demos, adds a template whose demo the demo index lacks or records another source for', () => {
    const [lacked, changed] = templateSlugs;
    const { stdout } = run(['--stale'], {
      index: shotIndex(sources),
      demos: demoIndex(
        altered(ofTemplates(), { drop: [lacked], change: [changed] })
      ),
    });
    // A part has no demo, so a demo index that lacks every part adds none.
    expect(behind(stdout)).toEqual([lacked, changed].sort());
  });

  it('takes every template, block and scene when there is no index', () => {
    const { stdout } = run(['--stale']);
    expect(behind(stdout)).toEqual([...sources.keys()].sort());
  });

  it('asks for a choice or --stale', () => {
    const { status, stderr } = run([]);
    expect(stderr).toContain('with at least one of the choices or --stale');
    expect(status).toBe(1);
  });
});
