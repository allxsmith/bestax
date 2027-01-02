---
title: Themes
sidebar_label: Themes
sidebar_position: 2.5
---

# Themes

A theme is a whole look: colors, type, corners and shadows, for light and dark. A set of them comes with
bestax-bulma, and the [Themes](/themes) pages show each on real components. Use one as it is, change a
color or two on top, or roll your own.

## Use a ready-made theme

First install the theme's fonts, which its page lists. For Fennel that's one package:

<PackageManagerTabs>

```bash
pnpm add @fontsource-variable/figtree
```

</PackageManagerTabs>

Then put the theme on your app in one of two ways. You only need one of them.

### Import its stylesheet

Import the theme's CSS after the library's. That's all it takes:

```tsx title="main.tsx"
import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource-variable/figtree';
import '@allxsmith/bestax-bulma/themes/fennel.css';
```

The theme is there from the first paint, on pages rendered on a server too, as with Next.js. Your own
CSS can come after it and change what it sets.

### Or set it with Theme

For an app that sets its look in code, hand the theme to [`Theme`](../../api/helpers/theme.md). There's
no theme stylesheet to import this way:

```tsx title="main.tsx"
import '@allxsmith/bestax-bulma/bestax.css';
import '@fontsource-variable/figtree';
import { createRoot } from 'react-dom/client';
import { Theme } from '@allxsmith/bestax-bulma';
import { fennel } from '@allxsmith/bestax-bulma/themes';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <Theme isRoot preset={fennel}>
    <App />
  </Theme>
);
```

Your app carries only the themes it imports. Since it's a prop, you can also change it while the app
runs, say from a settings page:

```tsx
import { fennel, highContrast } from '@allxsmith/bestax-bulma/themes';

<Theme isRoot preset={wantsContrast ? highContrast : fennel}>
  <App />
</Theme>;
```

It's the same theme as the file, for the whole page. `Theme` applies it once the app's script runs, so
a page rendered on a server would paint without it first. Import the stylesheet there instead, and in an
app whose Content-Security-Policy blocks inline styles.

### Change it a little

Either way, set a variable on `Theme` and it applies on top of the theme. With the stylesheet, leave
`preset` out:

```tsx
<Theme
  isRoot
  preset={fennel}
  bulmaVars={{ '--bulma-family-primary': 'Georgia, serif' }}
>
  <App />
</Theme>
```

The theme follows the reader's system between light and dark.
[`ColorModeToggle`](../../api/components/colormodetoggle.md) lets them pick, and `data-theme` on
`<html>` holds the page to one.

### With a class prefix

The stylesheets for the prefixed builds are in a folder of their own:

```tsx
import '@allxsmith/bestax-bulma/versions/bestax-prefixed.css';
import '@allxsmith/bestax-bulma/themes/prefixed/fennel.css';
```

`preset` takes the prefix from the `ConfigProvider` around its `Theme`, so it needs nothing more.

## Roll your own

Your own theme is one CSS file that sets Bulma's variables. Make `theme.css` beside your app's entry
file, and import it after the library's stylesheet:

```tsx title="main.tsx"
import '@allxsmith/bestax-bulma/bestax.css';
import './theme.css';
```

### 1. Set the light theme

Start with the type, your main color and the tint of the page. `--bulma-primary-invert-l` is the
lightness of the label on a button, and `--bulma-primary-on-scheme-l` the lightness of the color as
text. Pointing the link at the primary color gives both one look.

```css title="theme.css"
:root,
[data-theme='light'],
.theme-light {
  --bulma-family-primary: 'Figtree Variable', system-ui, sans-serif;
  --bulma-radius: 0.5rem;

  --bulma-primary-h: 190deg;
  --bulma-primary-s: 80%;
  --bulma-primary-l: 26%;
  --bulma-primary-invert-l: 100%;
  --bulma-primary-on-scheme-l: 26%;
  --bulma-link-h: var(--bulma-primary-h);
  --bulma-link-s: var(--bulma-primary-s);
  --bulma-link-l: var(--bulma-primary-l);
  --bulma-link-invert-l: var(--bulma-primary-invert-l);
  --bulma-link-on-scheme-l: var(--bulma-primary-on-scheme-l);

  /* The tint of the page, its borders and its grays. */
  --bulma-scheme-h: 190deg;
  --bulma-scheme-s: 30%;
  --bulma-body-background-color: var(--bulma-scheme-main-bis);
}
```

### 2. Set the dark theme

A dark page usually wants a lighter main color with a dark label on it. Set only what changes, and
point the link at the primary color again, since a `var()` is worked out where it's written:

```css title="theme.css"
[data-theme='dark'],
.theme-dark {
  --bulma-primary-l: 62%;
  --bulma-primary-invert-l: 8%;
  --bulma-primary-on-scheme-l: 62%;
  --bulma-link-l: var(--bulma-primary-l);
  --bulma-link-invert-l: var(--bulma-primary-invert-l);
  --bulma-link-on-scheme-l: var(--bulma-primary-on-scheme-l);
}
```

### 3. Follow the reader's system

Those values apply when the page asks for dark. Repeat them for readers whose system does, unless the
page asks for light:

```css title="theme.css"
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme='light'], .theme-light)) {
    --bulma-primary-l: 62%;
    --bulma-primary-invert-l: 8%;
    --bulma-primary-on-scheme-l: 62%;
    --bulma-link-l: var(--bulma-primary-l);
    --bulma-link-invert-l: var(--bulma-primary-invert-l);
    --bulma-link-on-scheme-l: var(--bulma-primary-on-scheme-l);
  }
}
```

Keep the `:where()`. It lets a `Theme` still change a color on top of your file.

### 4. Style a component, if you need to

Some variables live on the component rather than the page, such as a card's radius. Set those in a rule
on the component, after the rest:

```css title="theme.css"
.card {
  --bulma-card-radius: 1rem;
}
```

When you import your file beside a prefixed build, it takes the prefix too: `.bestax-card`, `data-bestax-theme`,
`.bestax-theme-light` and `.bestax-theme-dark`.

### 5. Check it

- **Contrast:** read your text, links and button labels in light and in dark. Aim for 4.5:1.
- **The other colors:** `info`, `success`, `warning` and `danger` take the same variables as
  `primary`.
- **More to change:** [CSS Variables](./css-variables.md) goes through them, and each
  [theme's page](/themes) has its whole CSS at the end, which makes a good place to start from.

To change your theme while the app runs, or ship several, `preset` takes yours as well. Give it an
`id`, a `name` and the file as text, which Vite's `?raw` imports:

```tsx
import harbor from './theme.css?raw';

<Theme isRoot preset={{ id: 'harbor', name: 'Harbor', css: harbor }}>
  <App />
</Theme>;
```

Keep Bulma's own names in a file you hand to `preset`, such as `.card` and `data-theme`. Under a
`classPrefix`, `Theme` puts the prefix on every class in it.
