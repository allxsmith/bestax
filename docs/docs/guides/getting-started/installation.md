---
title: Installation
sidebar_label: Installation
sidebar_position: 1
---

# Installation Guide

This comprehensive guide covers all installation options, prerequisites, and configuration choices for bestax-bulma.

:::tip Quick Setup
Most users should run `pnpm create bestax@latest`, which wires up the CSS imports, icon fonts and TypeScript for you and offers to preinstall the [bestax AI skills](/docs/skills/intro) into `.claude/skills/`. See the [Quick Start](/docs/guides/intro) for the 2-minute flow. This guide is for manual setup.
:::

:::info Already Configured?
If you've already installed everything and want to start building, explore our [Component Documentation](/docs/category/elements) to see live examples, props, and usage patterns for all bestax-bulma components.
:::

---

## Prerequisites

### System Requirements

- **Node.js**: 22.0.0 or higher (the current LTS baseline)
- **npm**: 10.0.0 or higher (ships with Node 22; or yarn/pnpm)
- **React**: 18.0.0 or higher (React 18 or 19; v4 dropped React 16/17 support)

### HTML Setup

Ensure your HTML document includes the viewport meta tag for responsive design:

```html
<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Your App</title>
  </head>
  <body>
    <div id="root"></div>
  </body>
</html>
```

:::warning Important
The viewport meta tag is **essential** for Bulma's responsive features. Without it, mobile layouts won't work correctly.
:::

---

## Package Installation

:::info Prefer the installer
`pnpm create bestax@latest` scaffolds a working app with the package already in its `package.json` and the CSS already wired up, so the only step left is installing its dependencies. Only follow the manual steps below if you're adding bestax-bulma to an existing project or using a toolchain the installer doesn't cover.
:::

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-bulma
```

</PackageManagerTabs>

### Version Management

To see available versions:

```bash
npm view @allxsmith/bestax-bulma versions
```

To install a specific version, append `@<version>` to the package name (e.g. `pnpm add @allxsmith/bestax-bulma@<version>`).

### Packages Built on Bestax

Some of bestax comes in packages of its own, which you add beside bestax-bulma when your app needs
them.

For a form with validation, add `@allxsmith/bestax-forms`. It binds React Hook Form to
bestax-bulma's form controls. Install it with React Hook Form, which it takes from your app, and
the validator you write schemas with, zod here:

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-forms react-hook-form zod
```

</PackageManagerTabs>

It has no stylesheet to import. The [Forms guide](/docs/guides/library/forms) builds a first form
with it.

The [Charts guide](/docs/guides/library/charts) and the [AI kit guide](/docs/guides/library/ai)
give the install steps for `@allxsmith/bestax-charts` and `@allxsmith/bestax-ai`.

---

## Bulma CSS Setup

Bulma CSS is included automatically when you install bestax-bulma. For most users, Method 1 is all you need:

### Method 1: Combined Bundle (Recommended)

The simplest approach — a single import that includes both Bulma and all bestax extras:

```js
import '@allxsmith/bestax-bulma/bestax.css';
```

This is all you need. No separate Bulma CSS import required.

### Method 2: Separate Imports

If you prefer to import Bulma CSS separately (e.g., for a specific Bulma variant), you'll need both Bulma and the bestax extras:

```js
import 'bulma/css/bulma.min.css';
import '@allxsmith/bestax-bulma/extras.css';
```

These lines import from `bulma` itself, so add it to your app's own dependencies. bestax-bulma depends on Bulma, but under pnpm's default layout your code can only import the packages your app lists:

<PackageManagerTabs>

```bash
pnpm add bulma
```

</PackageManagerTabs>

### Method 3: CDN

**Pros**: Quick setup, no build step required, always latest version
**Cons**: Requires internet connection, no tree shaking

Add to your HTML `<head>`:

```html
<!-- Bestax combined bundle (Bulma + extras) -->
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/@allxsmith/bestax-bulma/dist/bestax.css"
/>
```

Or if you only need Bulma itself:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/bulma@1.0.4/css/bulma.min.css"
/>
```

### Method 4: Custom SCSS Build

**Pros**: Full control of Bulma's Sass variables
**Cons**: More complex setup. It compiles all of Bulma plus the extras, so the output is about the size of `bestax.css`; to ship less, see [Optimizing CSS Size](/docs/guides/getting-started/optimizing-css).

1. Add Bulma (Method 2 says why) and Sass as a dev dependency:

<PackageManagerTabs>

```bash
pnpm add bulma
pnpm add -D sass
```

</PackageManagerTabs>

If pnpm stops on a build script here, see [When pnpm blocks a build script](/docs/guides/features/sass-customization#when-pnpm-blocks-a-build-script).

2. Create a custom SCSS file:

```scss
// custom-bestax.scss
@use 'bulma/sass' with (
  $primary: #00d1b2,
  $link: #3273dc
);

