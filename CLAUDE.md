# bestax

React component library for **Bulma v1** in TypeScript. pnpm monorepo orchestrated by turbo:

- `bulma-ui/` — the library, published as `@allxsmith/bestax-bulma` (has its own CLAUDE.md)
- `docs/` — Docusaurus site → https://bestax.io (has its own CLAUDE.md)
- `create-bestax/` — the `npm create bestax` scaffolder (has its own CLAUDE.md)
- `bestax-migrate/` — the `bestax-migrate` codemod CLI, and in `codemod/` its Codemod Registry
  wrapper (has its own CLAUDE.md)
- `bestax-mcp/` — the `bestax-mcp` MCP server; its `data/` index is **generated**
  (has its own CLAUDE.md)
- `eslint-plugin/` — `@allxsmith/eslint-plugin-bestax`, lint rules for the library;
  its `src/generated/` metadata is **generated** (has its own CLAUDE.md)
- `bestax-charts/` — `@allxsmith/bestax-charts`, Recharts' charts drawn with Bulma's colors and a
  data table screen readers read (has its own CLAUDE.md)
- `bestax-ai/`: `@allxsmith/bestax-ai`, the AI interface kit (chat, streaming markdown, agent views)
  on bestax-bulma, with no runtime dependencies (has its own CLAUDE.md)
- `bestax-forms/`: `@allxsmith/bestax-forms`, React Hook Form bound to the form controls, validated
  with a Standard Schema validator such as zod (has its own CLAUDE.md)
- `skills/` — Agent Skills, a **shipped product** bundled into create-bestax (has its own CLAUDE.md)
- `templates/`: Bulma templates rebuilt with bestax, each a create-bestax project the docs
  Templates page lists, published to a mirror StackBlitz opens; **not** workspace packages (has
  its own CLAUDE.md, the porting guide)
- `plugin/`: the hand-written inputs of the `bestax` coding-agent plugin, which is **generated**
  into allxsmith/bestax-skills (see "The bestax plugin" below)
- `telemetry-worker/` — Cloudflare Worker ingesting the CLIs' opt-in telemetry
  (deployed from CI by `deploy-worker.yml` — a merged change under it ships to
  production immediately)
- `demos-worker/`: Cloudflare Worker serving the templates' demos, which Pages holds, at the
  subdomains of templates.bestax.io the gallery linked before, deployed the same way
- `figma-kit/`: the generator of the bestax Figma design system. It draws from the real components and is not a
  workspace package (its `README.md` is the guide)
- `eval/agent-loop/` — cold-start eval harness: does an unassisted agent build correctly when
  given one of our guidance channels (the skills, the MCP server, both)? Frozen rubric, its
  own README
- `.github/` — CI and AI-automation workflows, **human-authored only** (has its own CLAUDE.md,
  which is the security contract for anything in `workflows/`)
- `scripts/gen-component-catalog.mjs` — generates the skill component catalog (`pnpm gen:catalog`)
- `scripts/gen-mcp-index.mjs` — generates the MCP server's data index (`pnpm gen:mcp`)
- `scripts/gen-skills-rosters.mjs` — writes the skill install rosters from `skills/` (`pnpm gen:skills`)
- `scripts/gen-skills-repo.mjs`: writes the allxsmith/bestax-skills tree into a directory
  (`node scripts/gen-skills-repo.mjs <dir>`, in a checkout with full history)
- `scripts/gen-eslint-meta.mjs` — generates the ESLint plugin's component metadata
  (`pnpm gen:eslint-meta`)
- `scripts/template-coverage.mjs`: the templates' component coverage report, and the baseline the
  scripts suite holds the gallery to (`pnpm gen:template-coverage`)

## Toolchain

Node 22 locally (`.nvmrc`; CI runs Node 24) and `pnpm@11.9.0` (pinned via `packageManager`; run
`corepack enable` once). Install with `pnpm install --frozen-lockfile` for CI parity.

## Commands

```bash
pnpm all            # the pre-PR gate: build, typecheck, tests (once, with coverage), bundle:stats, conformance, the three staleness checks, lint, format:check, storybook build
pnpm test           # every package's suite (turbo), then test:scripts
pnpm test:scripts   # the root scripts/ suite, with coverage held to per-file floors (see below)
pnpm test:coverage  # coverage — thresholds live in each package's `vitest.config.ts` (see below); pnpm all and CI run package tests through it, so a package with no coverage tool aliases it to its `test`
pnpm lint           # eslint
pnpm typecheck      # tsc --noEmit (each package's build program)
pnpm typecheck:tests # tsc over bulma-ui's tests and stories, which `typecheck` excludes
pnpm format         # prettier --write (format:check to verify; covers md/mdx too)
pnpm gen:catalog    # regenerate the skills component catalog (CI fails if stale)
pnpm gen:mcp        # regenerate the MCP server's data index (CI fails if stale)
pnpm gen:skills     # regenerate the skill install rosters (conformance fails if stale)
pnpm gen:eslint-meta # regenerate the ESLint plugin's metadata (CI fails if stale)
pnpm gen:template-coverage # add what the templates now use to their coverage baseline (test:scripts fails if stale)
pnpm gen            # every generator (api docs, catalog, MCP index, skill rosters, eslint metadata, template coverage baseline)
pnpm docs           # Docusaurus dev server :3000
pnpm storybook      # Storybook dev server :6006
pnpm exec turbo run test --filter=@allxsmith/bestax-bulma   # scope any task to one package
```

