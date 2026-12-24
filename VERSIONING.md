# Independent Versioning Strategy

`@allxsmith/bestax-bulma`, `create-bestax`, `bestax-migrate`, `bestax-mcp`,
`@allxsmith/eslint-plugin-bestax`, `@allxsmith/bestax-charts`, `@allxsmith/bestax-ai` and
`@allxsmith/bestax-forms` are
versioned and released **independently**. Each package releases when a commit is scoped to it, except that
bestax-mcp also releases with bestax-bulma and bestax-charts
([below](#bestax-mcp-releases-with-the-packages-it-documents)). The version numbers are unrelated
(e.g. bestax-bulma 5.x alongside create-bestax 3.x).

The source of truth is the `releaseRules` in each package's semantic-release config:
[`bulma-ui/release.config.js`](./bulma-ui/release.config.js),
[`create-bestax/release.config.js`](./create-bestax/release.config.js),
[`bestax-migrate/release.config.js`](./bestax-migrate/release.config.js),
[`bestax-mcp/release.config.js`](./bestax-mcp/release.config.js),
[`eslint-plugin/release.config.js`](./eslint-plugin/release.config.js),
[`bestax-charts/release.config.js`](./bestax-charts/release.config.js),
[`bestax-ai/release.config.js`](./bestax-ai/release.config.js), and
[`bestax-forms/release.config.js`](./bestax-forms/release.config.js).

## Release Rules

A commit releases **only** the package its scope names, apart from the bestax-mcp patch that
follows every bestax-bulma and bestax-charts release
([below](#bestax-mcp-releases-with-the-packages-it-documents)). Representative
examples follow, and the same `feat`/`fix`/`perf`/`refactor`/`style` and `BREAKING CHANGE:` rules
apply to every package through its own scope:

| Commit                                           | bestax-bulma | create-bestax | bestax-migrate | bestax-mcp | eslint-plugin | bestax-charts | bestax-ai | bestax-forms |
| ------------------------------------------------ | ------------ | ------------- | -------------- | ---------- | ------------- | ------------- | --------- | ------------ |
| `feat(bulma-ui): …`                              | minor        | —             | —              | patch      | —             | —             | —         | —            |
| `fix(bulma-ui): …`                               | patch        | —             | —              | patch      | —             | —             | —         | —            |
| `perf/refactor/style(bulma-ui): …`               | patch        | —             | —              | patch      | —             | —             | —         | —            |
| `feat(create-bestax): …`                         | —            | minor         | —              | —          | —             | —             | —         | —            |
| `fix(bestax-migrate): …`                         | —            | —             | patch          | —          | —             | —             | —         | —            |
| `feat(bestax-mcp): …`                            | —            | —             | —              | minor      | —             | —             | —         | —            |
| `feat(eslint-plugin): …`                         | —            | —             | —              | —          | minor         | —             | —         | —            |
| `fix(bestax-charts): …`                          | —            | —             | —              | patch      | —             | patch         | —         | —            |
| `feat(bestax-ai): …`                             | —            | —             | —              | —          | —             | —             | minor     | —            |
| `fix(bestax-forms): …`                           | —            | —             | —              | —          | —             | —             | —         | patch        |
| `feat(bulma-ui): …` + `BREAKING CHANGE:` footer  | major        | —             | —              | patch      | —             | —             | —         | —            |
| `feat(bulma-ui)!: …`, with or without the footer | major        | —             | —              | patch      | —             | —             | —         | —            |
| `feat: …`, with no scope                         | —            | —             | —              | —          | —             | —             | —         | —            |
| git's `Revert "…"`                               | —            | —             | —              | —          | —             | —             | —         | —            |

A — means the commit cuts no release of that package. Whatever it changes in the package still
ships, with the package's next release.

Notes:

- **A breaking change is a `BREAKING CHANGE:` footer or a `!` before the colon**
  (`feat(bulma-ui)!: …`), and either cuts a major of the package the scope names, on any type.
  With a `!` and no footer, the subject is the breaking note. The angular preset reads only the
  plain header and the footer spelled with a space, so every config hands its analyzer and its
  notes generator the `parserOpts` in
  [`scripts/lib/release-parser.mjs`](./scripts/lib/release-parser.mjs), which read the `!` form
  too, and the `BREAKING-CHANGE:` footer Conventional Commits also allows.
- Commits of a scope-gated type (`feat`, `fix`, `perf`, `refactor`, `style`, `revert`) **must**
  carry a scope of `bulma-ui`, `docs`, `create-bestax`, `bestax-migrate`, `bestax-mcp`,
  `eslint-plugin`, `bestax-charts`, `bestax-ai`, or `bestax-forms`, enforced by commitlint
  ([`commitlint.config.js`](./commitlint.config.js)) via the husky `commit-msg` hook. An unscoped
  one releases nothing, so the hook is what stops a change landing without the release it was
  meant to cut.
- Each config holds the commits that name no package, which commit-analyzer would otherwise hand
  to its default rules, releasing **every** package at once: a git `Revert "…"` as a patch, an
  unscoped `feat:` (or `FEAT:`) as a minor, an unscoped breaking change as a major (#2484).
  Catch-alls at the top of its `releaseRules` release nothing for any breaking change, any revert
  and any releasing type, and the package's own rules below them still win, because the analyzer
  lets a later matching release replace an earlier `false`. They only work in that order.
  `scripts/release-rules.test.mjs` runs every package's rules through the analyzer, and fails on a
  commit that releases a package it doesn't name or loses a package its own bump.
- `revert` is scope-gated too, but **a revert cuts no release**, scoped or not, so plan rollbacks
  accordingly: what it undoes stays published until the package's next release. (A breaking footer
  on a scoped one still cuts its package's major, as it does on any type.) To actually publish a
  rollback, follow the revert with `fix(<scope>): …` (or commit the rollback as a `fix` directly).
  git's own `Revert "…"` form is the one commitlint's default ignore rules let through unexamined,
  and the catch-alls are what keep it from patch-releasing every package, so keep reverts in
  conventional, scoped form all the same.
- A commit scoped to `docs` never releases any package.

### bestax-mcp releases with the packages it documents

bestax-mcp ships an index of the library, the charts, the AI kit and the forms package,
and a new index only reaches npm when bestax-mcp releases. So every commit that releases bestax-bulma or bestax-charts releases
bestax-mcp too, in the same run, and the published index keeps up with them (#932, #2454). That
release is a patch whatever the package's own bump, a major included. The rules, the reasons for
them and what they do to bestax-mcp's changelog are in
[`bestax-mcp/release.config.js`](./bestax-mcp/release.config.js), and
`scripts/release-rules.test.mjs` holds them to bulma-ui's and bestax-charts'. A bestax-ai release
doesn't release bestax-mcp, so the AI kit's records reach npm with bestax-mcp's next release
(#2605). The same goes for a bestax-forms release and the forms package's records.

The job releases bestax-bulma and bestax-charts before it regenerates the index, so a failed
publish of either stops the job before bestax-mcp publishes an index that documents it. bestax-ai
releases after bestax-mcp, so a run that releases both publishes an index that documents the AI
kit's change before npm serves it, and a failed bestax-ai publish leaves it that way until the
next. bestax-forms releases after bestax-mcp too, with the same result. The index is stamped with
bestax-bulma's version only. For the charts, the AI kit and the forms it names each package and its
peers, rather than a release of theirs (`bestax-mcp/CLAUDE.md` has the reason).

## Tags & Changelogs

Each package tags and logs its own releases:

- `@allxsmith/bestax-bulma@X.Y.Z` tags, changelog at `bulma-ui/CHANGELOG.md`
- `create-bestax@X.Y.Z` tags, changelog at `create-bestax/CHANGELOG.md`
- `bestax-migrate@X.Y.Z` tags, changelog at `bestax-migrate/CHANGELOG.md`
- `bestax-mcp@X.Y.Z` tags, changelog at `bestax-mcp/CHANGELOG.md`
- `@allxsmith/eslint-plugin-bestax@X.Y.Z` tags, changelog at
  `eslint-plugin/CHANGELOG.md`
- `@allxsmith/bestax-charts@X.Y.Z` tags, changelog at `bestax-charts/CHANGELOG.md`
- `@allxsmith/bestax-ai@X.Y.Z` tags, changelog at `bestax-ai/CHANGELOG.md`
- `@allxsmith/bestax-forms@X.Y.Z` tags, changelog at `bestax-forms/CHANGELOG.md`

A release's notes, which its GitHub release and its changelog carry, list only the commits scoped to
that package, and bestax-mcp's also those scoped to `bulma-ui` and `bestax-charts`, which it releases
with (#2601). Entries written before then are as they were, so an older one can list other packages'
commits. A git `Revert "…"` names no package, so no package's notes list it, where a scoped
`revert(<scope>): …` is in its package's. `scripts/release-notes.test.mjs` holds each config's notes
to the scopes it releases on.

## Release Process

On merge to `main`, CI (`.github/workflows/ci.yml`) runs semantic-release in each package:

1. Each package analyzes the commits since **its own** last tag against its `releaseRules`.
2. If a release is due: version bump, `CHANGELOG.md` update, publish to npm (OIDC trusted
   publishing — no `NPM_TOKEN`), a signed `chore(release): X.Y.Z [skip ci]` commit, git tag,
   and GitHub release.
   - **Every package publishes with `pnpm publish`** (`@semantic-release/exec`), not
     `npm publish`. `@semantic-release/npm` stays in each chain with `npmPublish: false`
     purely for its `prepare` step, which writes the version the release commit carries.
     bestax-migrate moved first, because it keeps a `workspace:` devDependency and
     `npm publish` ships that protocol verbatim — which is how its 1.0.0 went out
     uninstallable (#412, #436); the other three followed once one real release had proved
     the OIDC handshake (#532). The publish command and the reasons behind each of its flags
     live in `scripts/lib/pnpm-publish.mjs`.
   - Note the ordering, because it decides what a failed publish costs: semantic-release runs
     **every** `prepare` step — including the release commit and tag — before **any** `publish`
     step. A publish that fails leaves the commit and tag behind, and that version is spent.
3. A push may release any subset of the packages. None bumps another, apart from bestax-mcp
   following bestax-bulma and bestax-charts.

For `bestax-mcp`, the GitHub release then triggers `.github/workflows/mcp-registry.yml`, which
lists that version in the official MCP Registry. The listing is metadata pointing at the npm
package, and the registry accepts it only once npm serves that version with its `mcpName`, so
a release whose npm publish failed gets no listing.

Five things about that publish step are load-bearing, and none of them fails loudly:

- **`--provenance` is required.** pnpm reads `publishConfig.registry` and `.access` but takes
  `provenance` from options only. `publishConfig.provenance` is deliberately absent from every
  manifest rather than left in place: it does nothing under pnpm, and the most likely reason
  anyone would delete the flag is reading `"provenance": true` in a package.json and concluding
  it is redundant. Drop the flag and #411's provenance quietly stops being produced.
- **`--embed-readme` is required.** pnpm defaults it to false where npm defaults it to true;
  without it the npmjs.com page loses its README.
- **There is deliberately no `--tag`.** Correct only while every release goes to `latest`,
  which holds because every package's `branches` is `['main']` so the channel is always null.
  Adding a maintenance or prerelease branch means deriving the dist-tag first, and that
  derivation is not naive — see `scripts/lib/pnpm-publish.mjs`. A test fails if `branches`
  changes, so the decision cannot be made silently.
- **The publish command redirects pnpm's output to stderr.** `@semantic-release/exec` parses
  stdout as the JSON release object; pnpm prints prose there. Without the redirect the parse
  fails and the "release is available on" comment posted to every linked issue and PR shows a
  bare tag instead of an npm link. The reasoning, including why the trailing `|| true` lives in
  the shell rather than the script, is in `scripts/lib/pnpm-publish.mjs`.
- **The auth pre-flight is weaker than it was.** `@semantic-release/npm` exchanged a real OIDC
  token during `verifyConditions`. With `npmPublish: false` that is off, so
  `scripts/verify-oidc-context.mjs` runs as the exec plugin's `verifyConditionsCmd` and checks
  only that an OIDC context exists; it does not prove npm will accept the token. Combined with
  the ordering above, a failed publish spends the version.

Outside CI, each package's `prepack` and `prepublishOnly` hooks run
`scripts/require-pnpm-publish.mjs`, which refuses packers it recognises as not being pnpm — so
a stray `npm publish` or `npm pack` exits with an explanation instead of shipping a manifest
nobody can install. It is a guard against the likely mistake, not a proof: `--ignore-scripts`
skips it, and a tarball packed elsewhere carries no guard with it.

`main` is ruleset-protected, so the release commit and tag are pushed by a dedicated
GitHub App that is the ruleset's only automation bypass — not by `github-actions[bot]`.
The commit is still GPG-signed with the maintainer's key, so it shows as **Verified**.

Preview locally without publishing: see "semantic-release dry-run" in
[`CONTRIBUTING.md`](./CONTRIBUTING.md).

`bestax-migrate`'s Codemod Registry package (`bestax-migrate/codemod/`) is not part of this
process. It pins one `bestax-migrate` release, which semantic-release does not move, so a
release leaves the registry serving the previous version until a `build(bestax-migrate)`
change moves the pin and a maintainer publishes it with `codemod-registry.yml`. The steps
are in [`CONTRIBUTING.md`](./CONTRIBUTING.md#codemod-registry-bestax-migrate).

## Example Scenarios

```bash
git commit -m "feat(bulma-ui): add new Modal variant"
# → bestax-bulma minor bump, bestax-mcp patch; create-bestax untouched

git commit -m "fix(create-bestax): correct template scaffolding issue"
# → create-bestax patch bump; bestax-bulma untouched

git commit -m "docs: update README"
# → no release

git commit -m "feat(bulma-ui): rename Theme props" -m "BREAKING CHANGE: bulmaVars renamed to vars"
# → bestax-bulma major bump, bestax-mcp patch

git commit -m "feat(create-bestax)!: require Node 22" -m "BREAKING CHANGE: Node 20 is not supported"
# → create-bestax major bump, as the `!` alone would give
```

## History

Versions 2.x and earlier used a synchronized scheme where both packages released together with
identical version numbers. That was removed — the per-scope `release: false` rules in each
config exist precisely so a `feat(bulma-ui)` commit no longer bumps `create-bestax`.