// Include bestax extras
@use '@allxsmith/bestax-bulma/scss/extras';
```

3. Import your custom build:

```js
import './custom-bestax.scss';
```

---

## Icon Libraries

bestax-bulma components support multiple icon libraries. Icons are optional but enhance the user experience.

:::tip
`create-bestax` wires up any of these for you when you pick one at the prompt. The steps below are for setting up an icon library by hand.
:::

### Font Awesome (Most Popular)

<PackageManagerTabs>

```bash
pnpm add @fortawesome/fontawesome-free
```

</PackageManagerTabs>

Import in your main file:

```js
import '@fortawesome/fontawesome-free/css/all.min.css';
```

Usage: `<Icon name="user" />` or `<Icon name="github" variant="brands" />`

### Material Design Icons

<PackageManagerTabs>

```bash
pnpm add @mdi/font
```

</PackageManagerTabs>

```js
import '@mdi/font/css/materialdesignicons.min.css';
```

Usage: `<Icon name="account" library="mdi" />`

### Material Icons (Google)

<PackageManagerTabs>

```bash
pnpm add material-icons
```

</PackageManagerTabs>

```js
import 'material-icons/iconfont/material-icons.css';
```

Usage: `<Icon name="person" library="material-icons" />`

### Ionicons

Ionicons v8 is a set of web components with no stylesheet. Load it with a script tag in your
HTML rather than an import:

```html
<script
  type="module"
  src="https://unpkg.com/ionicons@8.0.13/dist/ionicons/ionicons.esm.js"
></script>
```

Usage: `<Icon name="person" library="ion" />`

---

## CSS Import Order

The order of CSS imports matters for proper styling precedence:

```js
// 1. First: Bestax CSS (Bulma + extras combined)
import '@allxsmith/bestax-bulma/bestax.css';

// 2. Second: Icon libraries (if using)
import '@fortawesome/fontawesome-free/css/all.min.css';

// 3. Third: Any theme or override CSS
import './theme.css';

// 4. Last: Your custom styles
import './App.css';
```

If using separate imports instead:

```js
// 1. First: Bulma CSS
import 'bulma/css/bulma.min.css';

// 2. Second: Extras CSS
import '@allxsmith/bestax-bulma/extras.css';

// 3. Third: Icon libraries (if using)
import '@fortawesome/fontawesome-free/css/all.min.css';

// 4. Last: Your custom styles
import './App.css';
```

:::caution Style Conflicts
If Bulma styles are being overridden unexpectedly, check your CSS import order. Bulma should be imported before your custom styles.
:::

---

## TypeScript Setup

bestax-bulma includes TypeScript definitions. For the best experience:

### Install Type Definitions

<PackageManagerTabs>

```bash
pnpm add -D typescript @types/react @types/react-dom
```

</PackageManagerTabs>

### TypeScript Configuration

The tsconfig a Vite `react-ts` app starts with already works with bestax-bulma. If you write your own for a Vite app, these settings work on TypeScript 5 and 6:

```json title="tsconfig.json"
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["vite/client"],
    "allowImportingTsExtensions": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "skipLibCheck": true,
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

- `"moduleResolution": "bundler"` reads the package's `exports` map.
- `"types": ["vite/client"]` declares CSS imports such as `import '@allxsmith/bestax-bulma/bestax.css'`. With another bundler, use its client types, or add a `.d.ts` file containing `declare module '*.css';`.
- `"allowImportingTsExtensions"` lets `main.tsx` import `./App.tsx`, as Vite's template does. It needs `"noEmit"`, which suits an app whose bundler does the compiling.
- `"isolatedModules"` makes `tsc` reject code that Vite's file-by-file compile can't handle, such as re-exporting a type without `export type`.

---

## Bundle Size Optimization

Optional tuning once you have bestax-bulma installed and rendering.

### Tree Shaking

bestax-bulma supports tree shaking. Always use named imports:

```js
// ✅ Good - Only imports what you need
import { Button, Box, Title } from '@allxsmith/bestax-bulma';
```

### Analyzing Bundle Size

To analyze your bundle:

1. Install bundle analyzer:

<PackageManagerTabs>

```bash
pnpm add -D webpack-bundle-analyzer
```

</PackageManagerTabs>

2. Check what's included:

<PackageManagerTabs>

```bash
pnpm dlx webpack-bundle-analyzer stats.json
```

</PackageManagerTabs>

### Expected Sizes

