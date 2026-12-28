# Security Policy

## Supported Versions

Security fixes land on the **latest release line only** — currently
`@allxsmith/bestax-bulma` 5.x, `create-bestax` 4.x, `bestax-migrate` 2.x,
`bestax-mcp` 1.x, `@allxsmith/eslint-plugin-bestax` 1.x,
`@allxsmith/bestax-charts` 1.x, `@allxsmith/bestax-ai` 1.x and
`@allxsmith/bestax-forms` 1.x. Those release automatically from `main`
(semantic-release), so the latest published version is always the patched one.
Older majors may still work but receive no security updates; please upgrade.

| Package                           | Supported    | Unsupported |
| --------------------------------- | ------------ | ----------- |
| `@allxsmith/bestax-bulma`         | 5.x (latest) | < 5.0       |
| `create-bestax`                   | 4.x (latest) | < 4.0       |
| `bestax-migrate`                  | 2.x (latest) | < 2.0       |
| `bestax-mcp`                      | 1.x (latest) | —           |
| `@allxsmith/eslint-plugin-bestax` | 1.x (latest) | < 1.0       |
| `@allxsmith/bestax-charts`        | 1.x (latest) | —           |
| `@allxsmith/bestax-ai`            | 1.x (latest) | —           |
| `@allxsmith/bestax-forms`         | 1.x (latest) | —           |

## What You Can Expect from bestax

