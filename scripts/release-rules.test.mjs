/**
 * Holds every package's release rules to its own commits (#2484), and
 * bestax-mcp's to bulma-ui's (#932) and bestax-charts' (#2454).
 *
 * A package releases on the commits scoped to it. The angular preset reads no
 * type or scope from a breaking change written as `feat(x)!:` or from a git
 * `Revert "…"`, so no scoped rule can match either, and a commit no rule
 * claims falls back to the analyzer's defaults, which release every package
 * at once: a major for the first, given a `BREAKING CHANGE:` footer, and a
 * patch for the second. An unscoped commit of a releasing type falls back the
 * same way. Each config holds them with catch-alls that release nothing, and
 * those only work ahead of the package's own rules.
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

import { publishablePackages } from './check-conformance.mjs';
import { pluginOptions } from './lib/release-config.mjs';

const ANALYZER = '@semantic-release/commit-analyzer';
const REPO = fileURLToPath(new URL('..', import.meta.url));

const semanticRelease = createRequire(import.meta.url).resolve(
  'semantic-release'
);
const analyzer = pathToFileURL(
  createRequire(semanticRelease).resolve(ANALYZER)
);
const { analyzeCommits } = await import(analyzer.href);

/**
 * The rules the analyzer falls back to for a commit no rule of a package's
 * claims. Read from the analyzer's own copy, which its exports map does not
 * name, so the file is imported by its path: an upgrade that moves it fails
 * here, and one that adds a type to it is exercised below.
 */
const { default: DEFAULT_RULES } = await import(
  new URL('lib/default-release-rules.js', analyzer).href
);

/**
 * Every published package and its rules, from the list the conformance checks
 * read, so a new package is held here from its first commit. Each releases on
 * the scope its directory is named for, as commitlint's RELEASE_SCOPES has it.
 */
const PACKAGES = await Promise.all(
  (await publishablePackages()).packages.map(async ({ dir }) => [
    dir,
    await pluginOptions(dir, ANALYZER),
  ])
);

/** Every scope commitlint takes: a package's, or `docs`. */
const SCOPES = [...PACKAGES.map(([dir]) => dir), 'docs'];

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
 * conventional list, plus any type a package's rule list or the analyzer's
 * fallback names, so a rule for a type commitlint does not know is still
 * exercised, and so is each type the fallback releases, the uppercase ones
 * included.
 */
const TYPES = [
  ...new Set([
    ...conventional.rules['type-enum'][2],
    ...PACKAGES.flatMap(([, o]) => o.releaseRules.map(r => r.type)),
    ...DEFAULT_RULES.map(r => r.type),
  ]),
].filter(Boolean);

