/**
 * Holds bestax-forms's release rules to the one commit that should release it:
 * its own.
 *
 * The package's first release has no earlier tag, so semantic-release reads
 * the whole history of main, and that history holds commits from before
 * commitlint gated scopes: unscoped `feat:` and `fix:` commits and a git
 * `Revert "…"`. A commit no rule claims falls back to the analyzer's
 * defaults, and each of those would cut a 1.0.0 with nothing in it. The
 * config's catch-alls hold them, and they only work ahead of the package's
 * own rules, since a later `false` replaces an earlier minor.
 *
 * As in release-rules.test.mjs, commits go through commit-analyzer itself,
 * resolved through semantic-release the way its plugin loader resolves it,
 * because what a rule list does depends on how the analyzer walks it.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import { pluginOptions } from './lib/release-config.mjs';

const ANALYZER = '@semantic-release/commit-analyzer';
const REPO = fileURLToPath(new URL('..', import.meta.url));

const semanticRelease = createRequire(import.meta.url).resolve(
  'semantic-release'
);
const { analyzeCommits } = await import(
  pathToFileURL(createRequire(semanticRelease).resolve(ANALYZER)).href
);

const FORMS = await pluginOptions('bestax-forms', ANALYZER);

const BREAKING = '\n\nBREAKING CHANGE: a prop was renamed';
const RELEASING = ['feat', 'fix', 'perf', 'refactor', 'style', 'revert'];

/** The release type bestax-forms's rules give these commits, or null. */
async function release(...messages) {
  return analyzeCommits(FORMS, {
    cwd: REPO,
    logger: { log() {} },
    commits: messages.map((message, i) => ({ message, hash: `c${i}` })),
  });
}

test('an unscoped commit of a releasing type releases no bestax-forms', async () => {
  for (const type of RELEASING) {
    for (const footer of ['', BREAKING]) {
      const message = `${type}: change something${footer}`;
      assert.equal(await release(message), null, message);
    }
  }
});

test('the history a first release reads releases no bestax-forms', async () => {
  // One of each kind main's history holds, read together as a first release
  // reads them.
  const history = [
    'feat: add theme system and config provider',
    'fix: refuse an ambiguous tagFormat rather than taking the first one',
    'Revert "ci: normalize consumer SBOM package counts"\n\n' +
      'This reverts commit 0123456789abcdef0123456789abcdef01234567.',
    `feat(bulma-ui)!: remove a CSS variant${BREAKING}`,
    `feat(create-bestax): require Node.js 18${BREAKING}`,
    'feat(bestax-charts): add the package with BarChart',
    'feat(bestax-ai): add the package with Markdown',
    'Merge pull request #2467 from allxsmith/feat/1324-charts-core',
    'chore(release): 5.83.0 [skip ci]',
  ];
  assert.equal(await release(...history), null);
  // Its own commit still releases among them.
  assert.equal(
    await release(...history, 'feat(bestax-forms): add FormInput'),
    'minor'
  );
});

test("bestax-forms's own commits keep their bumps", async () => {
  const cases = {
    'feat(bestax-forms): add FormInput': 'minor',
    'fix(bestax-forms): show an error': 'patch',
    'perf(bestax-forms): render less': 'patch',
    'refactor(bestax-forms): split a module': 'patch',
    'style(bestax-forms): format': 'patch',
    [`feat(bestax-forms): rename a prop${BREAKING}`]: 'major',
    [`fix(bestax-forms): change a default${BREAKING}`]: 'major',
    'docs(bestax-forms): explain a prop': null,
    'test(bestax-forms): cover a case': null,
    'build(bestax-forms): change the build': null,
  };
  for (const [message, expected] of Object.entries(cases)) {
    assert.equal(await release(message), expected, message);
  }
});

test('other scopes release no bestax-forms', async () => {
  for (const message of [
    'feat(bulma-ui): add a component',
    'fix(bestax-charts): draw a bar',
    'feat(bestax-ai): add a part',
    `feat(eslint-plugin): drop a rule${BREAKING}`,
    'feat(docs): add a page',
    'chore(release): 1.0.0 [skip ci]',
  ]) {
    assert.equal(await release(message), null, message);
  }
});