- Run `pnpm format` before `pnpm lint`: lint includes prettier (`eslint-plugin-prettier`), so an
  unformatted tree fails lint while typecheck and tests pass, and `pnpm all` runs lint before
  `format:check` without formatting, so it fails there too. A multi-task `turbo run` buries the cause.
- `pnpm all` runs `bundle:stats` in a `turbo run` of its own, after the tests. It rebuilds
  `bulma-ui/dist`, which other packages' tests typecheck against, and nothing orders the two inside
  one run, so folding it back in brings back a flaky "is not a module" failure.

## Quality gates

Enforced by CI (`.github/workflows/ci.yml`):

- Coverage thresholds from each package's `vitest.config.ts`: **bulma-ui 99%** (all
  metrics); bestax-charts, bestax-ai and bestax-forms 95% (all metrics); every other published package 95%
  (78% branches). `docs` has none.
- The root `scripts/` suite has a coverage floor per file in `scripts/coverage-floors.json`,
  checked by `pnpm test:scripts` (which `pnpm test` and `pnpm all` run). Per file because a
  total hides a small script losing most of its coverage. A floor is where the file stood,
  less a small allowance on branches for run-to-run noise, not a target. A file below its
  floor fails, as does a loaded file with no row or a row no test loads. Floors are judged
  only on a green run, so without `bulma-ui/dist` the suites still fail on their own "build
  first" messages. `scripts/coverage-floors.mjs` has the rest, including when lowering a
  floor is the right fix.
- A stale generated artefact fails its own step: the skill catalog
  (`gen:catalog:check`), the MCP index (`gen:mcp:check`) and the ESLint
  plugin's metadata (`gen:eslint-meta:check`). The templates' coverage baseline
  (`scripts/template-coverage.json`, `pnpm gen:template-coverage`) fails in
  `pnpm test:scripts` instead, when it is stale or the gallery stops using a
  component it lists. Plus build, typecheck, lint, format, audit.
