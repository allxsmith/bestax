---
title: ColorModeSwitch
sidebar_label: ColorModeSwitch
description: The `ColorModeSwitch` component renders the light, dark and system choices as three segments, and remembers the one a visitor picks.
keywords:
  - dark mode
  - theme switcher
  - color scheme
  - prefers-color-scheme
  - ColorModeSwitch
---

# ColorModeSwitch

## Overview

<!-- bestax:generated overview -->

The `ColorModeSwitch` component renders the light, dark and system choices as three segments, and remembers the one a visitor picks.

<!-- /bestax:generated overview -->

Put it in a footer or on a settings page. System follows the OS setting, and changes with it while
the page is open. The next visit starts on the same choice.

It writes Bulma's scheme on the page itself, so there's no `Theme` to set up and no state to hold.
For one button in a navbar, use [`ColorModeToggle`](./colormodetoggle.md). For a control of your own,
use [`useColorMode`](../helpers/usecolormode.md), the hook both are built on.

:::note Why there's no live demo here

It changes the whole page, so it would flip this site rather than the example.
[Try it in Storybook](https://bestax.io/storybook/?path=/story/components-colormodeswitch--default).

:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { ColorModeSwitch } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Default ColorModeSwitch

```tsx
<ColorModeSwitch />
```

Add [`getColorModeScript`](../helpers/getcolormodescript.md) to the page's `<head>` too. Without it, a
visitor whose choice isn't their OS's can see the other scheme for a moment as the page loads.

### In a Footer

`size="small"` keeps the three words on one row on the narrowest phones. At the default size, or with
longer words in another language, they can wrap onto a second row there, as any
`SegmentedControl` does. [Glyphs alone](#glyphs-alone) take the least room.

```tsx
<Footer>
  <ColorModeSwitch size="small" isCentered />
</Footer>
```

### Glyphs Alone

`showLabel={false}` leaves the words out, where there's little room. Each segment is still named by
its word.

```tsx
<ColorModeSwitch showLabel={false} />
```

### Your Own Words

| Label    | Default          | Used for                                                            |
| -------- | ---------------- | ------------------------------------------------------------------- |
| `group`  | `'Color scheme'` | The group's name. An `aria-label` or `aria-labelledby` replaces it. |
| `light`  | `'Light'`        | The light choice.                                                   |
| `dark`   | `'Dark'`         | The dark choice.                                                    |
| `system` | `'System'`       | The choice that follows the OS.                                     |

```tsx
<ColorModeSwitch
  labels={{
    group: 'Thème',
    light: 'Clair',
    dark: 'Sombre',
    system: 'Système',
  }}
/>
```

### Your Own Icons

The sun, the moon and the screen are drawn as SVG, so they need no icon font. `icons` replaces any of
them. A string is an [`Icon`](../elements/icon.md) name from the library `ConfigProvider` sets, and
anything else goes inside an `Icon`.

```tsx
<ColorModeSwitch icons={{ system: 'circle-half-stroke' }} />
```

### Colors and Sizes

It takes everything a [`SegmentedControl`](./segmentedcontrol.md) takes for its look.

```tsx
<>
  <ColorModeSwitch size="small" color="primary" />
  <ColorModeSwitch hasAddons={false} />
</>
```

### On a Settings Page

A visible heading can name the group.

```tsx
<>
  <Title as="h2" size="5" id="appearance">
    Appearance
  </Title>
  <ColorModeSwitch aria-labelledby="appearance" />
</>
```

### A Key of Your Own

The choice is saved in `localStorage` under `theme`. Set `storageKey` when another app on the same
origin uses that name, and give every control, the hook and the script the same one.

```tsx
<ColorModeSwitch storageKey="tallypost-mode" />
```

---

## Which One Is Checked

The one the visitor picked. Until they pick, it's System, or the scheme the page pins on `<html>` when
it pins one. Picking System on such a page takes the pinned scheme off, and that choice is remembered
too.

A server can't know a visitor's choice, so server-rendered HTML always has System checked. A visitor
who picked another sees that until React hydrates.

[`useColorMode`](../helpers/usecolormode.md#what-it-writes) says what's written on the page and what's
stored.

---

## Accessibility

- **A named radio group:** the row is a `radiogroup` named "Color scheme", and each choice is a
  `radio` with `aria-checked`, so a screen reader says which one is picked.
- **Keyboard:** it's one tab stop. The arrow keys, <kbd>Home</kbd> and <kbd>End</kbd> move and pick,
  so the page changes as they go, as
  [`SegmentedControl`](./segmentedcontrol.md#keyboard) describes.
- **Not by color alone:** the picked segment is filled, a change in lightness and not only in hue, and
  `aria-checked` says so too.
- **Glyphs alone, it's still named:** with `showLabel` off, each segment has its word as
  `aria-label`.
- **Forced colors:** the picked segment is drawn in the system's highlight colors, which needs
  bestax's CSS. Windows' contrast themes choose the page's colors themselves, so a choice may change
  little there.

---

## Related Components

- [`ColorModeToggle`](./colormodetoggle.md): One button that flips light and dark.
- [`useColorMode`](../helpers/usecolormode.md): The hook it's built on.
- [`getColorModeScript`](../helpers/getcolormodescript.md): The script for the first paint.
- [`SegmentedControl`](./segmentedcontrol.md): The row it renders through.
- [`Theme`](../helpers/theme.md): Colors and other variables for the page or a part of it.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, display, etc.

---

## Additional Resources

- [Storybook: ColorModeSwitch Stories](https://bestax.io/storybook/?path=/story/components-colormodeswitch--default)
- [WAI-ARIA APG: Radio Group Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/radio/)
- [Bulma: Dark Mode](https://bulma.io/documentation/features/dark-mode/)

---

## Props

<!-- bestax:generated props -->

| Prop              | Type                                                                            | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ----------------- | ------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storageKey`      | `string`                                                                        | `'theme'` | The `localStorage` key the choice is saved under. Give `useColorMode`, every other control and `getColorModeScript` the same one.                                                                                                                                                                                                                                                                                                                                                      |
| `showLabel`       | `boolean`                                                                       | `true`    | Shows each choice's word beside its glyph. Turned off, each is a glyph alone, named by its word through `aria-label`.                                                                                                                                                                                                                                                                                                                                                                  |
| `labels`          | `{ group?: string; light?: string; dark?: string; system?: string }`            | —         | Translations for the three choices and the group's name.                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `icons`           | `{ light?: React.ReactNode; dark?: React.ReactNode; system?: React.ReactNode }` | —         | Glyphs of your own, in place of the sun, the moon and the screen, which are drawn as SVG and need no icon font.                                                                                                                                                                                                                                                                                                                                                                        |
| `color`           | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` | `'link'`  | The checked segment's fill. The others are plain buttons, so the fill is the difference people see. Takes the same colors as `ToggleButton`, for the same reason: `white`, `light`, `dark` and `black` fill about as light or dark as a plain button already is in one theme or the other. Forced colors (Windows' contrast themes) replaces the fill, so there the checked segment is drawn in the system's highlight colors instead, whatever the `color`, which needs bestax's CSS. |
| `size`            | `'small'` \| `'medium'` \| `'large'`                                            | —         | Size of every segment, through Bulma's `are-<size>` on the row.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `hasAddons`       | `boolean`                                                                       | `true`    | Joins the segments into one row with no gap between them, Bulma's `has-addons`. Set it to `false` for separate buttons.                                                                                                                                                                                                                                                                                                                                                                |
| `isCentered`      | `boolean`                                                                       | `false`   | Centers the row.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isRight`         | `boolean`                                                                       | `false`   | Aligns the row to the right.                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `className`       | `string`                                                                        | —         | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ref`             | `React.Ref<HTMLDivElement>`                                                     | —         | Ref forwarded to the row's `<div>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `aria-label`      | `string`                                                                        | —         | Names the group for a screen reader. Without it or `aria-labelledby`, the name is `labels.group`, or "Color scheme".                                                                                                                                                                                                                                                                                                                                                                   |
| `aria-labelledby` | `string`                                                                        | —         | The id of a visible heading or label that names the group, in place of `aria-label`.                                                                                                                                                                                                                                                                                                                                                                                                   |
| `...`             | All standard `<div>` attributes and Bulma helper props                          | —         | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                      |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

`ColorModeSwitch` registers none of its own. Its segments are Bulma's `.button`, so they take
[`Button`'s variables](../elements/button.md#css--sass-variables).
