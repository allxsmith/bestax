import { pnpmPublishPlugins } from '../scripts/lib/pnpm-publish.mjs';

export default {
  branches: ['main'],
  tagFormat: '@allxsmith/bestax-charts@${version}',
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'angular',
        // commit-analyzer evaluates EVERY matching rule, so rules are not
        // first-match-wins. Values are micromatch globs, hence the negated
        // glob below.
        //
        // Order matters here, as the walk compares release types: a later
        // match that releases replaces an earlier `false`, and a later
        // `false` replaces an earlier release short of major. So the
        // catch-alls that release nothing come first and this package's own
        // rules after them.
        releaseRules: [
          // The angular preset reads no type or scope from a breaking change
          // written as `feat(x)!:` or from a git `Revert "…"`, so no scoped
          // rule below can match either, and a commit no rule claims falls back
          // to the analyzer's defaults: a major in every package for the first,
          // given a "BREAKING CHANGE:" footer, and a patch in every package for
          // the second (#2484). An unscoped `feat:` or `fix:`, or a type in
          // capitals like `FEAT:`, which commitlint refuses, would fall back
          // the same way. So every breaking change, every revert and every
          // releasing type releases nothing unless a bestax-charts rule below
          // says otherwise.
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

          // Any commit scoped to something other than bestax-charts never
          // releases this package, whatever its type. Without this, commits
          // matching no rule fall back to the angular defaults and would bump
          // this package too. (It does not match an unscoped commit, which
          // the catch-alls above hold.)
          { scope: '!(bestax-charts)', release: false },

          // bestax-charts releases. Breaking changes need a "BREAKING CHANGE:"
          // footer — the angular preset does not parse "feat(x)!:".
          { breaking: true, scope: 'bestax-charts', release: 'major' },
          { type: 'feat', scope: 'bestax-charts', release: 'minor' },
          { type: 'fix', scope: 'bestax-charts', release: 'patch' },
          { type: 'perf', scope: 'bestax-charts', release: 'patch' },
          { type: 'refactor', scope: 'bestax-charts', release: 'patch' },
          { type: 'style', scope: 'bestax-charts', release: 'patch' },

          // Non-releasing types, any scope (safe: never release-triggering)
          { type: 'docs', release: false },
          { type: 'test', release: false },
          { type: 'chore', release: false },
          { type: 'ci', release: false },
          { type: 'build', release: false },
        ],
      },
    ],
    '@semantic-release/release-notes-generator',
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
    [
      '@semantic-release/github',
      {
        // This package's first release has no earlier tag, so its commit
        // range is the whole repository history, and the plugin's default
        // would comment "included in version 1.0.0" on every PR in it.
        // eslint-plugin's release.config.js gives the full reasoning for
        // both options; they stay until a tag bounds the range.
        successCommentCondition: false,
        releasedLabels: false,
      },
    ],
  ],
};