This is what each package does and doesn't do that matters to the security of
the app or machine you use it in. The argument for why these hold, with the
threat model, the trust boundaries and the weaknesses we guard against, is the
[security assurance case](https://bestax.io/docs/guides/security-assurance).

### The Component Libraries

`@allxsmith/bestax-bulma`, `@allxsmith/bestax-charts`,
`@allxsmith/bestax-ai` and `@allxsmith/bestax-forms` are React components. They
render what you pass them as React elements, so text you pass is escaped by
React like any other JSX text.

- **No network requests, and one thing stored.** Their source makes no `fetch`
  or other request, and reads and writes no cookies, `sessionStorage` or
  IndexedDB, and no `localStorage` except one key, only when you use
  `useColorMode` or the `ColorModeToggle` and `ColorModeSwitch` built on it: a
  visitor's color scheme choice, `light`, `dark` or `system`, under `theme` or
  the `storageKey` you set, once they pick one. The script from
  `getColorModeScript` reads that key and stores nothing. An image they render loads from
  the address you give it, as the same element in your own JSX would.
- **No HTML from strings, and no code from strings.** Their source never sets
  `dangerouslySetInnerHTML` or `innerHTML`, and never calls `eval` or
  `new Function`. Components forward the DOM props you give them, so a
  `dangerouslySetInnerHTML` you pass yourself goes on to React, as it would
  on a plain `<div>`.
- **URLs pass through unchanged.** An `href` or `src` you pass is rendered as
  you wrote it, and nothing checks its scheme. If a URL can come from a user or
  a model, validate it before you pass it in. bestax-ai's `Markdown`, below, is
  the exception.
- **The clipboard is written only when asked.** `useClipboard`, and the
  `CopyButton` and `CodeBlock` copy buttons built on it, write text to the
  clipboard when `copy` is called, which the buttons do on a click. It uses the
  Clipboard API and falls back to the browser's `copy` command where that's
  missing or refused.
- **CSV export keeps formulas inert.** `useDataTable`'s `toCSV` puts a `'` in
  front of a field that a spreadsheet would read as the start of a formula
  (`=`, `+`, `-`, `@`, a tab or a carriage return), unless it's a plain number.

### bestax-ai's `Markdown`

`Markdown` treats its `content`, typically a model's reply, as untrusted, since
a prompt injection can put anything in a reply.

- **Raw HTML renders as text.** `<script>`, `<img onerror>` and the rest show as
  the characters they were written as. A bare `<br>` is the one tag it honors,
  as a line break.
- **Link schemes are checked** after the browser's URL parser reads the
  address. Links may use `http`, `https` and `mailto` unless you set
  `allowedProtocols`, and `javascript`, `vbscript`, `data`, `file` and `blob`
  are refused whatever that list says.
- **Relative addresses are dropped** unless your `allowUrl` admits them, and
  `allowUrl` can narrow absolute ones too. A refused link renders as its text.
- **Images don't load unless you set `showImages`.** Without it, an image is a
  link to its address. With it, only `https` images load, with
  `referrerPolicy="no-referrer"`.
- **Every link gets `rel="noopener noreferrer"`,** passed to your own `a`
  component as well if you give one through `components`.
- **Headings get no ids,** so a reply can't take an id your page uses.

The [Security section of its API page](https://bestax.io/docs/api/ai/markdown#security)
has the details.

### create-bestax

- **It writes the new project into the directory you name,** from templates
  inside the package. It empties a directory that isn't empty only with
  `--overwrite` or a yes at the prompt, which `-y` never gives, and never empties
  the working directory or a folder that holds it. Every flag is checked before
  anything on disk changes.
- **`--immediate` runs `<pm> install`, then `<pm> run dev`,** in the new
  project, where `<pm>` is npm, pnpm, yarn or bun, whichever ran the CLI, or npm
  when it can't tell. Nothing you type reaches that command line: the project
  path is the working directory it runs in, not part of the command. It runs
  only when you pass `--immediate` or say yes at its prompt, so a run under `-y`
  or without a terminal never starts it unasked. Those commands do what they do
  when you run them yourself.
- **With Ionicons chosen,** the generated page loads the Ionicons loader from
  unpkg, pinned to one version. It carries no integrity hash, because the loader
  imports a file per icon that a hash on the loader wouldn't cover.
- **Apart from what `--immediate`'s install fetches, its only network request
  is the opt-in telemetry event** (see Telemetry, below).

### bestax-migrate

- **It rewrites files in place:** the source files it finds under the paths you
  name, skipping folders such as `node_modules` and `.git`, and the nearest
  `package.json` at or above each path unless you pass `--no-deps`. It never
  runs an install. Run it on a clean git tree, so the diff shows every change.
- **`--dry` writes none of those files.** It reports what would change.
- **An HTML page becomes a new module beside it** (the `bulma-classes` source).
  The page is left as it was, and the module is never written over a file that's
  already there.
- **It reads a page's local stylesheet or script as text, and never runs a
  page's scripts.** A path whose `../` leaves the page's folder isn't opened,
  and neither is a percent-encoded one that decodes to a path from the root,
  on another drive or on a network share. The check reads the path as written,
  so a symbolic link inside the folder is followed, even to a file outside it.
- **It starts no processes, and its only network request is the opt-in
  telemetry event.**

### bestax-mcp

- **A local MCP server over stdio.** Everything it serves comes from an index
  that ships inside the package, and its tools are marked read-only. It writes
  no files, opens no network connections and sends no telemetry.
- **It reads one value from your project:** the installed
  `@allxsmith/bestax-bulma` version, from the `node_modules` folders from the
  working directory (or `BESTAX_MCP_PROJECT_DIR`) up, to warn when its index
  documents a different release. That version is quoted back into a model's context, so
  anything that isn't a plain version string is ignored.
  `BESTAX_MCP_NO_VERSION_CHECK=1` turns the lookup off.

### The ESLint Plugin

`@allxsmith/eslint-plugin-bestax` reads the code ESLint hands it and reports
on it. Its code opens no files, makes no network requests and starts no
processes. Some rules offer fixes, which change your files only when you run
ESLint with `--fix`.

### Telemetry

`create-bestax` and `bestax-migrate` can send one anonymous event per run, and
only after you opt in. No other package sends telemetry. Everything about it,
including what is sent and how to turn it off, is on the
[telemetry page](https://bestax.io/docs/guides/telemetry).

### What bestax Doesn't Do

- **No cryptography.** Nothing here hashes, encrypts, signs or generates
  secrets at runtime.
- **No authentication or authorization.** A `PasswordInput` or a sign-in form
  built from these components is presentation. Checking who someone is, and
  what they may do, is your app's job.
- **No checking on your server.** A schema or rule you give bestax-forms checks
  values in the browser, where anyone can get past it. Check again on your
  server before you trust what a form sent.
- **No sanitizing of HTML or URLs you pass in.** The component libraries render
  your props as given. The one check is `Markdown`'s, on the addresses in the
  markdown it renders.

## Supply-Chain Security

Measures active in this repository and its release pipeline:

- **Install scripts blocked by default** — pnpm refuses dependency
  install/postinstall scripts unless explicitly allow-listed
  (`allowBuilds` in `pnpm-workspace.yaml`).
- **Dependency cooldown** — by default, versions published less than 3 days
  ago won't install (`minimumReleaseAge`), defending against just-published
  malicious releases. Exceptions are listed in `minimumReleaseAgeExclude` and
  are the deliberate minority: `prettier` is excluded (and pinned) so
  formatting stays deterministic and is never shipped to users, and an
  individual package may be excluded temporarily to pull an urgent security
  patch in ahead of the cooldown. Every such bypass — here, in `overrides`, and
  in `auditConfig.ignoreGhsas` — carries a `# bestax:review <date>` marker in
  the comment above it stating why, and CI fails once that date arrives
  (`check:conformance --only=bypass-expiry`), so a temporary exception cannot
  quietly become permanent. The date is a review-by, not a removal deadline:
  it forces the question, and the answer may be to extend it with a reason.
  Standing policy that is not debt, like the `prettier` pin, is marked
  `# bestax:permanent` instead.
- **Isolated `node_modules`** — pnpm's isolated linker prevents phantom
  (undeclared) dependencies from being imported.
- **Frozen lockfile in CI** — builds and releases install with
  `pnpm install --frozen-lockfile`, so what ships is exactly what the
  reviewed lockfile resolves. (The React 18/19 compatibility matrix is the
  one deliberate exception: it re-resolves to pin the requested React major
  for testing, and never publishes.)
- **npm provenance** — every release now carries a signed attestation linking
  the tarball to the exact commit and CI run that built it (versions older than
  the currently supported lines predate it). Releases come from CI
  and nowhere else, which is what backs that claim. No package carries a
  `publishConfig.provenance` — having one would imply the flag was redundant,
  and dropping the flag is the quiet way to lose attestations entirely. The
  `prepack`/`prepublishOnly` guards refuse packers they recognise as not being
  pnpm. They cannot see CLI flags at all, so they do not refuse a hand-run
  `pnpm publish` that omits `--provenance`; the `prepublishOnly` hook prints an
  unconditional reminder on every non-CI hand publish — including one that
  passes the flags correctly — and only outside CI, so that inspecting a
  tarball with `pnpm pack` stays quiet. Why it works that way is in
  [`VERSIONING.md`](./VERSIONING.md#release-process).
- **Provenance on GitHub releases.** A package's GitHub release carries its
  npm provenance as `<package>-<version>.intoto.jsonl`, for tools such as
  OpenSSF Scorecard that read release assets rather than the registry.
  `.github/workflows/supply-chain.yml` attaches it only after checking that
  the attestation says this repository built that tarball, so a release whose
  check failed has none. The file is the attestation's DSSE envelope. The
  certificate its signature verifies against stays in the bundle npm serves,
  so `npm audit signatures` is still the way to verify it.
- **Licence text comes from the workspace root** — no package carries its own
  `LICENSE` file, and `pnpm publish` copies the root one into every tarball.
  npm did not, so releases before #532 shipped none. It is the right file
  today because every package is MIT, but a package published under different
  terms would need its own `LICENSE` rather than inheriting this one.
- **OIDC trusted publishing** — releases authenticate to npm with
  short-lived OIDC tokens minted per run; there is no long-lived `NPM_TOKEN`
  to steal.
- **MCP Registry listing.** Each `bestax-mcp` release's listing, as
  `io.github.allxsmith/bestax-mcp`, is published to the official MCP Registry
  by `.github/workflows/mcp-registry.yml` with a short-lived GitHub OIDC
  token, so there is no registry secret either. That workflow is kept
  apart from the release job on purpose: npm's trusted publisher names
  `ci.yml`, so npm refuses any token this one mints. The `mcp-publisher`
  binary it runs is pinned to one release and checked against a SHA-256
  committed in the workflow.
- **SHA-pinned GitHub Actions** — every third-party action is pinned to a
  full commit SHA, not a movable tag.
- **Codemod Registry listing.** `bestax-migrate` is also published to the
  Codemod Registry, as a wrapper that runs one pinned, provenance-signed npm
  release of the CLI. A maintainer publishes it by hand with
  `.github/workflows/codemod-registry.yml`. Its validation job holds no
  secret and cannot mint OIDC tokens; only the publish job, which runs in an
  environment that needs the maintainer's approval, can. That workflow is
  kept apart from the release job on purpose: npm's trusted publisher names
  `ci.yml`, so npm refuses any token this one mints. The `codemod` CLI it
  runs is installed with `npm ci` from a committed lockfile, so every
  package in its tree is fixed to one version and integrity hash, with
  lifecycle scripts off, then checked with `npm audit signatures`, and each
  job runs under harden-runner's egress block, which admits the job's own
  allowlist and more besides (see
  [`.github/CLAUDE.md`](./.github/CLAUDE.md#what-the-agent-allows-beyond-the-list)). Publishing
  authenticates with an API key only until a Trusted Publisher replaces it
  with short-lived GitHub OIDC tokens.
- **The bestax plugin repository.** The `bestax` coding-agent plugin installs
  from [allxsmith/bestax-skills](https://github.com/allxsmith/bestax-skills),
  which `.github/workflows/skills-publish.yml` generates from this
  repository's `main` and pushes. Nobody edits it by hand. The generator
  publishes only files git tracks, refuses symbolic links, and checks the
  tree against Anthropic's plugin directory rules first. The workflow
  pushes with an SSH deploy key that can write to that one repository. The
  key is a secret of an environment that admits `main` only. A job with no
  secret runs the generator from `main` and hands the tree on as an archive.
  The key's job checks out nothing and runs no repository code. It checks
  that the archive holds only regular files and directories inside the
  tree, then pushes it with git and ssh, and only its push step sees the
  key. ssh accepts only GitHub's published host keys, pinned in the
  workflow. The plugin starts
  `bestax-mcp` through `npx` pinned to one exact version, the latest
  release, never a range.
- **The templates mirror repository.** The ported Bulma templates open in
  StackBlitz from
  [allxsmith/bestax-templates](https://github.com/allxsmith/bestax-templates),
  which `.github/workflows/templates-publish.yml` generates from this
  repository's `main` and pushes the way the plugin repository above is
  pushed. Nobody edits it by hand. The generator publishes only files git
  tracks and refuses symbolic links, and the deploy key can write to that
  one repository, is a secret of an environment that admits `main` only,
  and is used by a job that checks out nothing and runs no repository code.
- **Socket.dev** — the Socket GitHub App reviews every pull request for
  malware, install scripts, obfuscated code, and privilege escalation in
  dependency changes, and posts two checks on every pull request. Its policy
  is managed in the Socket dashboard rather than in this repository, so it has
  no config file here.
- **CodeQL** — GitHub code scanning runs on JavaScript/TypeScript and the
  workflow files themselves. It uses GitHub's _default setup_, so there is no
  `codeql.yml` in `.github/workflows/`.
- **OpenSSF Scorecard** — `.github/workflows/scorecard.yml` scores this
  repository's supply-chain posture weekly and publishes the result publicly.
- **OpenSSF Best Practices** — bestax holds the OpenSSF (formerly CII) Best
  Practices badge at the **passing** level
  ([project 14361](https://www.bestpractices.dev/projects/14361)). The
  questionnaire covers the documented contribution process, vulnerability
  reporting, automated testing, static analysis, secure delivery, and release
  practice; each answer is public and cites the evidence in this repository.
  Where Scorecard measures repository mechanics, this covers process.
- **Dependency review** — a workflow blocks PRs that introduce dependencies
  with known advisories.
- **Dependabot** — weekly, grouped dependency update PRs.
- **Protected `main`** — unsigned commits, force pushes, and branch deletion
  are rejected. Merges require green CI (`Build and Test`, the React 18/19
  compatibility matrix, and `Dependency Review`) plus an approving review.
  These rules live in a repository ruleset. It has exactly one automation
  bypass: a GitHub App that carries out the release. Its token pushes
  semantic-release's `chore(release)` commit, which is signed, and its tag (a
  lightweight tag, with no signature of its own) — the only writes that bypass
  the ruleset — and is also what `@semantic-release/github`
  authenticates with to create the GitHub Release and to comment on and label
  the issues and pull requests a release closes. Its permissions are therefore
  `contents`, `issues` and `pull-requests` write, scoped to this repository
  alone. The token expires after an hour and is minted only after the install
  and build steps have run, so repo-owned build code can never reach it.
- **Layered automated review** — every PR is reviewed by CodeRabbit and by an
  independent adversarial Claude review that deliberately runs a different
  model from the one used to write AI-authored changes. AI agents working in
  this repository are barred from modifying the workflows, release
  configuration, or supply-chain settings that gate them.
- **Inbound security triage** — new issues and pull requests are assessed by a
  read-only AI session for three things: code crafted to harm whoever runs it,
  prompt injection aimed at this repository's own automation, and social
  engineering. Anything not positively clean is labeled `needs-security-review`,
  which `claude-fix`, `claude-repro`, `@claude` and `@bestaxbot` refuse until a
  maintainer clears it.
  Three properties make it worth trusting: it **fails closed** (a crashed or
  unparsable scan flags rather than passes), the session holds **no write tools,
  no PAT, and no write-scoped token** so an injected scan cannot post to or
  otherwise write to this repository — the labeling runs in a separate job,
  with its own credentials, that the session never executes in — and its
  reasoning is never published, only a coarse category, so a flag cannot be
  used as an oracle for tuning an evasion. A clean verdict covers the text as it stood when the item
  opened, not edits made afterwards.

Consumers can verify provenance themselves: the npm package pages show the
attestation ("Provenance" section), and — in projects installed with the npm
CLI — `npm audit signatures` checks registry signatures and provenance
attestations for everything in your tree.

## Reporting a Vulnerability

If you discover a security vulnerability in this library, please report it responsibly. Do not disclose the issue publicly until we've had a chance to address it.

### How to Report

- **Email us**: Send details to [security@bestax.io](mailto:security@bestax.io).
- **GitHub Security Advisory**: Under GitHub's Security tab, under Advisories. Press the "Report a vulnerability" button to report a vulnerability privately.
- Include as much information as possible: steps to reproduce, affected versions, potential impact, and any suggested fixes.

### What to Expect

- We will acknowledge your report within 48 hours.
- We aim to triage and confirm the issue within 7 days.
- If accepted, we'll work on a fix and coordinate a disclosure timeline with you.
- If declined (e.g., not a vulnerability or out of scope), we'll explain why.
- Credit: We'll credit you in the release notes or advisory unless you prefer anonymity.

We appreciate your help in keeping our library secure!

## Additional Notes

- For vulnerabilities in dependencies, please report them to the upstream projects.
- We follow responsible disclosure practices and may publish advisories on GitHub once resolved.
