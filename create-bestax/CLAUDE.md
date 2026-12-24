# create-bestax — the `npm create bestax` scaffolder

CLI that scaffolds a Vite app wired for `@allxsmith/bestax-bulma`. Agents and CI are
first-class consumers: **every prompt must have a flag equivalent**, and the non-interactive
path (`-y` + flags, no TTY) must never hang or regress (#192). So a question added later takes
its default without a TTY, as `--lint` and `--immediate` do: a run that answered every older
question by flag still finishes. `--immediate` never runs under `-y` or without a TTY unless it's
passed, so a scripted run never starts a dev server it can't stop.

The one question `-y` does not answer is whether to delete a non-empty target directory: only
`--overwrite` or a yes at the prompt does, and without either the run stops and changes nothing.
Neither empties the working directory or a folder holding it (#310). The project directory can
be a path (#1154), so that is judged where the path resolves, not by how it is spelled. `.`
alone scaffolds into the working directory, as create-vite takes it, and so only while it's
empty. A directory holding only `.git` counts as empty, as create-vite counts it.
Every flag is validated before anything on disk changes, and the directory is emptied only after
the last prompt, so a typo or a Ctrl+C never costs the user their files (#945).

## Architecture

- `src/index.ts` — bin entry (Node version check); `src/cli.ts` — the commander program.
  Every run goes through `runCLI`, which drops the `--` that pnpm and bun forward verbatim, so
  `<pm> create bestax my-app -- -t vite-ts` works under every package manager (#950)
- `src/prompts.ts` — interactive questions (each maps to a flag)
- `src/project-creator.ts` — writes the project: copies a template, injects options,
  installs skills, writes `CLAUDE.md`
- `src/constants.ts` — user-facing strings **and scaffolded-file templates** (e.g. the
  `CLAUDE_MD` template written into generated apps)
- `src/library-range.ts` — the `@allxsmith/bestax-bulma` range a scaffold gets (see
  Dependencies)
- `src/validators.ts`, `src/display.ts`, `src/file-system.ts` — support modules
- `src/run-command.ts` — runs `--immediate`'s install and dev server
- `templates/vite`, `templates/vite-ts` — the app templates. The `vite-compiler` and
  `vite-compiler-ts` templates copy them and turn the React Compiler on (`setupReactCompiler`).
  The Next.js templates (`templates/next`, `templates/next-ts`) are Next.js App Router
  skeletons with no starter page of their own: `copyTemplate` copies `src/App`, `src/App.css`
  and `src/index.css` in from `vite` or `vite-ts` (`Template.starter`) and applies
  `NEXT_STARTER_EDITS` (`'use client'`, Next.js for Vite, no Vite logo). Each edit must match, so
  a change to the Vite starter page that breaks one fails the scaffold, and `templates.test.ts`,
  rather than shipping a half-adapted page. `entryFile` names where a template loads its
  stylesheets and wraps the app: `src/main` for Vite, `src/app/layout` for Next.js, where the
  flavor, icon and provider steps write, the provider around everything in `<body>`. A Next.js
  app's title is its layout's `metadata.title`, Ionicons load through `next/script`, and its
  `launch.json` (`NEXT_LAUNCH_JSON`) runs `next dev --port 3000`, which fails rather than moving
  when the port is busy. `--lint eslint` writes create-next-app's `eslint-config-next` setup
  (`NEXT_ESLINT_*`). The About page stays a Server Component, which needs bestax-bulma's
  `'use client'` modules (#1355): a scaffold floored below the release that added them fails
  `next build`.
  The router templates (`react-router`, `react-router-ts` and `tanstack-router-ts`) copy them and
  lay the files in `templates/overlays/<router>/<vite|vite-ts>` over them (`setupRouter`): a navbar
  layout, the routes and a second page, with `App`, the starter page, as the home page. That step
  runs after the flavor, icon and provider steps, which edit `App` and the entry file as they do
  in the plain template, and then makes the entry file render the router where it rendered `App`.
  The files it adds use no helper prop, so a no-helpers flavor needs nothing from it, and
  `src/__tests__/templates.test.ts` holds them to that. `ROUTER_SETUPS` in `src/constants.ts`
  holds what each router adds: its dependency, floored at a release past the cooldown, any Node
  floor it needs, and its README and `CLAUDE.md` text. Move a router's floor with its major, and
  check its Node floor when you do. The TanStack Router navbar links through `createLink`
  (`NavbarLink`) rather than `as={Link}`, since `as` keeps the props but stops checking `to`
  against the routes.

  `--forms` (`setupForms`) is an option, not a template, so it works with every one of them. It
  copies `templates/overlays/forms/<vite|vite-ts>/src/ContactForm` into `src` and shows it on
  the starter page with two edits to `App`, each of which must match, as the Next.js edits must.
  It runs after the router step, and its file uses no helper prop, for the reason the router
  files don't. The question is newer than the others and its answer changes what's written, so
  it defaults to no at the prompt, under `-y` and without a TTY: a run that doesn't name it
  writes what it wrote before the flag existed. The two example files are the same code, and
  `templates.test.ts` holds them to that.

## Dependencies

`@allxsmith/bestax-bulma` is a declared runtime dependency (#644). The scaffolder is built for
the library and its manifest says so, the way bulma-ui declares `bulma` without importing it:
nothing in `src/` imports the library, and the e2e installs from the registry with
`--ignore-workspace`. It is spelled `workspace:^`, which `pnpm publish` rewrites to the release
current at pack time (bulma-ui releases first in the same job), and the sibling rule in
`check:conformance` allows it only because `SIBLING_RUNTIME_DEPS` declares this exact pair.
What a consumer sees: `npm create bestax` installs the library, `bulma`, and `react`/`react-dom`
alongside the CLI.

A scaffolded app depends on the library at that same range (#1240). `src/library-range.ts`
reads it from this manifest at run time, so a published CLI floors the app at the release it
was packed with, and a CLI run from a checkout resolves `workspace:^` from the library the
workspace links, the way `pnpm publish` would. The templates spell it `workspace:^` too, a
placeholder the scaffold always replaces: one that slipped through would fail the app's
install rather than quietly ask for an old floor, and `src/__tests__/templates.test.ts` holds
every template to it. When bulma-ui releases on its own, published CLIs keep their floor, and
the next create-bestax release moves it. The docs sandboxes set the library's range themselves.

`@allxsmith/bestax-forms` is a devDependency, spelled `workspace:^`, and that entry is where a
`--forms` scaffold's range comes from (`formsRange` in `src/library-range.ts`). `pnpm publish`
rewrites the protocol in devDependencies too, so a published CLI reads a plain caret on the forms
release its checkout held, and nobody running `npm create bestax` installs the package, since
the scaffolder never imports it. Being a devDependency, it needs no `SIBLING_RUNTIME_DEPS` row.
React Hook Form and zod are plain ranges in `FORMS_DEPENDENCIES` (`src/constants.ts`), each floored
at a release past the cooldown. `templates.test.ts` holds React Hook Form's inside the peer range
bestax-forms asks for, zod's on the major its examples use, and the library release a scaffold
gets inside bestax-forms' own peer range on it.

`react` and `react-dom` are declared dependencies too, with the library's peer ranges, though
nothing imports them either. npm installs a dependency's peers by itself, but Yarn 1 does not,
and without them `yarn create bestax` warned that the library's peers were unmet (#950). npm
installs the same packages either way. `src/__tests__/package-manifest.test.ts` fails when this
manifest leaves out a required peer of the installed library or gives one a range outside it, and
`check:conformance --only=peer-ranges` fails when a peer it declares carries anything but the
library's whole peer range, written the same way. Dependabot narrows these ranges when it bumps
react (#1012), so restore them on its PR; when the peer range itself moves, change them in a
`fix(create-bestax)` commit so the CLI releases with it.

## Sync rules (this package re-ships other parts of the repo)

- `pnpm build` and `prepack` run `scripts/sync-skills.mjs`, which copies **every directory
  under the repo-root `skills/` that holds a `SKILL.md`** into the package. The roster is read,
  not listed (#540): every skill bundles by construction, with no allowlist to join. Full
  provenance (#385 vs #540) and the slot for a future per-skill opt-out live in that script's
  header. If such an opt-out is ever exercised, the docs pages that assert bundling —
  today `docs/docs/skills/migrate.mdx` and `docs/docs/skills/intro.md` — must be corrected in
  the same change: no automated check reads those claims. What is _not_ derivable is the
  prose rosters, this package's `CLAUDE_MD` roster in `src/constants.ts` among them. The
  `skills-roster` conformance check holds every one of them to the directory in both directions;
  `SKILL_ROSTERS` in `scripts/check-conformance.mjs` is the authoritative list, and its failure
  names each file you missed. **Never edit the bundled copy** — change `skills/` at the repo
  root; the build re-syncs.
- **A correction to a skill's _content_ does not reach `npm create bestax` until this
  package itself releases.** `release.config.js` refuses every commit scoped to something
  else (`{ scope: '!(create-bestax)', release: false }`), and the bundled copy under
  `templates/skills` is a gitignored build artifact, so it carries no tracked diff that
  could trigger one. A fix landed as `fix(bestax-migrate)` therefore ships to that CLI's
  users and to the MCP server while scaffolded apps keep the old text until some unrelated
  create-bestax release comes along. When a `skills/` change corrects something users would otherwise
  keep receiving, land a `fix(create-bestax)` commit with it (#597).
- The `CLAUDE_MD` template in `constants.ts` is what every generated app tells its AI agents.
  When library conventions, skills, or the canonical docs entrypoint change (#203), check
  whether this template must change too.
- `src/telemetry-core.ts` is the shared consent/beacon kernel, duplicated
  byte-for-byte into `bestax-migrate/src/telemetry-core.ts` (standalone
  publishes, no bundler — so no workspace package). **Edit the copy here, then
  copy it over migrate's**; `check:conformance --only=telemetry-core` fails on
  any divergence. Tool-specific payload builders stay in each package's
  `src/telemetry.ts`, and the worker's allowlists must gain new enum values
  FIRST (`check:conformance --only=telemetry-allowlists`) or events are
  silently dropped at ingest.
- Templates pin the library's CSS import and icon setup — a change to bulma-ui's published
  exports or flavors (`bestax.css`, `versions/*.css`) may require a template update.
- `templates/vite` and `templates/vite-ts` follow the `react` and `react-ts` starters that
  `npm create vite@latest` writes, Oxlint and its `_oxlintrc.json` included, and `--lint eslint`
  follows what create-vite's `--eslint` writes in their place (the `ESLINT_*` constants in
  `src/constants.ts`), and the compiler templates what its `react-compiler` starters add (the
  `REACT_COMPILER_*` constants). `.github/workflows/create-vite-drift.yml` runs
  `scripts/check-create-vite-drift.mjs` each Monday and keeps an issue open while they differ
  from the create-vite release npm calls `latest` (`node scripts/check-create-vite-drift.mjs
--report` prints the same comparison). To catch up, scaffold both starters with and without
  `--eslint`, compare their tsconfigs, devDependencies, `vite.config` and `src/main` with the
  templates and the constants, and close the issue from the PR (#1049, #1304). Keep the `build`
  option `vite.config` has and create-vite's doesn't: it keeps Bulma's CSS ahead of the app's own
  in a build that splits (#3026), and `src/__tests__/templates.test.ts` runs a real build to hold
  it there. `templates/_base/vite.config.ts` is the same file, byte for byte. The App, its
  assets, the README and `_gitignore` differ on purpose, and the script doesn't compare them. TypeScript follows create-vite too: 7 under
  Oxlint, and 6 under ESLint, since typescript-eslint can't load 7 yet (#394). A file the
  catch-up adds or removes has to reach the docs sandboxes too, and
  `docs/scripts/sandbox.test.mjs` fails until the files the StackBlitz project copies, with the
  ones it names as left out, are exactly the template's. The CodeSandbox project is a Create
  React App layout with files of its own, so a new template file that matters there is a
  change to its builder, and no test holds it to the template.
- `templates/vite-ts` is also what the docs site's StackBlitz and CodeSandbox buttons build
  from (`docs/src/theme/CodeBlock/sandbox/`, read at docs build time). The builders edit
  `src/main.tsx` by string pattern, so `docs/scripts/sandbox.test.mjs` runs them against the
  real template and fails if the bestax stylesheet import or the `./App.tsx` import moves, or
  a file they copy is renamed. Both install TypeScript 6 (`SANDBOX_TYPESCRIPT`) in place of the
  template's 7: StackBlitz's WebContainers can't run 7's native `tsc`, and react-scripts loads
  the compiler API 7 doesn't ship.
- The scaffolder edits the starter `App` with string patterns, so `src/__tests__/templates.test.ts`
  runs every edit against the real templates. Under a `noHelpers` flavor each helper prop in
  the starter becomes a named class from `NO_HELPERS_STARTER_CLASSES` in `src/constants.ts`;
  a helper prop added to the starter needs a row there, and that test fails until it has one.
  The icon step runs after that swap and writes into the same `App`, so what it inserts can
  use no helper prop at all; the test scans the `App` both steps leave behind.
- An icon library's `packageVersion` follows the newest arm of bestax-bulma's peer range for
  it, not the newest release: on a 0.x package the caret holds the minor, so a pin past the
  peer range makes npm refuse the scaffold's install. The same test holds the two together.

## Testing

- Unit: `pnpm --filter create-bestax test` (Vitest).
- E2E: `pnpm --filter create-bestax test:e2e` (Playwright, `e2e/` — scaffolds real apps and
  boots them; see `e2e/README.md`).
- Manual smoke: build, then scaffold **outside the repo**
  (`node create-bestax/dist/index.js /tmp/app -t vite-ts -y`) — inside the workspace you'd
  need `--ignore-workspace`.

## Releases

Independent semantic-release keyed off the `create-bestax` commit scope
(`release.config.js`, tag `create-bestax@x.y.z`). It publishes with
`pnpm publish`, like every package here (#532) — the command, its flags, and the
ways that publish fails quietly are documented in `VERSIONING.md` and
`scripts/lib/pnpm-publish.mjs`.

Its `prepack` runs the guard and then `scripts/sync-skills.mjs`, so the skills
bundled into `templates/` are refreshed as part of packing rather than
committed. There is no `postpack` because nothing is swapped out, only copied
in — a local `pnpm pack` therefore leaves `templates/skills/` populated, which
is gitignored and expected.
