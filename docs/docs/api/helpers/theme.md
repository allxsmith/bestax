---
title: Theme
sidebar_label: Theme
sidebar_position: 3
---

# Theme

## Overview

The `Theme` component provides a powerful way to customize Bulma's appearance using CSS custom properties (CSS variables). It allows you to override Bulma's design tokens like colors, spacing, typography, and other visual properties either globally or locally within specific component trees. The Theme component supports both CSS variable injection via props and direct CSS variable objects.

For a whole look rather than a color or two, use one of the [ready-made themes](/themes), which come
with the library for light and dark. Import its stylesheet, or hand it to [`preset`](#ready-made-themes).

---

## Import

```tsx
import { Theme } from '@allxsmith/bestax-bulma';
```

---

## Usage

### Basic Theme Customization

```tsx
function BasicThemeCustomization() {
  return (
    <Theme
      primaryH="262"
      primaryS="52%"
      primaryL="56%"
      bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
    >
      <Box p="4">
        <Button color="primary">Violet Primary Button</Button>
      </Box>
    </Theme>
  );
}
```

### Global Theme (Root Level)

```tsx
function GlobalTheme() {
  return (
    <Theme
      isRoot={true}
      primaryH="262"
      primaryS="52%"
      primaryL="56%"
      bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
    >
      <div>
        <Button color="primary">Global Violet Theme</Button>
        <Button color="info">Info Button</Button>
      </div>
    </Theme>
  );
}
```

A root theme writes its variables before the browser paints what it rendered, so an app rendered
in the browser shows them from its first frame of content. A server render doesn't include them,
so a page rendered on the server paints with the stylesheet's values until it hydrates. Put the
values that page needs from its first paint in your CSS, on `:root`.

### Ready-Made Themes

`preset` puts one of the [ready-made themes](/themes) on the whole page, in light and dark. Import the
one you want from `@allxsmith/bestax-bulma/themes`, and your app carries no other:

```tsx
import { Theme } from '@allxsmith/bestax-bulma';
import { fennel } from '@allxsmith/bestax-bulma/themes';

<Theme isRoot preset={fennel}>
  <App />
</Theme>;
```

- **Fonts:** a theme names its fonts but doesn't carry them. Its page says which packages to install.
- **On top of it:** the variables you set on this `Theme`, or on any other, win over the theme's. So
  `<Theme isRoot preset={fennel} bulmaVars={{ '--bulma-family-primary': 'Georgia, serif' }}>` is
  Fennel set in Georgia.
- **Changing it:** pass another theme and the page changes with it. Where several `Theme`s have a
  `preset`, the page wears the inner or later-mounted one's.
- **Rendered on a server:** the theme isn't in the HTML, so the first paint lacks it. Import its
  stylesheet there instead, `@allxsmith/bestax-bulma/themes/fennel.css`.
- **Under a Content-Security-Policy:** one that blocks inline styles blocks what `Theme` writes to the
  page, `preset` included. The theme's stylesheet is a file, so it still works there.

The [themes guide](../../guides/features/themes.md) covers both ways, and making a theme of your own.

### Dark Mode

The `colorMode` prop sets Bulma's `data-theme` on `<html>`, flipping the light/dark scheme globally.
Use `'system'` to follow the OS preference.

A prefixed stylesheet reads Bulma's prefixed attribute instead (`data-bestax-theme` for
`bestax-prefixed.css` and `bestax-no-helpers-prefixed.css`). Under a `ConfigProvider`
`classPrefix`, `colorMode` writes that attribute as well as `data-theme`, so it works with the
prefixed builds.

:::warning Single-mode designs should pin the scheme

