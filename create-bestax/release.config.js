import { pnpmPublishPlugins } from '../scripts/lib/pnpm-publish.mjs';
import { parserOpts } from '../scripts/lib/release-parser.mjs';

export default {
  branches: ['main'],
  tagFormat: 'create-bestax@${version}',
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
          // every releasing type releases nothing unless a create-bestax rule
          // below says otherwise.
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

          // Any commit scoped to something other than create-bestax never
          // releases this package, whatever its type. Without this, commits
          // matching no rule fall back to the angular defaults —
          // feat(bulma-ui) commits used to minor-bump this package. (It does
          // not match an unscoped commit, which the catch-alls above hold.)
          { scope: '!(create-bestax)', release: false },

          // create-bestax releases. A breaking change is a breaking footer, in
          // either spelling, or a `!` before the colon, which parserOpts reads.
          { breaking: true, scope: 'create-bestax', release: 'major' },
          { type: 'feat', scope: 'create-bestax', release: 'minor' },
          { type: 'fix', scope: 'create-bestax', release: 'patch' },
          { type: 'perf', scope: 'create-bestax', release: 'patch' },
          { type: 'refactor', scope: 'create-bestax', release: 'patch' },
          { type: 'style', scope: 'create-bestax', release: 'patch' },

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
        // The notes, and the CHANGELOG.md written from them, list this
        // package's own commits and nothing else (#2601). Without this the
        // preset writes every feature, fix and breaking note since the last
        // tag, whatever package it names. `skip` is the writer's own filter,
        // so the preset still decides how each commit kept is written.
        writerOpts: {
          skip: commit => commit.scope !== 'create-bestax',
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
