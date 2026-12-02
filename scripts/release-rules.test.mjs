/**
 * Holds bestax-mcp's release rules to bulma-ui's (#932) and bestax-charts'
 * (#2454).
 *
 * bestax-mcp ships an index of the library and the charts, which the release
 * job regenerates after bulma-ui's release and before bestax-mcp's. That only
 * reaches npm when bestax-mcp releases too, so its config releases a patch on
 * every commit that releases either package. Nothing else notices if that
 * stops: the packages keep releasing on their own commits while the published
 * index falls behind them again, which is what #932 found.
 *
 * So these run commits through commit-analyzer itself rather than reading the
 * rules. What a rule list does depends on how the analyzer walks it, and the
 * bestax-mcp config leans on that walk: its breaking rules for the two sit
 * last for a reason a reading would not check. The analyzer is the copy
 * semantic-release loads, resolved through semantic-release the way its plugin
 * loader resolves it, so an upgrade that changes the walk shows up here.
 */
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { test } from 'vitest';
import assert from 'node:assert/strict';

import conventional from '@commitlint/config-conventional';

import { pluginOptions } from './lib/release-config.mjs';

const ANALYZER = '@semantic-release/commit-analyzer';
const REPO = fileURLToPath(new URL('..', import.meta.url));

const semanticRelease = createRequire(import.meta.url).resolve(
  'semantic-release'
);
const { analyzeCommits } = await import(
  pathToFileURL(createRequire(semanticRelease).resolve(ANALYZER)).href
);

const LIBRARY = await pluginOptions('bulma-ui', ANALYZER);
const CHARTS = await pluginOptions('bestax-charts', ANALYZER);
const SERVER = await pluginOptions('bestax-mcp', ANALYZER);

/** The packages the index documents, each a scope with its own rules. */
const INDEXED = [
  ['bulma-ui', LIBRARY],
  ['bestax-charts', CHARTS],
];

const BREAKING = '\n\nBREAKING CHANGE: a prop was renamed';

/** The release type a package's rules give these commits, or null. */
async function release(options, ...messages) {
  return analyzeCommits(options, {
    cwd: REPO,
    logger: { log() {} },
    commits: messages.map((message, i) => ({ message, hash: `c${i}` })),
  });
}

/**
 * Every type a commit here can carry, which commitlint holds to its
 * conventional list, plus any type either rule list names, so a rule for a
 * type commitlint does not know is still exercised.
 */
const TYPES = [
  ...new Set([
    ...conventional.rules['type-enum'][2],
    ...[LIBRARY, CHARTS, SERVER].flatMap(o => o.releaseRules.map(r => r.type)),
  ]),
].filter(Boolean);

test.each(INDEXED)(
  'bestax-mcp patches on exactly the %s commits that release it',
  async (scope, rules) => {
    const seen = new Set();
    for (const type of TYPES) {
      for (const footer of ['', BREAKING]) {
        const message = `${type}(${scope}): change the package${footer}`;
        const own = await release(rules, message);
        seen.add(own);
        assert.equal(
          await release(SERVER, message),
          own ? 'patch' : null,
          `${JSON.stringify(message)} gives ${scope} ${own}, so bestax-mcp ` +
            `should ${own ? 'patch' : 'not release'}. The ${scope} group in ` +
            'bestax-mcp/release.config.js says how its rules meet these.'
        );
      }
    }
    // Not vacuous: the loop met every kind of release the package makes.
    for (const kind of ['major', 'minor', 'patch', null]) {
      assert.ok(seen.has(kind), `no ${scope} commit gave ${kind}`);
    }
  }
);

test.each(INDEXED)(
  'a %s commit never lifts bestax-mcp past patch or lowers its own bump',
  async scope => {
    assert.equal(
      await release(
        SERVER,
        `feat(${scope}): rename a prop${BREAKING}`,
        'fix(bestax-mcp): answer a lookup'
      ),
      'patch'
    );
    assert.equal(
      await release(
        SERVER,
        `feat(${scope}): rename a prop${BREAKING}`,
        'feat(bestax-mcp): add a tool'
      ),
      'minor'
    );
    assert.equal(
      await release(
        SERVER,
        `feat(${scope}): add a part`,
        `feat(bestax-mcp): drop a tool${BREAKING}`
      ),
      'major'
    );
  }
);

test("bestax-mcp's own commits keep their own bumps", async () => {
  const cases = {
    'feat(bestax-mcp): add a tool': 'minor',
    'fix(bestax-mcp): answer a lookup': 'patch',
    'perf(bestax-mcp): answer faster': 'patch',
    'refactor(bestax-mcp): split a module': 'patch',
    'style(bestax-mcp): format': 'patch',
    [`feat(bestax-mcp): drop a tool${BREAKING}`]: 'major',
    'docs(bestax-mcp): explain a tool': null,
    'test(bestax-mcp): cover a tool': null,
  };
  for (const [message, expected] of Object.entries(cases)) {
    assert.equal(await release(SERVER, message), expected, message);
  }
});

test("other scopes and the release job's own commits release no bestax-mcp", async () => {
  for (const message of [
    'fix(create-bestax): handle a missing TTY',
    `feat(create-bestax): change a template${BREAKING}`,
    'feat(bestax-migrate): convert a class',
    'feat(eslint-plugin): add a rule',
    'feat(bestax-ai): add a part',
    'feat(docs): add a page',
    'fix(docs): word a page',
    'docs: tidy the readme',
    'chore: regenerate',
    'chore(release): 5.27.9 [skip ci]',
    'chore(bestax-mcp): restamp index after release [skip ci]',
  ]) {
    assert.equal(await release(SERVER, message), null, message);
  }
});

test.each(INDEXED)(
  'the link runs one way: a bestax-mcp commit releases no %s',
  async (scope, rules) => {
    assert.equal(await release(rules, 'feat(bestax-mcp): add a tool'), null);
    assert.equal(await release(rules, `feat(${scope}): add a part`), 'minor');
  }
);

test('neither indexed package releases the other', async () => {
  assert.equal(await release(CHARTS, 'feat(bulma-ui): add a helper'), null);
  assert.equal(
    await release(LIBRARY, 'feat(bestax-charts): add a chart'),
    null
  );
});