Omitting `colorMode` preserves whatever `data-theme` is already set — and when nothing has set
one (the usual case), the scheme follows the visitor's OS: Bulma's text colors flip on a
dark-mode machine even if your design is light-only, breaking contrast against any fixed custom
backgrounds. If you support only one mode, pin it on the `<html>` in your `index.html`
(`<html lang="en" data-theme="light">`); if you support both, don't hardcode surface/text
colors — see [Dark Mode & Contrast](../../guides/features/css-variables.md#dark-mode--contrast).

:::

`colorMode` writes the attribute before the browser paints what `Theme` rendered, but the page can
paint before the app's script runs at all, with whatever `<html>` already has, which is why a
fixed scheme belongs in `index.html`.

To let visitors pick, and to remember what they picked, use
[`ColorModeToggle`](../components/colormodetoggle.md) or
[`ColorModeSwitch`](../components/colormodeswitch.md), or
[`useColorMode`](./usecolormode.md) for a control of your own. They save the choice and write the
attribute themselves, so leave `colorMode` off.
[`getColorModeScript`](./getcolormodescript.md) gives you the `<head>` script that puts the saved
choice on the page before the first paint.

```tsx
<Theme isRoot primaryH="262" primaryS="52%" primaryL="56%">
  <ColorModeToggle />
</Theme>
```

### Label and Text Lightnesses

A color's trio recolors the color, but two of its lightnesses stay where the stylesheet's Sass
build put them for the color it was built with: its label on a solid surface,
`--bulma-<color>-invert-l`, and its text on the page, `--bulma-<color>-on-scheme-l`. bestax builds
its primary from a dark blue, so a light primary set through the trio alone keeps white labels
it can't carry. A color that reads lighter or darker than the built one sets both through
`bulmaVars`.

The text has to read on a light page and on a dark one, so Bulma gives each scheme its own
on-scheme lightness. On a root theme, an on-scheme key takes `{ light, dark }`, and each value
applies wherever Bulma's own value for that scheme would. A scheme you leave out keeps the
stylesheet's value, and a string sets one value for both. On the dark scheme, bestax's
stylesheets give `textColor="<color>"` the on-scheme lightness wherever it's lighter than the
trio's, so a darker color set through the trio alone takes the build's lightness there.

```tsx
function StockTurquoise() {
  // Stock Bulma's turquoise, with the values from bulma/css/bulma.css.
  return (
    <Theme
      isRoot
      primaryH="171deg"
      primaryS="100%"
      primaryL="41%"
      bulmaVars={{
        '--bulma-primary-invert-l': 'var(--bulma-primary-05-l)',
        '--bulma-primary-on-scheme-l': { light: '21%', dark: '41%' },
      }}
    >
      <Button color="primary">Dark label</Button>
      <Block textColor="primary" colorShade="on-scheme">
        Turquoise text that reads in both schemes
      </Block>
    </Theme>
  );
}
```

A local theme writes its variables as an inline style, which can't hold a value per scheme, so it
skips `{ light, dark }` and warns in development. Give it a string, or set the per-scheme values
in your CSS. `bestax-no-dark-mode.css` has no dark scheme, so with it give a string. The
`bestax-theming` skill's
[CSS variables reference](https://github.com/allxsmith/bestax/blob/main/skills/bestax-theming/references/css-variables.md)
says what reads each lightness and how to pick the values.

### Local Theme (Component Level)

```tsx
function LocalTheme() {
  return (
    <div>
      <Button color="primary">Standard Primary</Button>

      <Theme
        primaryH="158"
        primaryS="64%"
        primaryL="30%"
        bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
      >
        <Button color="primary">Emerald Primary</Button>
      </Theme>

      <Button color="primary">Standard Primary Again</Button>
    </div>
  );
}
```

### Using CSS Variables Object

```tsx
function SunsetTheme() {
  // Amber, coral, rose and violet on warm neutrals. A new color keeps the
  // label lightness the stylesheet was built with, so each sets its own.
  const sunsetTheme = {
    '--bulma-scheme-h': '24',
    '--bulma-scheme-s': '22%',
    '--bulma-primary-h': '12',
    '--bulma-primary-s': '76%',
    '--bulma-primary-l': '44%',
    '--bulma-primary-invert-l': '100%',
    '--bulma-link-h': '340',
    '--bulma-link-s': '62%',
    '--bulma-link-l': '48%',
    '--bulma-link-invert-l': '100%',
    '--bulma-info-h': '262',
    '--bulma-info-s': '52%',
    '--bulma-info-l': '56%',
    '--bulma-info-invert-l': '100%',
    '--bulma-warning-h': '38',
    '--bulma-warning-s': '95%',
    '--bulma-warning-l': '54%',
    '--bulma-warning-invert-l': '10%',
  };

  return (
    <Theme bulmaVars={sunsetTheme} isRoot>
      <Box p="4">
        <Title>Sunset Theme</Title>
        <Button color="primary">Sunset Button</Button>
        <Button color="info">Info Button</Button>
      </Box>
    </Theme>
  );
}
```

### Advanced CSS Variables Usage

Bulma derives the body font and the control radius from these variables at `:root`, so set
typography and radius on an `isRoot` theme.

```tsx
function TypographyTheme() {
  const typographyTheme = {
    '--bulma-family-primary': '"Helvetica Neue", sans-serif',
    '--bulma-family-code': '"Fira Code", monospace',
    '--bulma-size-normal': '16px',
    '--bulma-weight-bold': '700',
  };

  return (
    <Theme isRoot bulmaVars={typographyTheme}>
      <Title>Custom Typography</Title>
      <SubTitle>With custom fonts and weights</SubTitle>
    </Theme>
  );
}
```

```tsx
function RadiusTheme() {
  // `radius` is the border radius helper, as on most components, so the radius scale goes through bulmaVars
  const radii = {
    '--bulma-radius-small': '6px',
    '--bulma-radius': '12px',
    '--bulma-radius-medium': '16px',
    '--bulma-radius-large': '20px',
  };

  return (
    <Theme isRoot bulmaVars={radii}>
      <Button color="primary">Rounder Button</Button>
    </Theme>
  );
}
```

Spacing that Bulma reads where it is used, such as the block and column gaps, works on a scoped
theme:

```tsx
function SpacingTheme() {
  const spacingTheme = {
    '--bulma-block-spacing': '2rem',
    '--bulma-column-gap': '1rem',
  };

  return (
    <Theme bulmaVars={spacingTheme}>
      <Columns>
        <Column>
          <Box>Wider column gap</Box>
          <Box>Wider block spacing</Box>
        </Column>
        <Column>
          <Box>Wider column gap</Box>
        </Column>
      </Columns>
    </Theme>
  );
}
```

### Complete Color Scheme

```tsx
function ForestTheme() {
  // Pine, lake, fern, ochre and berry on cool green neutrals
  const forestScheme = {
    schemeH: '140',
    schemeS: '16%',
    primaryH: '152',
    primaryS: '50%',
    primaryL: '32%',
    linkH: '195',
    linkS: '65%',
    linkL: '34%',
    successH: '95',
    successS: '40%',
    successL: '33%',
    warningH: '36',
    warningS: '85%',
    warningL: '52%',
    dangerH: '352',
    dangerS: '60%',
    dangerL: '48%',
  };
  // The label lightnesses have no named prop, so they go through bulmaVars
  const forestLabels = {
    '--bulma-primary-invert-l': '100%',
    '--bulma-link-invert-l': '100%',
    '--bulma-success-invert-l': '100%',
    '--bulma-warning-invert-l': '10%',
    '--bulma-danger-invert-l': '100%',
  };

  return (
    <Theme {...forestScheme} bulmaVars={forestLabels} isRoot>
      <Box p="4">
        <Title>Forest Theme</Title>
        <Button color="primary">Forest Primary</Button>
        <Button color="link">Link</Button>
        <Button color="success">Success</Button>
        <Button color="warning">Warning</Button>
        <Button color="danger">Danger</Button>
      </Box>
    </Theme>
  );
}
```

### Theme with Styling

```tsx
function StyledTheme() {
  return (
    <Theme
      className="has-background-primary-soft has-text-primary-bold"
      primaryH="40"
      primaryS="92%"
      primaryL="52%"
      bulmaVars={{ '--bulma-primary-invert-l': '10%' }}
      p="5"
      m="3"
      radius="large"
      textAlign="centered"
    >
      <Title>Amber Panel</Title>
      <Button color="primary">Amber Primary</Button>
    </Theme>
  );
}
```

### Nested Themes

```tsx
function NestedThemes() {
  return (
    <Theme
      primaryH="218"
      primaryS="52%"
      primaryL="48%"
      bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
      p="4"
    >
      <Title>Outer Theme (Ink Blue)</Title>
      <Button color="primary">Ink Blue Primary</Button>

      {/* Sets only the trio: the white label comes from the outer Theme */}
      <Theme primaryH="160" primaryS="45%" primaryL="32%" p="3" mt="4">
        <Title size="4">Inner Theme (Green)</Title>
        <Button color="primary">Green Primary</Button>
      </Theme>

      <Button color="primary" mt="3">
        Ink Blue Primary Again
      </Button>
    </Theme>
  );
}
```

### Theme with ConfigProvider

```tsx
function PrefixedTheme() {
  return (
    <ConfigProvider classPrefix="bestax-">
      <Theme
        primaryH="236"
        primaryS="55%"
        primaryL="58%"
        bulmaVars={{ '--bulma-primary-invert-l': '100%' }}
        isRoot
      >
        <Button color="primary">Prefixed & Themed Button</Button>
      </Theme>
    </ConfigProvider>
  );
}
```

---

## Best Practices

### Global vs Local Themes

- Use `isRoot={true}` for application-wide themes that should affect all components
- Use local themes (default `isRoot={false}`) for component-specific styling or theme variations
- Local themes inherit from parent themes and can override specific variables
- Several `isRoot` themes can be mounted at once, such as a color theme at the app root and a
  typography theme next to it. Each adds its own variables at `:root`; where two set the same
  variable, the inner or later-mounted one wins, as with nested local themes, and unmounting one
  removes only its own variables

### CSS Variable Naming

- All Bulma CSS variables follow the `--bulma-*` naming convention
- Named props exist for the scheme and color variables only (like `primaryH`); every other variable, typography and radius included, goes through `bulmaVars`
- `bulmaVars` keys are the full variable names (`'--bulma-family-primary'`), not camelCase
- `bulmaVars` also accepts the scheme surface variables — `--bulma-scheme-main`, `--bulma-scheme-main-bis`, `--bulma-scheme-main-ter`, `--bulma-scheme-invert`, `--bulma-scheme-invert-bis`, `--bulma-scheme-invert-ter` — so overriding `--bulma-scheme-main-bis`/`-ter` re-tints every scheme-background band (e.g., `<Section bgColor="scheme-main-bis">`) at once
- `bulmaVars` also accepts each color's label and text lightnesses, `--bulma-<color>-invert-l` and `--bulma-<color>-on-scheme-l`, which a new trio does not move. On a root theme the on-scheme ones take a value per scheme (see [Label and Text Lightnesses](#label-and-text-lightnesses))
- `bulmaVars` also accepts `--bulma-shadow` (plus `--bulma-shadow-h`/`-s`/`-l`) — the upstream token that `.box`, `.card`, `.dropdown`, and `.panel` derive their own shadow variables from. Those selectors re-declare their derived variable (e.g. `--bulma-box-shadow`) on themselves, so setting it from an ancestor `Theme` is only inherited and never wins; overriding `--bulma-shadow` itself is the one override that cascades. There is no individual `shadow` prop for this — `shadow` already names the unrelated `shadowless` helper class — so reach it through `bulmaVars`

### Performance Considerations

- Prefer setting themes at higher levels in your component tree rather than deeply nested
- CSS variables are inherited, so child themes only need to override specific variables

### Color System

- Bulma uses HSL (Hue, Saturation, Lightness) for its color system
- Hue values range from 0-360 (color wheel degrees)
- Saturation and Lightness are typically percentages (e.g., '50%')
- The scheme variables control the base color relationships

---

## API Reference

### Named Props and `bulmaVars`

`ThemeProps` has a named, camelCase prop for each scheme and color variable, listed under
[CSS Variable Props](#css-variable-props). Each converts to its CSS variable by the same rule:

```
propName → --bulma-prop-name
```

- `primaryH` → `--bulma-primary-h`
- `schemeS` → `--bulma-scheme-s`
- `lightL` → `--bulma-light-l`
- `hoverBackgroundLDelta` → `--bulma-hover-background-l-delta`

Every other variable (typography, radius, spacing, and the rest) has no named prop in
`ThemeProps` and goes through `bulmaVars`, keyed by its full `--bulma-*` name. JavaScript code
that passes one as a camelCase prop (`familyPrimary`) may still render, but it is outside the
typed API, so move it to `bulmaVars`:

```tsx
<Theme
  isRoot
  primaryH="350"
  primaryS="73%"
  primaryL="44%"
  bulmaVars={{
    '--bulma-primary-invert-l': '100%',
    '--bulma-radius': '2px',
    '--bulma-radius-small': '1px',
    '--bulma-family-primary': '"IBM Plex Sans", system-ui, sans-serif',
    '--bulma-family-code': '"IBM Plex Mono", ui-monospace, monospace',
  }}
>
  <App />
</Theme>
```

Some of those names are already helper props, so they cannot double as CSS-variable props:

- `radius` is the border radius helper, as on other components, so `<Theme radius="radiusless">`
  adds `is-radiusless` to the wrapper. On a Theme it also sets `--bulma-radius` to `0`, so what
  is inside the Theme loses its radius too; under `isRoot` it writes that at `:root`, squaring
  everything on the page that takes its radius from it. The sizes (`small`, `normal`, `large`,
  `rounded`) add their `has-radius-*` class to the wrapper and set no variable, so they round
  the wrapper and leave what is inside alone; under `isRoot` there is no wrapper, so they do
  nothing and warn in development. Set any other `--bulma-radius` through
  `bulmaVars`. `<Theme radius="2px" />` is a type error; in JavaScript it still sets
  `--bulma-radius`, which is how the prop used to behave, but that route is deprecated and logs
  a warning in development.
- `shadow` is the `shadowless` helper. Set `--bulma-shadow` through `bulmaVars`.
- `columnGap` is the column gap helper, as on other components, so `<Theme columnGap="2">`
  adds `is-column-gap-2` to the wrapper and sets no variable; under `isRoot` there is no wrapper,
  so it does nothing and warns in development. Set the columns gutter, `--bulma-column-gap`,
  through `bulmaVars`. Before the gap helpers, JavaScript could pass `columnGap` to set that
  variable. A string that is not a gap step (`columnGap="1rem"`) still does, through a
  deprecated route that logs a warning in development, but a gap step does not:
  `columnGap="0"`, which used to zero the gutters inside the Theme, now adds `is-column-gap-0`
  to the wrapper.

### Props vs bulmaVars

You can set the scheme and color variables in two ways:

1. **Named Props** (recommended where one exists):

   ```tsx
   <Theme
     primaryH="262"
     primaryS="52%"
     primaryL="56%"
     bulmaVars={{ '--bulma-primary-invert-l': '100%' }} // the label has no named prop
   >
     <App />
   </Theme>
   ```

2. **bulmaVars Object** (for every other variable, or when you have many to set):

   ```tsx
   <Theme
     bulmaVars={{
       '--bulma-primary-h': '262',
       '--bulma-primary-s': '52%',
       '--bulma-primary-l': '56%',
       '--bulma-primary-invert-l': '100%',
       '--bulma-block-spacing': '2rem',
     }}
   >
     <App />
   </Theme>
   ```

3. **Combined** (props take precedence over bulmaVars):
   ```tsx
   <Theme
     primaryH="262" // This takes precedence
     bulmaVars={{
       '--bulma-primary-h': '180', // This is overridden
       '--bulma-primary-invert-l': '100%',
       '--bulma-block-spacing': '2rem',
     }}
   >
     <App />
   </Theme>
   ```

### TypeScript Support

`bulmaVars` is typed as a partial record keyed by the union of every variable `Theme` accepts.
Write it as an object literal and your editor autocompletes the keys and flags a misspelled or
unsupported one as a type error. A separately declared object only has to share one valid key
to typecheck, so a typo in it is silently dropped; annotate it with
`satisfies ThemeProps['bulmaVars']` to keep the check:

```tsx
<Theme
  primaryH="262"
  bulmaVars={{
    '--bulma-primary-invert-l': '100%',
    '--bulma-block-spacing': '2rem', // start typing '--bulma-' to list the rest
  }}
>
  <App />
</Theme>
```

---

## See Also

- [ConfigProvider](./config.md) - For class prefixing and configuration
- [useBulmaClasses](./usebulmaclasses.md) - For applying Bulma helper classes
- [Bulma CSS Variables Documentation](https://bulma.io/documentation/features/css-variables/) - Official Bulma CSS variables reference

---

## Props

| Prop        | Type                                                          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ----------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `children`  | `ReactNode`                                                   | **Required.** The child components to apply the theme to.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `className` | `string`                                                      | Additional CSS classes for the theme wrapper. A root theme has no wrapper, so under `isRoot` it does nothing and warns in development.                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `isRoot`    | `boolean`                                                     | When `true`, applies CSS variables globally at `:root` level. When `false` (default), applies variables only to the wrapper div. Several root themes compose; an inner or later-mounted one wins a variable they share. The variables are written before the browser paints the theme's content, and a server render doesn't include them. A root theme renders no wrapper, so `className` and the helper props, such as `m` or `shadow`, do nothing on it and warn in development.                                                                                                        |
| `colorMode` | `'light' \| 'dark' \| 'system'`                               | Sets Bulma's light/dark scheme by writing the `data-theme` attribute on `<html>`, plus `data-<prefix>theme` inside a `ConfigProvider` with a `classPrefix`. If the prefix cannot form an attribute name, `'light'` and `'dark'` write only `data-theme` and warn in development. Always global (even on a scoped `Theme`). `'system'` removes them so Bulma follows the OS `prefers-color-scheme`. Once a color mode control or `useColorMode` has run on the page, `'system'` shows the visitor's choice instead, or a scheme `<html>` pins. Omit to leave the current setting untouched. |
| `bulmaVars` | `ThemeProps['bulmaVars']`                                     | Object mapping Bulma CSS variable names to string values (e.g., `{'--bulma-primary-h': '210'}`). Keys are limited to the `BulmaVars` type; anything else is not applied. Each color's `--bulma-<color>-on-scheme-l` also takes `{ light, dark }` on a root theme, as [Label and Text Lightnesses](#label-and-text-lightnesses) says. A variable Bulma declares on the component itself changes nothing from here and warns in development; see [Which Variables a Theme Can Change](#which-variables-a-theme-can-change).                                                                  |
| `columnGap` | [`BulmaGapStep`](./valid-values.md)                           | The column gap helper: a gap step adds `is-column-gap-<step>` to the wrapper div and sets no variable, so under `isRoot` it does nothing and warns in development. Set `--bulma-column-gap` through `bulmaVars`. Any other string still sets `--bulma-column-gap`, a deprecated route that warns in development.                                                                                                                                                                                                                                                                           |
| `radius`    | `'radiusless' \| 'small' \| 'normal' \| 'large' \| 'rounded'` | The border radius helper. `radiusless` adds `is-radiusless` to the wrapper div and sets `--bulma-radius` to `0`, at `:root` under `isRoot`. The sizes add their `has-radius-*` class to the wrapper and set no variable, so under `isRoot` they do nothing and warn in development. Any other string still sets `--bulma-radius`, a deprecated route that warns in development.                                                                                                                                                                                                            |

### CSS Variable Props

The Theme component accepts individual CSS variable props that correspond to Bulma's design tokens. These props are automatically converted to their corresponding CSS custom properties (e.g., `primaryH` → `--bulma-primary-h`).

#### Scheme Variables

| Prop                     | Type     | Description                                       | CSS Variable                        |
| ------------------------ | -------- | ------------------------------------------------- | ----------------------------------- |
| `schemeH`                | `string` | Base hue for the color scheme (0-360)             | `--bulma-scheme-h`                  |
| `schemeS`                | `string` | Base saturation for the color scheme (percentage) | `--bulma-scheme-s`                  |
| `lightL`                 | `string` | Lightness value for light backgrounds             | `--bulma-light-l`                   |
| `lightInvertL`           | `string` | Inverted lightness for light backgrounds          | `--bulma-light-invert-l`            |
| `darkL`                  | `string` | Lightness value for dark backgrounds              | `--bulma-dark-l`                    |
| `darkInvertL`            | `string` | Inverted lightness for dark backgrounds           | `--bulma-dark-invert-l`             |
| `softL`                  | `string` | Lightness value for soft colors                   | `--bulma-soft-l`                    |
| `boldL`                  | `string` | Lightness value for bold colors                   | `--bulma-bold-l`                    |
| `softInvertL`            | `string` | Inverted lightness for soft colors                | `--bulma-soft-invert-l`             |
| `boldInvertL`            | `string` | Inverted lightness for bold colors                | `--bulma-bold-invert-l`             |
| `hoverBackgroundLDelta`  | `string` | Lightness delta for hover background states       | `--bulma-hover-background-l-delta`  |
| `activeBackgroundLDelta` | `string` | Lightness delta for active background states      | `--bulma-active-background-l-delta` |
| `hoverBorderLDelta`      | `string` | Lightness delta for hover border states           | `--bulma-hover-border-l-delta`      |
| `activeBorderLDelta`     | `string` | Lightness delta for active border states          | `--bulma-active-border-l-delta`     |
| `hoverColorLDelta`       | `string` | Lightness delta for hover text color states       | `--bulma-hover-color-l-delta`       |
| `activeColorLDelta`      | `string` | Lightness delta for active text color states      | `--bulma-active-color-l-delta`      |
| `hoverShadowADelta`      | `string` | Alpha delta for hover shadow states               | `--bulma-hover-shadow-a-delta`      |
| `activeShadowADelta`     | `string` | Alpha delta for active shadow states              | `--bulma-active-shadow-a-delta`     |

#### Color Variables

| Prop       | Type     | Description                           | CSS Variable        |
| ---------- | -------- | ------------------------------------- | ------------------- |
| `primaryH` | `string` | Primary color hue (0-360)             | `--bulma-primary-h` |
| `primaryS` | `string` | Primary color saturation (percentage) | `--bulma-primary-s` |
| `primaryL` | `string` | Primary color lightness (percentage)  | `--bulma-primary-l` |
| `linkH`    | `string` | Link color hue (0-360)                | `--bulma-link-h`    |
| `linkS`    | `string` | Link color saturation (percentage)    | `--bulma-link-s`    |
| `linkL`    | `string` | Link color lightness (percentage)     | `--bulma-link-l`    |
| `infoH`    | `string` | Info color hue (0-360)                | `--bulma-info-h`    |
| `infoS`    | `string` | Info color saturation (percentage)    | `--bulma-info-s`    |
| `infoL`    | `string` | Info color lightness (percentage)     | `--bulma-info-l`    |
| `successH` | `string` | Success color hue (0-360)             | `--bulma-success-h` |
| `successS` | `string` | Success color saturation (percentage) | `--bulma-success-s` |
| `successL` | `string` | Success color lightness (percentage)  | `--bulma-success-l` |
| `warningH` | `string` | Warning color hue (0-360)             | `--bulma-warning-h` |
| `warningS` | `string` | Warning color saturation (percentage) | `--bulma-warning-s` |
| `warningL` | `string` | Warning color lightness (percentage)  | `--bulma-warning-l` |
| `dangerH`  | `string` | Danger color hue (0-360)              | `--bulma-danger-h`  |
| `dangerS`  | `string` | Danger color saturation (percentage)  | `--bulma-danger-s`  |
| `dangerL`  | `string` | Danger color lightness (percentage)   | `--bulma-danger-l`  |

#### Shadow Variables

Reachable only through `bulmaVars` — there is no individual prop, since `shadow` already names
the `BulmaOtherProps` `shadowless` helper class. As noted above, `--bulma-shadow` is the one
override that cascades into `.box`/`.card`/`.dropdown`/`.panel` shadows.

| CSS Variable       | Description                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| `--bulma-shadow-h` | Shadow color hue (0-360)                                                                              |
| `--bulma-shadow-s` | Shadow color saturation (percentage)                                                                  |
| `--bulma-shadow-l` | Shadow color lightness (percentage)                                                                   |
| `--bulma-shadow`   | The full shadow value that `.box`/`.card`/`.dropdown`/`.panel` derive their own shadow variables from |

#### Which Variables a Theme Can Change

`bulmaVars` takes any key of the `BulmaVars` type. Write it as an object literal and your editor
lists them as you type `'--bulma-'`. Not every one of those keys does something from a `Theme`,
though, and the reason is where Bulma declares the variable.

A `Theme` writes its variables on its wrapper `div`, or at `:root` under `isRoot`. A component
inherits them from there only if it declares no value of its own, because an element's own
declaration always beats an inherited one.

- **Global variables reach everything under the Theme.** Bulma declares the scheme, color and
  shadow variables above, and the typography, radius, spacing and timing tokens (such as
  `--bulma-family-primary` and `--bulma-radius`), on `:root`. Set them on a `Theme`, or on any
  ancestor. Some of them Bulma also declares again on one component, which keeps its own value
  while everything else takes the Theme's. That component's API page lists the variable as
  declared on it.
- **Component variables have to be set on the component.** Where Bulma declares a variable on
  the component's own element, as it does `--bulma-card-radius`, `--bulma-tag-h` and
  `--bulma-delete-dimensions`, a value a `Theme` sets never reaches it. Those keys are still
  accepted, so existing code keeps compiling, but they change nothing, and `Theme` logs a
  warning in development naming them. Set them on the component instead, with
  `className` (a class in your own stylesheet) or the `style` prop, or at build time through
  [Sass](../../guides/features/sass-customization.md).

Each component's API page lists its variables under **CSS & Sass Variables** and says where Bulma
declares them, so check there before reaching for a `Theme`. The
[shadow note](#css-variable-naming) above is the same rule in action: `--bulma-box-shadow` lives on
`.box`, so the way to change box shadows from a `Theme` is the global `--bulma-shadow` they derive
from.

The Theme component also supports all [Bulma helper class props](./usebulmaclasses.md) for styling the wrapper element.
