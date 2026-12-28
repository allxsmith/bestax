/**
 * part-browser-test.mjs builds a template's or a part's project and hands it
 * to the folder's test/browser.mjs. The build needs npm and the network, and
 * the run a browser, so these tests hold what it decides without them: what
 * it runs, and how it reads the command line and the results.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BROWSER_TEST,
  RUNNER_CODE,
  browserTestFile,
  parseArgs,
  partsWithBrowserTests,
  runFailed,
  summary,
  templatesWithBrowserTests,
  withCheckedWebkit,
} from './part-browser-test.mjs';
import {
  fixtureRepo,
  stage,
  writePart,
} from '../../scripts/lib/template-fixture.mjs';
import { Failure } from './template-build.mjs';

const REPO = join(import.meta.dirname, '..', '..');

const dirs = [];
afterEach(() => {
  for (const dir of dirs.splice(0))
    rmSync(dir, { recursive: true, force: true });
});

// A repo with a block that has browser tests, one that doesn't, a scene
// that does, and a template of each kind.
const SLUGS = ['bistro', 'clinic'];
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'part-browser-test-'));
  dirs.push(root);
  for (const [dir, test] of [
    ['templates/_blocks/kit', true],
    ['templates/_blocks/plain', false],
    ['templates/_scenes/sky', true],
    ['templates/bistro', true],
    ['templates/clinic', false],
  ]) {
    mkdirSync(join(root, dir, 'test'), { recursive: true });
    if (test) writeFileSync(join(root, dir, BROWSER_TEST), '');
  }
  return root;
}

describe('which parts it runs', () => {
  it("finds a part's browser test in its folder", () => {
    expect(browserTestFile('/repo', 'block:auth-kit')).toBe(
      join('/repo', 'templates/_blocks/auth-kit', BROWSER_TEST)
    );
    expect(browserTestFile('/repo', 'scene:sky')).toBe(
      join('/repo', 'templates/_scenes/sky', BROWSER_TEST)
    );
  });

  it('lists every part with a browser test, and no other', () => {
    expect(partsWithBrowserTests(fixture())).toEqual([
      'block:kit',
      'scene:sky',
    ]);
  });

  it("finds a template's browser test in its folder, by its slug", () => {
    expect(browserTestFile('/repo', 'restaurant')).toBe(
      join('/repo', 'templates/restaurant', BROWSER_TEST)
    );
    for (const id of ['../up', '_blocks', 'Kit', 'a/b', '', undefined]) {
      expect(() => browserTestFile('/repo', id)).toThrow(
        /neither a template nor a part/
      );
    }
  });

  it('lists every template with a browser test, and no other', () => {
    expect(templatesWithBrowserTests(fixture(), SLUGS)).toEqual(['bistro']);
    // A folder whose name is no slug is no template, and stops nothing.
    expect(templatesWithBrowserTests(fixture(), ['My-Site', ...SLUGS])).toEqual(
      ['bistro']
    );
  });

  it("lists this repo's templates from the reader", () => {
    expect(() => templatesWithBrowserTests(REPO)).not.toThrow();
  });

  it('runs the auth kit in this repo', () => {
    expect(partsWithBrowserTests(REPO)).toContain('block:auth-kit');
  });
});

describe('the command line', () => {
  it('takes a part or a template, and the scenarios to run', () => {
    const root = fixture();
    expect(parseArgs(['block:kit'], { root })).toEqual({
      targets: ['block:kit'],
      scenarios: [],
    });
    expect(parseArgs(['block:kit', 'top', 'no-sw'], { root })).toEqual({
      targets: ['block:kit'],
      scenarios: ['top', 'no-sw'],
    });
    expect(parseArgs(['bistro', 'at-320'], { root })).toEqual({
      targets: ['bistro'],
      scenarios: ['at-320'],
    });
  });

  it('takes --all, alone, with the parts first', () => {
    const root = fixture();
    expect(parseArgs(['--all'], { root, slugs: SLUGS }).targets).toEqual([
      'block:kit',
      'scene:sky',
      'bistro',
    ]);
    expect(() => parseArgs(['--all', 'top'], { root })).toThrow(Failure);
  });

  it('takes --since, and runs what the change reaches', () => {
    const root = fixture();
    const needs = id => [id];
    // The bistro holds the kit, and a template whose checks fail holds
    // parts no one knows.
    const held = { bistro: ['block:kit'], clinic: null };
    const since = (paths, slugs = SLUGS) =>
      parseArgs(['--since', 'main'], {
        root,
        needs,
        slugs,
        partsOf: slug => held[slug],
        changed: ref => {
          expect(ref).toBe('main');
          return paths;
        },
      }).targets;
    expect(since(['templates/_blocks/kit/src/index.ts'])).toEqual([
      'block:kit',
      'bistro',
    ]);
    expect(since(['templates/_blocks/plain/src/index.ts'])).toEqual([]);
    expect(since(['templates/cv/src/App.tsx'])).toEqual([]);
    expect(since(['templates/bistro/test/browser.mjs'])).toEqual(['bistro']);
    expect(since(['templates/clinic/src/App.tsx'])).toEqual([]);
    expect(since(['templates/_base/package.json'])).toEqual([
      'block:kit',
      'scene:sky',
      'bistro',
    ]);
    // The capture code changes screenshots, and no project.
    expect(since(['docs/scripts/screenshot-template.mjs'])).toEqual([]);
    expect(since([RUNNER_CODE[0]])).toEqual([
      'block:kit',
      'scene:sky',
      'bistro',
    ]);
    expect(() => parseArgs(['--since'], { root })).toThrow(/takes a ref/);
  });

  it("runs a block's test for a change to one its preview alone uses", () => {
    const root = fixtureRepo();
    dirs.push(root);
    writePart(root, 'block:tones');
    writePart(root, 'block:hero', {
      fields: { preview: { blocks: ['tones'] } },
      files: {
        'preview/App.tsx': 'export default () => null;\n',
        [BROWSER_TEST]: '',
      },
    });
    writePart(root, 'block:plain', { files: { [BROWSER_TEST]: '' } });
    stage(root);
    expect(
      parseArgs(['--since', 'main'], {
        root,
        changed: () => ['templates/_blocks/tones/src/index.tsx'],
      }).targets
    ).toEqual(['block:hero']);
  });

  it('refuses nothing, a name that is neither, and one with no test', () => {
    const root = fixture();
    expect(() => parseArgs([], { root })).toThrow(/usage/);
    expect(() => parseArgs(['../kit'], { root })).toThrow(
      /neither a template nor a part/
    );
    expect(() => parseArgs(['block:plain'], { root })).toThrow(
      /has no test\/browser\.mjs/
    );
    expect(() => parseArgs(['clinic'], { root })).toThrow(
      /has no test\/browser\.mjs.*block:<name> or scene:<name>/
    );
  });
});

describe('the results', () => {
  it('counts what passed and failed, and leaves out what only informs', () => {
    expect(
      summary([
        { scenario: 'top', step: 'a', ok: true },
        { scenario: 'top', step: 'b', ok: false },
        { scenario: 'top', step: 'c', ok: null },
        { scenario: 'top', step: 'd', ok: true },
      ])
    ).toEqual({ passed: 2, failed: 1 });
  });

  it('fails a run with a failed check, or with no check at all', () => {
    expect(runFailed({ passed: 3, failed: 0 })).toBe(false);
    expect(runFailed({ passed: 3, failed: 1 })).toBe(true);
    expect(runFailed({ passed: 0, failed: 0 })).toBe(true);
  });
});

describe('the WebKit it hands a test', () => {
  // A stand-in for Playwright whose WebKit gets a press where `lands` says.
  function fake(lands) {
    const state = { closed: 0, pressed: null, launched: [] };
    let point;
    const page = {
      evaluate: async () => state.pressed,
      waitForTimeout: async () => {},
      mouse: {
        move: async (x, y) => (point = { x, y }),
        down: async () => (state.pressed = lands(point)),
        up: async () => {},
      },
    };
    const browser = {
      newContext: async () => ({
        newPage: async () => page,
        close: async () => {},
      }),
      close: async () => (state.closed += 1),
    };
    const type = {
      executablePath: () => '/webkit',
      launch: async options => {
        state.launched.push(options);
        return browser;
      },
    };
    return { state, browser, playwright: { chromium: {}, webkit: type } };
  }

  it('is the browser as launched when a press lands where it was aimed', async () => {
    const { state, browser, playwright } = fake(point => point);
    const checked = withCheckedWebkit(playwright);
    expect(await checked.webkit.launch({ slowMo: 1 })).toBe(browser);
    expect(state).toMatchObject({ closed: 0, launched: [{ slowMo: 1 }] });
    expect(checked.webkit.executablePath()).toBe('/webkit');
    expect(checked.chromium).toBe(playwright.chromium);
  });

  it('fails with the reason, and closes it, when a press lands elsewhere', async () => {
    const off = fake(({ x, y }) => ({ x: x - 1200, y: y + 1085 }));
    await expect(
      withCheckedWebkit(off.playwright).webkit.launch()
    ).rejects.toThrow(/landed at -1000,1235.*screen is locked.*display is off/);
    expect(off.state.closed).toBe(1);

    const lost = fake(() => null);
    await expect(
      withCheckedWebkit(lost.playwright).webkit.launch()
    ).rejects.toThrow(Failure);
    expect(lost.state.closed).toBe(1);
  });
});
