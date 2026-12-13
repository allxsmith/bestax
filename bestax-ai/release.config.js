import { pnpmPublishPlugins } from '../scripts/lib/pnpm-publish.mjs';
import { parserOpts } from '../scripts/lib/release-parser.mjs';

export default {
  branches: ['main'],
  tagFormat: '@allxsmith/bestax-ai@${version}',
  plugins: [
    [
      '@semantic-release/commit-analyzer',
      {
        preset: 'angular',
        // Reads a `type(scope)!:` header too (scripts/lib/release-parser.mjs).
        parserOpts,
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
          // A commit no rule claims falls back to the analyzer's defaults,
          // which release every package at once: a git `Revert "…"` as a patch,
          // an unscoped `feat:` or a type in capitals like `FEAT:` as a minor,
          // and a breaking change with no scope as a major (#2484). commitlint
          // refuses most of those, but not git's revert form, and not a commit
          // made without the hook. So every breaking change, every revert and
          // every releasing type releases nothing unless a bestax-ai rule below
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

          // Any commit scoped to something other than bestax-ai never
          // releases this package, whatever its type. (It does not match an
          // unscoped commit, which the catch-alls above hold.)
          { scope: '!(bestax-ai)', release: false },

          // bestax-ai releases. A breaking change is a breaking footer, in
          // either spelling, or a `!` before the colon, which parserOpts reads.
          { breaking: true, scope: 'bestax-ai', release: 'major' },
          { type: 'feat', scope: 'bestax-ai', release: 'minor' },
          { type: 'fix', scope: 'bestax-ai', release: 'patch' },
          { type: 'perf', scope: 'bestax-ai', release: 'patch' },
          { type: 'refactor', scope: 'bestax-ai', release: 'patch' },
          { type: 'style', scope: 'bestax-ai', release: 'patch' },

          // Non-releasing types, any scope (safe: never release-triggering)
          { type: 'docs', release: false },
          { type: 'test', release: false },
          { type: 'chore', release: false },
          { type: 'ci', release: false },
          { type: 'build', release: false },
        ],
      },
    ],
    [
      '@semantic-release/release-notes-generator',
      {
        preset: 'angular',
        parserOpts,
        // The notes list this package's own commits and nothing else. With
        // no earlier tag, a first release's range is the whole history of
        // main, and notes written from all of it outgrow the 125,000
        // characters GitHub takes as a release body: bestax-charts' 1.0.0
        // published and then failed there, skipping the rest of the publish
        // job. The CHANGELOG and the release commit carry the same notes.
        // `skip` is the writer's own filter, so the preset still decides how
        // each commit kept is written.
        writerOpts: {
          skip: commit => commit.scope !== 'bestax-ai',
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
