import { pnpmPublishPlugins } from '../scripts/lib/pnpm-publish.mjs';
import { parserOpts } from '../scripts/lib/release-parser.mjs';

export default {
  branches: ['main'],
  tagFormat: 'bestax-mcp@${version}',
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'angular',
        // Reads a `type(scope)!:` header too (scripts/lib/release-parser.mjs).
        parserOpts,
        // commit-analyzer checks every rule against each commit, in this
        // order, so rules are not first-match-wins. A matching
        // `release: false` replaces whatever matched above it, a release type
        // matching after a `false` replaces the `false`, the higher of two
        // release types stays, and `major` ends the walk. So the place of a
        // rule in this list can decide a commit, which the groups at the end
        // depend on. Values are micromatch globs, hence the negated glob
        // below.
        releaseRules: [
          // A commit no rule claims falls back to the analyzer's defaults,
          // which release every package at once: a git `Revert "…"` as a patch,
          // an unscoped `feat:` or a type in capitals like `FEAT:` as a minor,
          // and a breaking change with no scope as a major (#2484). commitlint
          // refuses most of those, but not git's revert form, and not a commit
          // made without the hook. So every breaking change, every revert and
          // every releasing type releases nothing unless a rule below says
          // otherwise. First on purpose: the patch the groups at the end give
          // replaces these `false`s, where a `false` after them would replace
          // the patch.
          { breaking: true, release: false },
          { revert: true, release: false },
          { type: 'feat', release: false },
          { type: 'fix', release: false },
          { type: 'perf', release: false },
          { type: 'refactor', release: false },
          { type: 'style', release: false },
          { type: 'revert', release: false },
          { type: 'FEAT', release: false },
          { type: 'FIX', release: false },

          // Any commit scoped to something other than bestax-mcp or a package
          // the index documents never releases this package. Without this,
          // commits matching no rule fall back to the angular defaults and
          // would bump this package too. bulma-ui and bestax-charts are left
          // out because their commits can release this package (the groups at
          // the end), so this `false` never meets them and its place in the
          // list decides nothing. (It does not match an unscoped commit,
          // which the catch-alls above hold.)
          { scope: '!(bestax-mcp|bulma-ui|bestax-charts)', release: false },

          // bestax-mcp releases. A breaking change is a breaking footer, in
          // either spelling, or a `!` before the colon, which parserOpts reads.
          { breaking: true, scope: 'bestax-mcp', release: 'major' },
          { type: 'feat', scope: 'bestax-mcp', release: 'minor' },
          { type: 'fix', scope: 'bestax-mcp', release: 'patch' },
          { type: 'perf', scope: 'bestax-mcp', release: 'patch' },
          { type: 'refactor', scope: 'bestax-mcp', release: 'patch' },
          { type: 'style', scope: 'bestax-mcp', release: 'patch' },

          // Types that release nothing, in any scope, unless a breaking
          // change brings in a breaking rule: the bestax-mcp `major` above
          // ends the walk before these, and the breaking rules of the groups
          // below come after them.
          { type: 'docs', release: false },
          { type: 'test', release: false },
          { type: 'chore', release: false },
          { type: 'ci', release: false },
          { type: 'build', release: false },

          // Every commit that releases bulma-ui releases this package too,
          // as a patch (#932). data/ indexes the library, so it ships when
          // the library does: the release job regenerates it after bulma-ui's
          // release and before this one, and this one packs it. These are
          // the commits bulma-ui/release.config.js releases on, and
          // scripts/release-rules.test.mjs holds the two lists together.
          //
          // Patch whatever bulma-ui's own bump, a major included. The
          // server's tools and prompts stay as they were and only what they
          // answer from moves, and a major here would leave every
          // `bestax-mcp@1` install and listing behind.
          //
          // Last on purpose, for the breaking rule. bulma-ui releases a major
          // for a breaking commit of any type, `build` and `chore` included,
          // because its `major` ends the walk before the type's
          // `release: false`. A patch ends nothing, so above the
          // non-releasing types the breaking rule would lose to that `false`,
          // and a library major would ship no index.
          { type: 'feat', scope: 'bulma-ui', release: 'patch' },
          { type: 'fix', scope: 'bulma-ui', release: 'patch' },
          { type: 'perf', scope: 'bulma-ui', release: 'patch' },
          { type: 'refactor', scope: 'bulma-ui', release: 'patch' },
          { type: 'style', scope: 'bulma-ui', release: 'patch' },
          { breaking: true, scope: 'bulma-ui', release: 'patch' },

          // The same for the charts, which the index documents beside the
          // library (#2454): every commit that releases bestax-charts releases
          // this package too, as a patch, so a chart's props and examples ship
          // when the chart does. The release job releases the charts before it
          // regenerates the index, so a failed charts publish stops it before
          // this package publishes (bestax-mcp/CLAUDE.md). These are
          // the commits bestax-charts/release.config.js releases on, and
          // scripts/release-rules.test.mjs holds the two lists together. Last
          // with the bulma-ui group, for the same breaking rule.
          { type: 'feat', scope: 'bestax-charts', release: 'patch' },
          { type: 'fix', scope: 'bestax-charts', release: 'patch' },
          { type: 'perf', scope: 'bestax-charts', release: 'patch' },
          { type: 'refactor', scope: 'bestax-charts', release: 'patch' },
          { type: 'style', scope: 'bestax-charts', release: 'patch' },
          { breaking: true, scope: 'bestax-charts', release: 'patch' },
        ],
      },
    ],
    [
      '@semantic-release/release-notes-generator',
      {
        preset: 'angular',
        parserOpts,
        // The notes, and the CHANGELOG.md written from them, list this
        // package's commits and those of the packages its index documents,
        // and nothing else (#2601). So a release the rules above take from
        // bulma-ui or bestax-charts lists that package's commits: they are
        // what the new index documents. A breaking one lands under BREAKING
        // CHANGES in a patch, and that heading then describes the library or
        // the charts, not this server. `skip` is the writer's own filter, so
        // the preset still decides how each commit kept is written.
        writerOpts: {
          skip: commit =>
            !['bestax-mcp', 'bulma-ui', 'bestax-charts'].includes(commit.scope),
        },
      },
    ],
    [
      '@semantic-release/changelog',
      {
        changelogFile: 'CHANGELOG.md',
      },
    ],
    // Publishing goes to `pnpm publish` rather than `npm publish` (#436, #532).
    // The two plugins are one decision and every flag they pass is load-bearing
    // in a way that fails quietly, so both live in the helper with the reasons.
    ...pnpmPublishPlugins(import.meta.dirname),
    [
      '@semantic-release/git',
      {
        assets: ['package.json', 'pnpm-lock.yaml', 'CHANGELOG.md'],
        message:
          'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
        commitArgs: ['-S'],
        author: 'Alex Smith <asmith62378@gmail.com>',
      },
    ],
    '@semantic-release/github',
  ],
};