- **bestax-bulma JS**: ~65KB min+gzip for the _entire_ library — with named imports, tree shaking means your app ships only the components it uses.
- **CSS (`bestax.css`, the combined Bulma + extras bundle)**: ~800KB minified on disk, ~82KB gzipped over the wire. CSS is not tree-shaken — the whole file ships regardless of which components you use. Leaner prebuilt variations and a modular Sass path exist; see [CSS Variations](/docs/guides/getting-started/variations#file-size-comparison) for measured sizes and [Optimizing CSS Size](/docs/guides/getting-started/optimizing-css) for the full trimming playbook.
- **PurgeCSS** can strip unused selectors further, but it is not wired into any scaffold or template — [Optimizing CSS Size](/docs/guides/getting-started/optimizing-css#lever-2--purge-unused-selectors-build-step-biggest-win) covers the opt-in setup and the safelist patterns dynamic class names need to survive the purge.

---

## Environment-Specific Setup

Notes for specific environments, only relevant after the core install above is working.

### Development & Production

`bestax.css` is already compressed, so the same import works for both environments:

```js
import '@allxsmith/bestax-bulma/bestax.css';
```

For production builds, consider enabling CSS purging (remove unused styles) or using a CDN for better caching.

### Testing

For testing environments:

```js
// jest.setup.js
import '@testing-library/jest-dom';

// Mock CSS imports
jest.mock('@allxsmith/bestax-bulma/bestax.css', () => ({}));
```

With bestax-charts as well, Jest needs one more line in its config, which the
[Charts guide](/docs/guides/library/charts#jest-and-commonjs) gives.

---

## Verification

After installation, verify everything is working:

### 1. Check Package Installation

```bash
npm list @allxsmith/bestax-bulma
```

### 2. Check Import Resolution

Your IDE should autocomplete:

```js
import { Button } from '@allxsmith/bestax-bulma';
```

### 3. Check Styling

Components should have Bulma styling applied. If components appear unstyled:

- Verify bestax CSS is imported
- Check the browser console for a stylesheet that failed to load
- Ensure CSS import order is correct

### 4. Check Icons (if using)

Icons should render correctly. If you see placeholder text instead of icons:

- Verify icon library CSS is imported
- Check the icon name matches the library's naming convention

---

## Troubleshooting

### Common Issues

**Components are unstyled**

- Solution: Ensure bestax CSS is imported in your main file

**Icons not showing**

- Solution: Import the icon library CSS and verify icon names

**TypeScript errors**

- Solution: Install `@types/react` and `@types/react-dom`

**Large bundle size**

- Solution: Use named imports and consider CSS purging

**Mobile layout broken**

- Solution: Add viewport meta tag to your HTML

**Right-to-left styles missing in a Vite production build**

- Cause: At Vite's default CSS target, Lightning CSS rewrites `:dir(rtl)` into a `:is(:lang(...))` selector list that ignores `dir="rtl"` when `lang` is not a right-to-left language (for example `<html lang="en" dir="rtl">`). This happens by default in Vite 8. In Vite 7, a default build keeps the styles, and the loss happens only when `css.transformer` is `'lightningcss'`.
- Workarounds:
  - Set `lang` to the page's actual right-to-left language (for example `lang="ar"` or `lang="he"`).
  - Or, with Vite's default CSS transformer (Vite 8), raise `build.cssTarget` in `vite.config.ts` if you don't need older browsers:

    ```ts
    import { defineConfig } from 'vite';

    export default defineConfig({
      build: {
        cssTarget: ['chrome120', 'edge120', 'firefox121', 'safari16.4'],
      },
    });
    ```

  - Or disable CSS minification with `build: { cssMinify: false }`.
  - When `css.transformer` is `'lightningcss'`, neither `build.cssTarget` nor `build.cssMinify: false` helps by itself (and Vite 7 is affected too). Raise `css.lightningcss.targets` and `build.cssTarget` together:

    ```ts
    import { defineConfig } from 'vite';

    export default defineConfig({
      css: {
        transformer: 'lightningcss',
        lightningcss: {
          // Lightning CSS writes a version as major << 16 | minor << 8.
          targets: {
            chrome: 120 << 16,
            edge: 120 << 16,
            firefox: 121 << 16,
            safari: (16 << 16) | (4 << 8),
          },
        },
      },
      build: {
        cssTarget: ['chrome120', 'edge120', 'firefox121', 'safari16.4'],
      },
    });
    ```

### Getting Help

- Check our [Toolchains guide](/docs/guides/getting-started/react-setups) for toolchain-specific issues
- Open an [issue on GitHub](https://github.com/allxsmith/bestax/issues)

---

## Next Steps

Now that you understand the installation options:

1. **Choose your toolchain** → [Toolchains Guide](/docs/guides/getting-started/react-setups)
2. **Explore components** → [Component Documentation](/docs/category/elements)
3. **Customize styling** → [Theming Guide](/docs/api/helpers/theme)
4. **Configure globally** → [Config Provider](/docs/api/helpers/config)