test.each(INDEXED)(
  'bestax-mcp patches on exactly the %s commits that release it',
  async (scope, rules) => {
    const seen = new Set();
    for (const type of TYPES) {
      for (const bang of ['', '!']) {
        for (const footer of ['', BREAKING]) {
          const message = `${type}(${scope})${bang}: change the package${footer}`;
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

// Every package from here on: what releases it, and what no longer can.

/** The body git writes on a revert, which is how the preset detects one. */
const REVERTS =
  '\n\nThis reverts commit 0123456789abcdef0123456789abcdef01234567.';

/** Why a commit the preset cannot read a scope from must release nothing. */
const HELD = dir =>
  `${dir}/release.config.js should hold it with the catch-alls ahead of its ` +
  'own rules. With no rule claiming it, the analyzer falls back to its ' +
  'defaults, which release every package at once.';

test.each(PACKAGES)(
  'a breaking change written as type(scope)!: releases no %s',
  async (dir, rules) => {
    for (const type of TYPES) {
      for (const scope of [...SCOPES, '']) {
        for (const footer of ['', BREAKING]) {
          const head = scope ? `${type}(${scope})!` : `${type}!`;
          const message = `${head}: change something${footer}`;
          assert.equal(
            await release(rules, message),
            null,
            `${JSON.stringify(message)} has no type or scope the angular ` +
              `preset reads, so it should release no ${dir}. ${HELD(dir)}`
          );
        }
      }
    }
  }
);

test.each(PACKAGES)('an unscoped commit releases no %s', async (dir, rules) => {
  for (const type of TYPES) {
    for (const footer of ['', BREAKING]) {
      const message = `${type}: change something${footer}`;
      assert.equal(
        await release(rules, message),
        null,
        `${JSON.stringify(message)} names no package. ${HELD(dir)}`
      );
    }
  }
});

test.each(PACKAGES)(
  'a revert the preset detects releases no %s',
  async (dir, rules) => {
    for (const scope of SCOPES) {
      for (const message of [
        // git's own form, which commitlint's default ignores let through.
        `Revert "feat(${scope}): add a part"${REVERTS}`,
        // The conventional form the preset detects, which commitlint refuses.
        `revert: feat(${scope}): add a part${REVERTS}`,
      ]) {
        assert.equal(
          await release(rules, message),
          null,
          `${JSON.stringify(message)} should release no ${dir}. ${HELD(dir)}`
        );
      }
    }
  }
);

test.each(PACKAGES)("%s's own commits keep their bumps", async (dir, rules) => {
  const cases = {
    [`feat(${dir}): add a part`]: 'minor',
    [`fix(${dir}): mend a part`]: 'patch',
    [`perf(${dir}): draw faster`]: 'patch',
    [`refactor(${dir}): split a module`]: 'patch',
    [`style(${dir}): format`]: 'patch',
    [`feat(${dir}): rename a prop${BREAKING}`]: 'major',
    [`fix(${dir}): change a default${BREAKING}`]: 'major',
    [`build(${dir}): raise the Node floor${BREAKING}`]: 'major',
    [`revert(${dir}): undo a part`]: null,
    // A breaking footer still majors the package it names, on any type.
    [`revert(${dir}): undo a part${BREAKING}`]: 'major',
    [`docs(${dir}): explain a prop`]: null,
    [`test(${dir}): cover a case`]: null,
    [`chore(${dir}): tidy`]: null,
    [`ci(${dir}): cache more`]: null,
    [`build(${dir}): change the build`]: null,
  };
  for (const [message, expected] of Object.entries(cases)) {
    assert.equal(
      await release(rules, message),
      expected,
      `${JSON.stringify(message)} should give ${dir} ${expected}. A rule ` +
        `that releases nothing, placed after ${dir}'s own rules in its ` +
        'release.config.js, replaces their release short of a major.'
    );
  }
});

test.each(PACKAGES)(
  "another package's commits release no %s",
  async (dir, rules) => {
    for (const scope of SCOPES) {
      if (scope === dir) continue;
      // bestax-mcp's patch on these is held by the tests above.
      if (dir === 'bestax-mcp' && INDEXED.some(([s]) => s === scope)) continue;
      for (const type of TYPES) {
        for (const footer of ['', BREAKING]) {
          const message = `${type}(${scope}): change the package${footer}`;
          assert.equal(await release(rules, message), null, message);
        }
      }
    }
  }
);

test.each(PACKAGES)(
  'a run of commits the rules hold still releases %s on its own commit',
  async (dir, rules) => {
    // Read together, as a release reads the commits since its last tag.
    const held = [
      `feat(${dir})!: rename a prop${BREAKING}`,
      `fix(bulma-ui)!: change a default${BREAKING}`,
      'feat: add a theme',
      `Revert "fix(docs): word a page"${REVERTS}`,
      'Merge pull request #2467 from allxsmith/feat/1324-charts-core',
      'chore(release): 5.83.0 [skip ci]',
    ];
    assert.equal(await release(rules, ...held), null);
    assert.equal(await release(rules, ...held, `fix(${dir}): mend`), 'patch');
  }
);
