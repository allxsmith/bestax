# @allxsmith/bestax-bulma

[![npm version](https://img.shields.io/npm/v/@allxsmith/bestax-bulma.svg)](https://www.npmjs.com/package/@allxsmith/bestax-bulma)
[![npm downloads](https://img.shields.io/npm/dm/@allxsmith/bestax-bulma.svg)](https://www.npmjs.com/package/@allxsmith/bestax-bulma)
[![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue.svg)](https://www.typescriptlang.org/)
[![Coverage](https://img.shields.io/badge/coverage-99%25-brightgreen.svg)](https://github.com/allxsmith/bestax/blob/main/bulma-ui/vitest.config.ts)
[![Bulma](https://img.shields.io/badge/Bulma-v1.0+-00d1b2.svg)](https://bulma.io)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Socket Badge](https://badge.socket.dev/npm/package/@allxsmith/bestax-bulma/latest)](https://socket.dev/npm/package/@allxsmith/bestax-bulma/overview)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/allxsmith/bestax/badge)](https://scorecard.dev/viewer/?uri=github.com/allxsmith/bestax)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14361/badge)](https://www.bestpractices.dev/projects/14361)
[![npm provenance](https://img.shields.io/badge/npm-provenance-3fb950.svg)](https://www.npmjs.com/package/@allxsmith/bestax-bulma#provenance)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](https://github.com/allxsmith/bestax/blob/main/SECURITY.md)

TypeScript-first React component library for the **Bulma v1** CSS framework — 110+ fully typed, tree-shakeable components, including extras like Carousel, Dialog, Sidebar, Steps, and date/time pickers.

**Requires React `^18 || ^19`.** Bulma v1 is the only runtime dependency and installs automatically.

Part of the [bestax monorepo](https://github.com/allxsmith/bestax) — see also [`create-bestax`](https://www.npmjs.com/package/create-bestax) for scaffolding new projects.

---

## 📚 Comprehensive Documentation

**Looking for full documentation, guides, API references, and best practices?**  
👉 **Visit our official docs at [https://bestax.io](https://bestax.io)**

> The documentation site is the best place to learn about all bestax-bulma features, usage patterns, and updates. We strongly recommend using the docs as your primary resource!

---

## 🚀 Getting Started

Starting fresh? Scaffold a ready-to-go app instead: `npm create bestax@latest my-app`.

### 1. Install the package

```bash
npm install @allxsmith/bestax-bulma
# or
pnpm add @allxsmith/bestax-bulma
```

### 2. Import the CSS

The library bundles its own CSS (Bulma v1 + the bestax extras). Import it once in your main JS/TS file:

```js
import '@allxsmith/bestax-bulma/bestax.css';
```

Prefer stock Bulma? That works too — add `extras.css` for the bestax-only components' styles:

```js
import 'bulma/css/bulma.min.css';
import '@allxsmith/bestax-bulma/extras.css';
```

More flavors are shipped as subpath exports — prefixed classes (`versions/bestax-prefixed.css` + `<ConfigProvider classPrefix="bestax-">`), no-helpers, no-dark-mode, and raw SCSS at `@allxsmith/bestax-bulma/scss/*`. See the [installation guide](https://bestax.io/docs/guides/getting-started/installation).

Ready-made [themes](https://bestax.io/themes) ship too, for light and dark. Import one's stylesheet after `bestax.css`, such as `@allxsmith/bestax-bulma/themes/fennel.css`, or hand it to `Theme`: `<Theme isRoot preset={fennel}>`, with `fennel` from `@allxsmith/bestax-bulma/themes`.

### 3. (Optional) Add an Icon Library

Five icon libraries are supported as optional peer dependencies: [Font Awesome](https://fontawesome.com/) (`@fortawesome/fontawesome-free`), Material Design Icons (`@mdi/font`), `ionicons`, `material-icons`, and `material-symbols`.

```bash
npm install @fortawesome/fontawesome-free
```

Set the default for your whole app with [`ConfigProvider`](https://bestax.io/docs/api/helpers/config), e.g. `<ConfigProvider iconLibrary="fa">`.

### 4. Quick Example

```tsx
import '@allxsmith/bestax-bulma/bestax.css';
import { Button } from '@allxsmith/bestax-bulma';

function App() {
  return (
    <Button color="primary" onClick={() => alert('Clicked!')}>
      Click Me
    </Button>
  );
}

export default App;
```

### 5. Theming and Dark Mode

Wrap your app in [`Theme`](https://bestax.io/docs/api/helpers/theme) to override Bulma's `--bulma-*` CSS variables and control the color scheme:

```tsx
import { Theme } from '@allxsmith/bestax-bulma';

<Theme isRoot colorMode="system">
  {/* colorMode: 'light' | 'dark' | 'system' */}
  <App />
</Theme>;
```

To let visitors pick, add [`ColorModeToggle`](https://bestax.io/docs/api/components/colormodetoggle) or [`ColorModeSwitch`](https://bestax.io/docs/api/components/colormodeswitch). They remember the choice, and [`getColorModeScript`](https://bestax.io/docs/api/helpers/getcolormodescript) puts it on the page before the first paint.

---

## ⭐ Why Choose bestax-bulma?

- **Supports the latest Bulma v1.x**
  Other React Bulma libraries are stuck on Bulma 0.9.4 — bestax-bulma is built for the future.
- **110+ components**
  All of Bulma v1, plus extras: Carousel, Dialog, Sidebar, Steps, Autocomplete, Taginput, DateInput/TimeInput/DateTimeInput pickers, and more. (Migrating from v2? Snackbar merged into [Toast](https://bestax.io/docs/api/components/toast).)
- **Dark mode & theming built in**
  `Theme colorMode`, `--bulma-*` variable overrides, and prefixed-class builds via `ConfigProvider`.
- **Just one dependency: Bulma**
  Every Bulma library depends on it — we ship it automatically. Clean install, fewer security concerns.
- **Tree-shakeable ESM**
  Import only what you use; your bundler drops the rest. Modular Sass does the same for CSS, and a CJS build is there for `require`.
- **99% unit test coverage**
  Enforced in CI by the [Vitest config](https://github.com/allxsmith/bestax/blob/main/bulma-ui/vitest.config.ts) — not just claimed.
- **100% TypeScript**
  Full type safety for you and your team.
- **Active developer support**
  Issues? Questions? PRs? Get fast responses and real improvements.

---

## 📦 NPM Package

View the package on npmjs:  
👉 [https://www.npmjs.com/package/@allxsmith/bestax-bulma](https://www.npmjs.com/package/@allxsmith/bestax-bulma)

---

## 🔒 Hardened by default

This package is one runtime dependency deep (Bulma) and is published under a deliberately strict pipeline:

- **Signed provenance** — every release carries a sigstore attestation linking the tarball to the exact commit and CI run that built it. Verify it in the **Provenance** section of the [npm page](https://www.npmjs.com/package/@allxsmith/bestax-bulma#provenance), or run `npm audit signatures` in your project.
- **npm OIDC trusted publishing** — short-lived, per-run credentials; no long-lived `NPM_TOKEN` exists to be stolen. Release commits are GPG-signed.
- **Socket.dev scans every PR** for malware, install scripts, obfuscated code, and privilege escalation before it can reach `main`.
- **Dependencies are a deliberate act** — install scripts are blocked unless individually allow-listed, freshly published versions are refused for 3 days, and CI installs only what the reviewed lockfile resolves.
- **Every GitHub Action is pinned to a full commit SHA**, so a compromised action release can't roll silently into a build of this package.
- **CodeQL, Dependency Review, and Dependabot** run continuously, alongside a high-severity `pnpm audit` gate.
- **Layered AI review before merge** — [CodeRabbit](https://coderabbit.ai) plus an independent adversarial Claude review (a different model from the one writing AI-authored changes), on top of required green CI, an approving review, and a human merge.

Full detail: [`SECURITY.md`](https://github.com/allxsmith/bestax/blob/main/SECURITY.md) · [Security guide](https://bestax.io/docs/guides/security)

---

## 📚 Documentation

**For full documentation, guides, and best practices, please use our official docs site:**

👉 [https://bestax.io](https://bestax.io)

> **Always refer to the [documentation site](https://bestax.io) first:**  
> It's the most complete and up-to-date source for everything bestax-bulma!

---

## 📖 Storybook

Explore live, interactive component examples in our Storybook:

👉 [https://bestax.io/storybook](https://bestax.io/storybook)

---

## 🤖 For AI Tools

Building with an AI agent (Claude Code, Cursor, Copilot)? bestax-bulma ships LLM-optimized docs:

- 📘 **[LLMs guide](https://bestax.io/docs/guides/llms)** — how to use the library with AI tools
- 📄 **[llms.txt](https://bestax.io/llms.txt)** — curated index · **[llms-full.txt](https://bestax.io/llms-full.txt)** — the full docs in one file · every docs page is also served as raw markdown
- 📦 **In the npm package** — the tarball ships `llms.txt`, `AGENTS.md`, and `CLAUDE.md` pointer files, so agents exploring `node_modules` land on these resources by filename
- 🧩 **[Agent Skills](https://bestax.io/docs/skills/intro)** — teach your agent the bestax way:

  | Skill                     | Use it when…                                                                     |
  | ------------------------- | -------------------------------------------------------------------------------- |
  | `bestax-layout-scaffold`  | Turning a high-level request (dashboard, landing page, …) into a responsive page |
  | `bestax-form`             | Building forms — Field/Control composition and the full input inventory          |
  | `bestax-theming`          | Customizing colors, fonts, dark mode via `Theme` and `--bulma-*` variables       |
  | `bestax-custom-component` | Building a new custom component beyond stock Bulma, the bestax way               |
  | `bestax-icons`            | Adding icons — Icon/IconText and the five supported icon libraries               |
  | `bestax-optimize`         | Shrinking the built CSS — flavor builds, modular Sass, import hygiene            |
  | `bestax-migrate`          | Moving an app off react-bulma-components (v4) onto bestax-bulma                  |

  ```bash
  npx skills add https://github.com/allxsmith/bestax --skill bestax-layout-scaffold
  ```

  New projects get the skills automatically with `npm create bestax@latest my-app --skills` (plus a generated `CLAUDE.md`).

---

## 🙏 Attribution

bestax-bulma is built on top of the incredible [Bulma](https://bulma.io) CSS framework,
© [Jeremy Thomas](https://github.com/jgthms) and licensed under the
[MIT License](https://github.com/jgthms/bulma/blob/main/LICENSE), whose notice ships with the
package in [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). Some example content and documentation is
adapted from the Bulma website
([CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)), © Jeremy Thomas. <!-- bestax:provenance-ok: credited in NOTICE -->

If you find Bulma useful, please consider
[sponsoring Jeremy Thomas](https://github.com/sponsors/jgthms) to support its continued
development.

_We are not affiliated with Bulma or Jeremy Thomas in any way — we're just big fans of the
Bulma framework!_

## License

Source code licensed MIT