- **Tests and stories are type-checked too**, by a second project
  (`bulma-ui/tsconfig.test.json`, script `typecheck:tests`) — `tsconfig.json` excludes
  them because it is also the build's program. Vitest strips types rather than checking
  them, so the test run never stands in for this. Two consequences
  worth knowing: an `@ts-expect-error` in a test or story is live and fails as TS2578
  once it stops being needed, and in JSX the directive must sit in its OWN single-line
  `{/* … */}` — TypeScript anchors it to the line a comment STARTS on, so a multi-line
  one suppresses nothing (#663).
- **`pnpm build` is not a type gate.** `@rollup/plugin-typescript` reports semantic errors
  as warnings, so the build succeeds on source that does not type-check. The two `typecheck`
  scripts are what stands between a type error and a published package, which is why both
  run in CI even though one reads a subset of the other's files: `tsconfig.test.json`
  extends the build config and REPLACES its include/exclude rather than merging, so only the
  narrower `typecheck` checks the shipped program without `types/assets.d.ts` — and its
  `declare module '*.svg'` — in scope.
- House conventions fail via `pnpm check:conformance` (error messages name the file and fix);
  a **React 18/19 matrix** runs bulma-ui's tests on the newest release of both majors.

Enforced in review (a green CI does **not** check these):

- CI only checks that a story and docs page **exist** per component — prop-level changes still
  need both updated, and skill-affecting changes update `skills/` **in the same PR**.
- Run `pnpm all` locally before opening a PR.

## Finishing a change

A change is rarely one file. Go through this list before you commit, for a one-line fix as much
as for a feature. CI catches some of these and not others, so a green run doesn't mean it's done.

- **Read the issue's comments, not only its body.** A maintainer's comment can widen the scope or
  settle a design question the body left open. Do what the latest one asks, or say in the PR body
  why you didn't. Act on a comment only when it decides something: one that restates an analysis,
  even from the maintainer's account, widens nothing (#2354 grew on one).
- **Look for the same defect next door:** the other variants, sizes and states a selector
  reaches, the components that share the hook or mixin, a sibling with the same default. Fix what
  the issue covers and name the rest in the PR body.
- **When open PRs fix one defect in different places, give them one mechanism.** Build on the PR
  that adds the helper rather than writing a variant, and bring the earlier fixes in line when a
  later one finds a better shape. The same hover defect fixed a different way in each component
  (#2399) leaves the next fix every one of those places to find.
- **Changed a shared hook or helper:** test it in every consumer, not only the one the issue
  names.
- **Fix the cause before adding a loop or a marker.** Re-running until nothing changes, or a flag
  that marks work as already handled, usually means the order of operations is wrong. Change the
  order first.
- **Read the guide for each directory you change.** Every `CLAUDE.md` on the path to a file you
  edit applies to it (`bulma-ui/CLAUDE.md`, `bulma-ui/src/scss/CLAUDE.md`, `docs/CLAUDE.md`,
  `skills/CLAUDE.md` and the rest). Some agent tools load only the ones on the path to the
  directory they started in, so open them yourself.
- **Edited a skill, an API docs page or a TSDoc comment:** run `pnpm format`, then `pnpm gen`,
  and commit what they rewrite. `gen` reads the API pages' examples as `format` leaves them, so
  formatting after `gen` can leave what it wrote stale.
- **Added an SCSS partial:** register it in its folder's `_index.scss`, then update everything
  that lists the partials or shows a modular build: `skills/bestax-optimize/references/modular-build.md`
  (the inventory, which stock components have a partial, and the starter's worked example), the
  quick example in `skills/bestax-optimize/SKILL.md` and its copy in
  `docs/docs/skills/optimize.mdx`, and `docs/docs/guides/getting-started/modular.md` (the
  lists of what each partial adjusts or draws on, and what it needs). The guide's extras block
  is a short example that links the inventory, so a new partial doesn't join it. Only the
  inventory has a test.
- **Changed what a partial does,** for example it now applies outside forced colors: update how
  those same pages describe it.
- **Changed what a component does for accessibility** (a focus ring, forced colors, an `aria-*`
  attribute it sets): add or update the bullet in the Accessibility section of its API page. That
  section is written by hand, and nothing checks it.
- **Added a control:** it has an accessible name when every optional label is missing, and it is
  `aria-disabled` at its limits the way the controls beside it are.
- **Closed or opened a known accessibility gap:** update the rows it touches in
  `docs/docs/guides/accessibility/conformance-report.md`, in the same PR: the issue a row cites,
  its conformance level once no gap is left, and the report's date.
  `docs/scripts/conformance-report.test.mjs` holds the report's shape, not whether what it says
  is still true.
- **Declared a prop on a props interface,** even one it already inherits, to give it TSDoc: keep
  the inherited type (see TSDoc in `bulma-ui/CLAUDE.md`). If the component is a target of
  bestax-migrate's bulma-classes class map, classify the prop there (`ownProps` or
  `passThrough`), since its truth test holds the map to every prop a target declares.
- **Test the fix, not the code near it.** Assert the declaration or behavior that is the fix,
  revert the fix and watch the test fail, then put it back. For CSS, cover the class-prefixed
  build too.
- **Changed how something looks, or how it looks in a state:** show it in the PR with
  before-and-after screenshots. "Before" comes from main (bestax.io's Storybook or docs page) and
  "after" from the PR's preview deployment (or a local build of the branch when there is none),
  with the same story, args, theme and viewport. Cover the variations the change reaches (sizes,
  colors, light and dark, right to left, forced colors; phone, tablet and desktop widths for
  anything responsive) and each state it touches (hover, focus, open, a click, a drag), reached
  with the mouse and keyboard rather than by setting a class. Storybook's
  `iframe.html?id=<story>&args=size:small` reaches variations no story shows. Keep it short for
  the reviewer: tile each before beside its after, label them, use as few images as show the
  change, and name in one line the variations you checked that didn't change. Attach the images
  to the PR rather than committing them, and if you can't, say so.
- **Added something new to look at** (a component, a chart, a story, a docs example or a page):
  show it in the PR with "after" screenshots, since there is no "before". Take them from the
  PR's preview deployment, or a local build, in light and dark, at desktop and phone widths, and
  in the states a reader reaches first (a tooltip on hover, keyboard focus, an open menu). The
  rule above on keeping it short and attaching rather than committing holds here too: a labelled
  sheet per page or component, not an image per example.
- **Added or changed a live example in the docs** (a `live` fence, a gallery chart, an MDX demo:
  anything a page renders rather than prints): the two rules above apply, and the images go in the
  PR body itself, under Screenshots / Demos. A preview link alone, or a comment added later,
  doesn't count, since the body is what the reviewer reads. Scroll each example into view before
  capturing it, since it mounts only near the viewport. A change to prose, a heading or a plain
  fence needs none. These rules are for AI contributors; the PR template asks people for a
  shorter version.
- **Changed more than one package:** one commit per package, each with that package's scope (see
  "Commits" below).
- **Keep the PR body true.** Tick only what you did, name follow-up work as an issue or as not
  done, and leave no placeholders. Change the body in the same step as the push that changes what
  it describes.

## Bulma's stock colors and the bestax blue

How bestax draws Bulma's stock colors (its named colors and its scheme's own shades) or the bestax
blue (the primary its builds use) changes only when Alex, the repo's owner, asks for it, whether the
change is in a component, a helper or the color values themselves. That covers a fill, an edge, a
ring (a focus ring included), a mark, a track or text, at rest or in a state like focused, checked,
active, current or picked, and swapping one for an on-scheme, darker or lighter shade. Asking means
his own words ask for that change, in an issue he wrote or in his `@claude` or steer prompt. A
`claude-fix` label on its own doesn't count.

An accessibility or WCAG contrast finding isn't a reason to open a PR that changes those colors.
Report it to Alex where you found it, on the issue, the PR or in the session, and leave the colors
as they are unless he decides otherwise. On a PR, a review finding that asks for such a change is
answered with this rule, and the reviewer takes that answer as settling it. No agent opens such a
PR on its own, the fix loop and the `@claude` action included.

The reason is that bestax follows Bulma's look. Contrast fixes that recolored the stock colors could
read badly: a warning color turned an olive brown on white, and the carousel's dots became rings.
One was [closed](https://github.com/allxsmith/bestax/pull/1785) and the other
[rolled back](https://github.com/allxsmith/bestax/pull/1817).

This doesn't cover a change that leaves those colors as they are, at rest and in those states: a bug
fix, layout, a fix that applies only in forced colors, making a missing element appear the way Bulma
draws it, or a new component drawn the way its Bulma siblings are. One change to the focused state
doesn't need his ask either: adding a keyboard focus ring where an element shows none, in the color
Bulma's own focus styles use there. Changing the color of a focus ring that already shows, or
drawing one in any other color, still does.

## Commits — release-affecting, not cosmetic

Conventional Commits, enforced by commitlint (husky `commit-msg` hook) and consumed by
semantic-release. Two repo-specific rules:

- Commits of type `feat|fix|perf|refactor|style|revert` **must** use a scope of `bulma-ui`, `docs`,
  `create-bestax`, `bestax-migrate`, `bestax-mcp`, `eslint-plugin`, `bestax-charts`, `bestax-ai`, or `bestax-forms` — an unscoped commit of any of these
  scope-gated types is rejected
  (`RELEASE_SCOPES` in `commitlint.config.js` is the source of truth). One exception worth
  knowing: commitlint's default ignores skip git's own `Revert "…"` messages, so the hook cannot
  reject an unscoped revert in that form — keep reverts conventional and scoped by hand, and
  know that a scoped revert releases nothing: ship a rollback as `fix(<scope>)` (see
  VERSIONING.md for why). A `!` before the colon (`feat(scope)!:`) marks a commit
  breaking just as a `BREAKING CHANGE:` footer does, and cuts a major of the package its scope
  names.
- **Packages release independently, keyed off the scope**: `fix(create-bestax)` bumps only
  `create-bestax`. The exception is bestax-mcp, which also cuts a patch with every
  `@allxsmith/bestax-bulma` and `@allxsmith/bestax-charts` release because its index documents
  them (VERSIONING.md, "bestax-mcp releases with the packages it documents"). It documents
  `@allxsmith/bestax-ai` and `@allxsmith/bestax-forms` too, but a release of either doesn't patch
  it. The `releaseRules` in each
  package's `release.config.js` are the source of truth.
- **A change to two packages needs a commit for each,** with that package's scope. A release reads
  the scope of each commit, so a bestax-migrate change inside a `fix(bulma-ui)` commit releases
  only the library, and the published codemod never gets it.

```
feat(bulma-ui): add Collapse component   → minor release of bulma-ui, patch of bestax-mcp
fix(create-bestax): handle missing TTY   → patch release of create-bestax only
docs: fix typo in contributing guide     → no release; scope optional
```

Full versioning details (breaking-change footers, tag formats): `VERSIONING.md`.

**No breaking changes to `@allxsmith/bestax-bulma` until its next major.** A library change
that would need a `BREAKING CHANGE:` footer (or a `!` before the colon) doesn't ship: a removed
or renamed export, prop or
type, a narrowed type or peer range, a raised Node floor, or a default or behavior existing code
relies on. That includes what a value a caller passes means, and which CSS variable a selector
reads, since a theme that set the old one has to keep working. A fix may change what happens by
default where nothing could rely on the old result, but an explicit prop value keeps its meaning
(#1336). Its issue gets the `next-major` label and waits, so the library's breaking changes land
together in one major release rather than one at a time. Where an issue offers a breaking fix and
a compatible one, ship the compatible one and split the breaking option into its own `next-major`
issue. The other packages may take a major of their own when a change needs one: put the
`BREAKING CHANGE:` footer on that package's commit, and say so in the PR body.

## Dependencies are a deliberate act

`pnpm-workspace.yaml` (read its comments before touching deps) enforces supply-chain hardening:

- Install/postinstall scripts are **blocked by default** — new native deps need an `allowBuilds` entry.
- `minimumReleaseAge` cooldown: versions younger than 3 days won't install.
- **Every bypass carries an expiry.** Entries in `allowBuilds` (grants only — a `pkg: false`
  denial restates the default and is exempt), `overrides`, `minimumReleaseAgeExclude` and
  `auditConfig.ignoreGhsas` need `# bestax:review YYYY-MM-DD — why` (or `# bestax:permanent — why`
  for standing policy) in the comment above them. `check:conformance --only=bypass-expiry` fails
  on a missing annotation and again once a date arrives, so a temporary bypass can't silently
  become permanent (#391). A blocking audit gate plus the cooldown means a fresh advisory can red
  every open PR — CONTRIBUTING.md has the runbook.
- Isolated node linker: undeclared (phantom) dependencies fail — declare everything you import.
- **How a package publishes decides what its manifest may contain.** `npm publish` resolves
  no pack-time protocol at all, so a package published that way must not ship one — the
  tarball becomes uninstallable (#412). Every package here hands its publish step to
  `pnpm publish` instead (#436 for bestax-migrate, #532 for the rest), through the shared
  `scripts/lib/pnpm-publish.mjs`, which buys each a **narrow** exemption:
  `workspace:`/`catalog:` in **devDependencies** only. `jsr:` becomes an aliased
  `npm:@jsr/…` specifier and `link:`/`portal:`/`file:` are not rewritten at all, so each
  of those is a violation in **any** section, exemption or not. `workspace:`/`catalog:` are
  additionally a violation in a section consumers resolve, since pnpm resolving them does
  not stop every consumer being made to install the dependency. Which packages publish with pnpm
  is **declared** in `check:conformance` rather than inferred from their release config —
  inferring it meant parsing semantic-release's config format, which was wrong four times,
  and every miss granted the exemption. A workspace **sibling** in `dependencies` or
  `optionalDependencies` is separately a violation however the specifier is spelled (#537), and
  the only way through is a line in `SIBLING_RUNTIME_DEPS` — same declared shape — for a
  package that depends on a sibling at runtime on purpose (#644: the three CLIs and
  the ESLint plugin on `@allxsmith/bestax-bulma`, the way bulma-ui declares `bulma`); the test holds that declaration
  to the real manifests, so a removed dependency cannot leave a standing exemption.

## Other libraries: what ships is ours; copy elsewhere only with a license and a credit

Use AI and other libraries freely to work out what to build. A feature another library has is
fair game to build for bestax, with the behavior and the prop names its users expect, written the
way the bestax code beside it is written.

**What ships is written as bestax's own.** That's anything a package publishes, such as React
components, hooks, CSS, the CLIs, the MCP server, the ESLint plugin's rules and the skills. Copying code into it, even code whose license
would allow the copy, needs the maintainer's approval first. Ask in the issue or the PR, and wait
for a yes before the copy goes in. An AI agent asks rather than deciding this itself.

**What doesn't ship can copy what its license allows** (tests, stories, scripts, docs tooling),
credited where it's used:

- **Public domain or CC0** (the Mulberry32 generator some tests use, say): a comment above it
  that names the work, its author, its license and a link to where it came from.
- **Permissive licenses** (MIT, ISC, BSD, Apache-2.0): the same comment with the upstream's
  copyright line, and a line in `NOTICE`.
- **Anything else** (copyleft such as GPL or CC BY-SA, or no license at all): don't copy it. Its
  docs and how it behaves are fine to learn from.

An approved copy into what ships follows the same license rules and credit, and its notice is
published with the package when its license asks for that.

**Every copy is stated loudly, where a reviewer sees it:**

- The commit that adds it says in its message what it copies, from where, and under what license.
  For shipped code it also links the maintainer's approval.
- The PR's "Origin and references" section lists it. A copy into shipped code is also named at the
  top of the PR body, and recorded on the issue.

One hard line: don't open or reproduce the source of paid, commercial or unlicensed code (a Pro or
enterprise package, a paid theme or template, a source-available product). Its docs and how it
behaves are fine to use. An MIT repository can hold such packages, so when in doubt check the
license of the package itself.

In review, a copy without its credit, one missing from its commit message or the PR, or one in
shipped code without the maintainer's approval is a finding, and so is an empty "Origin and
references" section. A PR the fix loop opens leaves the boxes for who wrote the change and the
right to contribute to the maintainer, who ticks them before merging, so those two unticked are
not an empty section.

`check:conformance` (rule `provenance`) fails on the signs that need no judgment: license text, a
copyright notice that isn't bestax's, and a comment saying code is a port or an adaptation of a
source it recognizes. It recognizes a URL, a scoped package, an `owner/repo's` file and the
well-known libraries it lists. It is a backstop, not a proof: a port that names an unfamiliar
project, or says nothing, still needs review. A credit the rule flags, such as one that keeps the
upstream's copyright line, carries `bestax:provenance-ok: <reason>` in that same comment.

The ported templates under `templates/` and the docs content adapted from bulma.io predate this
rule and are larger than a snippet: each keeps its upstream's license, and `NOTICE` credits them.

## Workflow

PRs target `main`; direct pushes to `main` are not allowed — a repository ruleset enforces
this, and its only automation bypass is the GitHub App that pushes semantic-release's
`chore(release)` commit. Full contributor guide:
`CONTRIBUTING.md`; for a new component, `CONTRIBUTING-COMPONENTS.md` is the end-to-end
checklist. New components should stay within the Bulma spec — propose anything beyond it in
an issue first.

AI/LLM surfaces: the docs build publishes an LLM index (see `docs/CLAUDE.md`); the skills are a
shipped product (see `skills/CLAUDE.md`); the MCP server serves a generated index of both (see
`bestax-mcp/CLAUDE.md`). This file is also read by **CodeRabbit** (PR reviews)
and the **`@claude`** GitHub Action (project instructions), so keep it accurate.

**The templates mirror.** StackBlitz opens the ported templates from allxsmith/bestax-templates,
whose whole tree `.github/workflows/templates-publish.yml` generates with
`scripts/gen-templates-repo.mjs` on each change to `templates/` on `main`. Never edit
bestax-templates. CONTRIBUTING.md ("The bestax-templates repository") has the rest.

**The bestax plugin.** The `bestax` coding-agent plugin, the skills plus the MCP server, installs
from its own repository, allxsmith/bestax-skills, so an install does not clone this one.
`.github/workflows/skills-publish.yml` generates that repository's whole tree with
`scripts/gen-skills-repo.mjs`, from `skills/`, `plugin/` and bestax-mcp's `server.json`,
`package.json` and `data/skills.json`, each time one of them changes on `main` and after each
bestax-mcp release. Never edit bestax-skills. Change the source here and the workflow carries it
over once merged. The generator reuses the repo's readers rather than its own: the skill vetting
gate in `scripts/lib/skills.mjs`, the `server.json` reader in `scripts/mcp-registry-publish.mjs`,
and the region helpers in `scripts/lib/api-page.mjs`. Its header lists the rest.

- `plugin/manifest.json` holds the manifest fields. Its `plugin.version` is MAJOR.MINOR only.
  The generator appends a patch, the number of commits on `main` that touched the plugin's
  content (`CONTENT_PATHS`) plus `OUTPUT_FORMAT`, both in the generator, so the version in the
  Agent Plugins `plugin.json`, `.claude-plugin/plugin.json` and `.cursor-plugin/plugin.json`
  rises with each content commit and nobody bumps it by hand. A generator change that alters the published output raises
  `OUTPUT_FORMAT` in the same PR. Its tests pin a hash of the tree built from fixed inputs next
  to `OUTPUT_FORMAT`, so a change to the output for those inputs fails until the two are updated
  together, and a comment-only change passes. They see only the paths those inputs reach, so a
  new rendering path gets an input of its own. Bump the minor whenever a path leaves
  `CONTENT_PATHS`, since the count can then fall. The workflow's paths filter is
  `PUBLISH_PATHS`, the content plus the generator's code. Claude Code updates users only when
  the version changes, so a missed `OUTPUT_FORMAT` bump holds them back. The bestax-mcp pin is
  read from bestax-mcp's `package.json`, and the publish run refuses one npm does not serve
  (`--require-published`).
- `plugin/icon.png` is the plugin's icon, published as `.claude-plugin/icon.png` and named by
  `icon` in the Claude manifest. The generator refuses one that is not a complete PNG, square,
  512 to 2048 px a side and under 2 MB. Its header has the ImageMagick command that renders it
  from `docs/static/img/logo.svg`. Anthropic's directory takes the icon only the first time the
  plugin is saved or submitted, so a new one does not reach an existing listing.
- `plugin/logo.png` is the same logo on a white background, published as `assets/logo.png` and
  named by `logo` in `.cursor-plugin/plugin.json`, the manifest the Cursor Marketplace reviews.
  Cursor asks for a logo with a background plate, so the generator refuses one that is not a
  complete square PNG or that can hold a transparent pixel. The generator's header has its
  ImageMagick command too. That manifest takes its display name from `cursor.displayName` in
  `plugin/manifest.json`.
- `plugin/SECURITY.md` is copied as written to bestax-skills' `SECURITY.md`. That repository has
  its issues turned off, so the file gives the private reporting channels and links the monorepo's
  `SECURITY.md` for the rest. A change to how vulnerabilities are reported updates both.
- `gemini-extension.json` makes bestax-skills a Gemini CLI extension, with the same server launch
  as the Claude manifest. Gemini's extension gallery lists a repository that has this file and the
  `gemini-cli-extension` topic. A tree cannot carry a topic, so it is set by hand on bestax-skills.
- `plugin/README.md` becomes the repository's README, and it must say everything the plugin
  runs, sends or fetches. Its skill list and the server's launch command and environment
  variables are generated into its `bestax:generated` regions, from the skill index and
  `server.json`. The prose around them is hand-written: a change to what bestax-mcp does over
  the network, to its telemetry or to its dependencies updates it in the same PR.
- The generator fails on a tree that breaks a rule of Anthropic's plugin directory, and its tests
  run it on the real tree, so `pnpm test` catches a skill change that would.

## Distribution and listings

`docs/docs/guides/distribution.md` lists the registries, plugin marketplaces, directories and
curated lists we know carry Bestax, and marks which ones only change when a maintainer updates
them by hand. Third-party entries copy facts from this repo, and no check here can see them.

- Read its "What goes stale" section before a change that adds, renames or removes a skill,
  changes what `bestax-mcp` offers or how it starts, ships a new major, renames or moves a
  package or a bestax.io page, or changes an install command. Say in the PR which listings
  that section names need a manual update.
- Update the page in the same PR when a listing is added, accepted or removed, or when how one
  updates changes.

## AI development loop

**The fix loop.** Issues labeled `claude-fix` (requires triage+ access, verified live) are
implemented autonomously: Claude opens a PR labeled `ai-loop`, CodeRabbit + a Claude deep
review comment on it, and `claude-pr-loop.yml` drives fix/verify rounds (cap 4) until CI is
green and every AI review thread is resolved.

- **Labels:** `ai-loop` (in the loop), `needs-human-review` (converged or contested — owner
  reviews and squash-merges manually; the loop never merges), `ai-loop-paused` (cap/guard
  hit). AI-assisted PRs (bestaxbot author or the Claude Code attribution footer) also get
  an auto-applied `claude-assisted` provenance label. Outside the loop, `review-converged`
  marks a `deep-review` PR based on the default branch whose newest deep-review summary is
  pinned to the head commit with nothing left open, with every review thread resolved and
  every check green. Every deep-review finding, advisory included, is a review thread. A
  verify pass reviews no commits, so the PR also needs a fresh deep review of the head commit
  with no findings, or a fresh review whose findings later verify passes resolved, as fixed or
  as a refutation the reviewer accepted, with the pass that resolved the last of them pinned
  to the head commit. A stacked PR gets no CI run, so it is out of scope.
  `review-converged.yml` adds it and removes it while the PR keeps `deep-review`, not
  `ai-loop`, and the default branch as its base. `scripts/review-converged.mjs` holds the
  full definition, and an `ai-loop` PR never gets it.
- **Deep review on demand:** a triage+ user can apply the opt-in `deep-review` label to any
  same-repo PR to run the Claude deep review on it. Never a fork: the job gate requires the
  head repository to be this one, so labelling a fork PR is a no-op: the job
  reports skipped and no review appears. That gate also requires the loop switch to be on,
  so a label does nothing while it is off either — see the kill switches below. `claude-review.yml` fires on
  `pull_request: [opened, labeled]` — deliberately not on `synchronize`, to stop
  reviewer/fixer ping-pong — so pushing a commit starts no review, and neither does a
  comment. Re-applying a label that is **already
  present** emits no `labeled` event either, so a re-run needs the label removed and added
  back, not just added. A loop driven by pushes and steer comments alone stalls silently and
  looks exactly like a review that is merely slow.
  Re-applying the label settles that review's own open threads and raises nothing new — it
  does not review the commits pushed since, unless the steer the run reads is a fresh one: a
  steer comment whose first word after `deep-review:` is `fresh` as a word of its own (not
  `fresh,`) makes the run a full review of the current code instead, and keeps doing so on
  later toggles while it is the steer the run reads. A steer selects the MODE of a run the
  label toggle starts and does not start one; which steer a run reads, and how to get a verify pass back, are in the focus step of
  `claude-review.yml`.
  A `deep-review:`-prefixed PR comment from a triage+ user pre-steers the focus. Its output
  lands as a PR review from `claude` marked `<!-- claude-deep-review -->`; it reviewed the
  code checked out when its workflow started, which a racing push may have superseded — so
  look for that review comment (not the current head's checks) and verify its findings
  against current code. **Today a PR whose copy of `claude-review.yml` differs from the default
  branch's is not deep-reviewed:** the run logs `Skipping action due to workflow validation` and
  posts nothing while the job still goes green — so check for the review comment, never the job's
  conclusion. Read that condition as written, because the narrower version ("a PR that _modifies_
  `claude-review.yml`") is what this line said until it bit. The workflow runs from the **PR
  head's** copy, so what matters is only whether that copy still matches the default branch —
  never the branch's age, and never whether the PR touched the file. An old branch that has since
  merged or rebased the current version is fine; a branch opened five minutes ago off a stale
  base is not. #578's flip changed the file, so every PR still carrying the pre-flip copy
  inherited a skipped review; #605 reproduced it (`"egress_policy":"audit"` read from the branch's
  own retained copy, session skipped) and merging `main` in fixed it. Expect this after any edit
  to `claude-review.yml`, and confirm the head's copy matches before trusting a green
  deep-review job. That is a
  consequence of configuration rather than a property of the action: the validation lives on
  the OIDC to app-token exchange, and `setupGitHubToken()` returns before reaching it whenever
  a `github_token` input is supplied — the same early return `ai-triage.yml` already documents
  for #312. `claude-review.yml` and `claude.yml` are where this bites in practice, but they are
  not the only jobs that omit the input: `claude-pr-loop.yml`'s `verify` omits one too. Its
  usual triggers (`workflow_run` / `workflow_dispatch` / `schedule`) are not PR contexts, so the
  validation path is not reached on them — but that workflow also fires on
  `pull_request_review`, and its gate can select `verify` on that event, so a PR modifying
  `claude-pr-loop.yml` can hit the same silent skip on the review-triggered path. Treat
  "omits `github_token` **and** can run in a PR context" as the test, not the workflow name.
  Supplying `GITHUB_TOKEN` would
  restore the review, at the cost of moving the posting identity away from `claude`, which the
  loop's gate and the `<!-- claude-deep-review -->` convention rely on. Weigh that before
  changing it.
- **Reviewer mechanics:** CodeRabbit reviews incrementally and rate-limits on OSS. After it
  posts "review limit reached" it will not retry on its own; once the window resets, push a
  commit or comment `@coderabbitai review`. Copilot also auto-reviews PRs and re-reviews on
  push.
- **State comment:** the `<!-- ai-loop-state … -->` PR comment is machine-managed — never
  reformat its first line.
- **Refusals:** the loop refuses PRs that touch `.github/**` or the
  vitest/commitlint/release/pnpm-workspace configs — workflow changes are human-authored, and
  `.github/CLAUDE.md` states the rules they must hold to (allowlists are a confinement
  boundary and never widen casually; action SHAs stay on the repo-wide pin; anything that
  spends model usage gates on `== 'on'`).

**Kill switches and variables.** Remove `ai-loop` (per PR) or set repo variable
`AI_LOOP_ENABLED=false` (whole system). Every repository variable that steers this
automation is tabulated in the ai-development docs guide, including which ones require an
exact value. Everything that spends model usage is explicit opt-in —
`AI_LOOP_ENABLED=true`, `AI_SCAN_MODE=on` (or `y`), `AI_LOOP_COPILOT=true` — so unset,
empty, `off` or a typo all mean off, and deleting a variable never enables anything.
`AI_TRIAGE_MODE` is the exception: its label path is `!= 'off'`, so unset still allows
label-triggered triage.

**Triage.** `ai-triage` runs a one-shot sonnet triage session that searches for related
issues/duplicates and reports them as a structured payload; the session itself posts nothing
(#457). `scripts/render-triage-comment.mjs` renders the comment deterministically
from that payload in the session's own job, and a separate job — holding the PAT and
running no model — publishes it as bestaxbot. Triage is
automatic on new issues/PRs when `AI_TRIAGE_MODE=auto` (outside authors
capped at `AI_TRIAGE_DAILY_LIMIT`/day via a counter comment on issue #290; items opened by
triage+ collaborators are uncapped), or on demand via the label (triage+ only,
budget-exempt; auto-removed after the run). Fork PRs are never triaged (same-repo
`pull_request` only — never `pull_request_target`; see #312). Flagged duplicates may be
auto-closed after 14 days per `AI_TRIAGE_AUTOCLOSE` (see the ai-development docs guide).

**Repro drafts.** A triage+ user can apply `claude-repro` to an issue: Claude drafts a
reproduction test (author-only — never executed by CI) that github-actions[bot] posts for a
human to run; the pipeline holds no PAT and no job co-locates the model token with code
execution.

**Security scan.** `ai-scan.yml` read-only-scans new issues/PRs for malicious code, prompt
injection, and social engineering, applying `needs-security-review` (fail-closed; controls
`AI_SCAN_MODE`, `AI_SCAN_DAILY_LIMIT`). A clean verdict is advisory (it only covers the
text as it was at open time), but the flag itself **gates every entry point this repo
controls** — `claude-repro`, `claude-fix`, `@claude` and `@bestaxbot` all refuse a flagged
item until a maintainer removes the label. If `@claude` seems to ignore a mention, check
for that label first.

**Stale automation.** PRs go `stale` at 14 days and close 7 days later — except
Claude-assisted PRs (`claude-assisted` label or bestaxbot author), which skip that sweep
and instead close after 90 days of inactivity; `neverstale` exempts a PR from both layers.
