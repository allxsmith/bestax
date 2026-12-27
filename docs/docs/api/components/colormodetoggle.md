---
title: ColorModeToggle
sidebar_label: ColorModeToggle
description: The `ColorModeToggle` component renders one icon button that switches the page between light and dark, and remembers the choice.
keywords:
  - dark mode
  - theme toggle
  - color scheme
  - ColorModeToggle
---

# ColorModeToggle

## Overview

<!-- bestax:generated overview -->

The `ColorModeToggle` component renders one icon button that switches the page between light and dark, and remembers the choice.

<!-- /bestax:generated overview -->

Put it in a navbar. On a light page it's a moon, and a press makes the page dark. On a
dark page it's a sun, and a press makes it light. The next visit starts on the same choice.

It writes Bulma's scheme on the page itself, so there's no `Theme` to set up and no state to hold.
To offer the OS setting as a third choice, use [`ColorModeSwitch`](./colormodeswitch.md). For a
control of your own, use [`useColorMode`](../helpers/usecolormode.md), the hook both are built on.

:::note Why there's no live demo here

It changes the whole page, so it would flip this site rather than the example.
[Try it in Storybook](https://bestax.io/storybook/?path=/story/components-colormodetoggle--default).

:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { ColorModeToggle } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Default ColorModeToggle

```tsx
<ColorModeToggle />
```

Add [`getColorModeScript`](../helpers/getcolormodescript.md) to the page's `<head>` too. Without it, a
visitor whose choice isn't their OS's can see the other scheme for a moment as the page loads.

### In a Navbar

In `Navbar.Brand` it's always in view. Phones hide `Navbar.Menu` behind a
[`Navbar.Burger`](./navbar.md), so a toggle there is a press further away.

```tsx
<Navbar aria-label="Site">
  <Navbar.Brand>
    <Navbar.Item href="/">Tallypost</Navbar.Item>
    <Navbar.Item as="div">
      <ColorModeToggle />
    </Navbar.Item>
  </Navbar.Brand>
</Navbar>
```

### With a Switch in the Footer

Any number of controls can share a page. They read one choice, so they always agree.

```tsx
<>
  <ColorModeToggle />
  <Footer>
    <ColorModeSwitch size="small" isCentered />
  </Footer>
</>
```

### Your Own Words

`labels` holds the button's name in each state. `dark` names it on a light page, when a press makes
the page dark, and `light` the other way round.

```tsx
<ColorModeToggle
  labels={{ light: 'Passer en mode clair', dark: 'Passer en mode sombre' }}
/>
```

### Your Own Icons

The sun and the moon are drawn as SVG, so they need no icon font. `icons` replaces them, each keyed
by the scheme a press gives. A string is an [`Icon`](../elements/icon.md) name from the library
`ConfigProvider` sets, and anything else goes inside an `Icon`.

```tsx
<ColorModeToggle icons={{ light: 'lightbulb', dark: 'moon' }} />
```

### Colors and Sizes

It takes everything an [`IconButton`](../elements/iconbutton.md) takes for its look.

```tsx
<Buttons>
  <ColorModeToggle size="small" />
  <ColorModeToggle color="white" isOutlined />
  <ColorModeToggle color="ghost" isRounded />
</Buttons>
```

### A Key of Your Own

The choice is saved in `localStorage` under `theme`. Set `storageKey` when another app on the same
origin uses that name, and give every control, the hook and the script the same one.

```tsx
<ColorModeToggle storageKey="tallypost-mode" />
```

### Stopping a Switch

Your `onClick` runs first, and calling `preventDefault()` in it stops the switch.

```tsx
<ColorModeToggle
  onClick={event => {
    if (isPrinting) event.preventDefault();
  }}
/>
```

---

## What a Press Does

It flips the scheme on screen, so the first press always changes the page, whether the scheme came
from an earlier choice, from the OS or from a page that pins one. It picks light or dark, and the
page no longer follows the OS after that.

A server can't know a visitor's choice, so server-rendered HTML always has the moon and "Switch to
dark mode". A visitor on a dark page sees that until React hydrates, and the right one after it.

[`useColorMode`](../helpers/usecolormode.md#what-it-writes) says what's written on the page and what's
stored.

---

## Accessibility

- **The name says what a press does:** "Switch to dark mode", then "Switch to light mode". It changes
  with the state, so there's no `aria-pressed`, which would say the same thing twice.
- **Focus stays on the button** after a press, so a second press undoes the first.
- **The glyph is decorative:** it's `aria-hidden="true"`, and the name carries the meaning.
- **Keyboard:** it's a native `<button type="button">`, so <kbd>Enter</kbd> and <kbd>Space</kbd> press
  it, and inside a form it doesn't submit it. A `type` you pass replaces that.
- **A tooltip of your own:** sighted visitors see only the glyph. Wrap it in a
  [`Tooltip`](./tooltip.md) to show words, or use `ColorModeSwitch`, which has them.
- **Forced colors:** the glyph is drawn in `currentColor`, so it takes the system's button text color.
  Windows' contrast themes choose the page's colors themselves, so a press may change little there.

---

## Related Components

- [`ColorModeSwitch`](./colormodeswitch.md): Light, dark and system as three segments.
- [`useColorMode`](../helpers/usecolormode.md): The hook it's built on.
- [`getColorModeScript`](../helpers/getcolormodescript.md): The script for the first paint.
- [`IconButton`](../elements/iconbutton.md): The button it renders through.
- [`Theme`](../helpers/theme.md): Colors and other variables for the page or a part of it.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, display, etc.

---

## Additional Resources

- [Storybook: ColorModeToggle Stories](https://bestax.io/storybook/?path=/story/components-colormodetoggle--default)
- [Bulma: Dark Mode](https://bulma.io/documentation/features/dark-mode/)
- [MDN: prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)

---

## Props

<!-- bestax:generated props -->

| Prop          | Type                                                                                                                                                        | Default   | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `storageKey`  | `string`                                                                                                                                                    | `'theme'` | The `localStorage` key the choice is saved under. Give `useColorMode`, every other control and `getColorModeScript` the same one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `labels`      | `{ light?: string; dark?: string }`                                                                                                                         | —         | Translations for the button's name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `icons`       | `{ light?: React.ReactNode; dark?: React.ReactNode }`                                                                                                       | —         | Glyphs of your own, in place of the sun and the moon, which are drawn as SVG and need no icon font.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `color`       | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'white'` \| `'light'` \| `'dark'` \| `'black'` \| `'text'` \| `'ghost'` | —         | Bulma color variant for the button. `ghost` renders a link-like button; `text` renders a minimal text-only button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `size`        | `'small'` \| `'normal'` \| `'medium'` \| `'large'`                                                                                                          | —         | Size of the button.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isLight`     | `boolean`                                                                                                                                                   | `false`   | Applies the light variant of a colored button, such as `primary`'s. Bulma gives the grayscale colors none, so with no `color`, or with `white` or `black`, `isLight` gives the light button, as `color="light"` does, and `light` or `dark` with `isLight` looks the same as without it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `isRounded`   | `boolean`                                                                                                                                                   | `false`   | Makes the button rounded.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `isLoading`   | `boolean`                                                                                                                                                   | `false`   | Displays a loading spinner, with everything inside the button hidden behind it, in forced colors (Windows' contrast themes) too, and holds the button still: a click, Enter or Space does nothing, so `onClick` doesn't run, a submit button doesn't submit its form and a click on a link doesn't follow its `href`, until it's cleared. A link drops a middle click too, so that doesn't open it and its `onAuxClick` doesn't run. A custom `as` component gets those dropped clicks as its `onClick` and `onAuxClick`, so it holds still as far as it acts through them. Set it while an action is in progress, so nobody sends it twice. The button carries `aria-busy` and `aria-disabled` meanwhile, so a screen reader can tell it won't respond, and stays focusable, so focus isn't lost, with Bulma's focus outline showing it from the keyboard. Under `prefers-reduced-motion: reduce` the spinner stops and stays drawn. Bulma alone stops only the pointer, hides only the label and takes away the shadow that shows a focused button, so the rest of the look needs bestax's CSS loaded. |
| `isStatic`    | `boolean`                                                                                                                                                   | `false`   | Draws Bulma's static look and stops the pointer. It doesn't change the element: a `<button>` with it is still a tab stop that a screen reader announces as a button and Enter and Space press, and in a form it's a submit button. A label that does nothing, such as "@gmail.com" beside an input in a `Field` with addons, is a `Button` rendered `as="span"`, which Tab skips and a screen reader reads as text.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `isFullwidth` | `boolean`                                                                                                                                                   | `false`   | Makes the button full-width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isFullWidth` | `boolean`                                                                                                                                                   | `false`   | **Deprecated.** Use `isFullwidth` instead — `isFullwidth` wins if both are set. Makes the button full-width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `isOutlined`  | `boolean`                                                                                                                                                   | `false`   | Applies outlined styling (requires color). On the dark scheme, bestax's stylesheets draw the label and border at the lightness Bulma picks for the color's text on the page wherever that's lighter, so a dark color reads there. On a surface that stays light on both schemes, give the surface Bulma's `theme-light` class (with the class prefix in a prefixed build), which keeps what's inside it on the light scheme's values.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `isInverted`  | `boolean`                                                                                                                                                   | `false`   | Applies inverted styling (requires color).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `isFocused`   | `boolean`                                                                                                                                                   | `false`   | Applies focused styling (visual only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isActive`    | `boolean`                                                                                                                                                   | `false`   | Applies active styling (visual only), with no `aria-pressed`. For a button that stays pressed, use `ToggleButton`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `isHovered`   | `boolean`                                                                                                                                                   | `false`   | Applies hovered styling (visual only).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `isDisabled`  | `boolean`                                                                                                                                                   | `false`   | Disables the button. With the default `as`, the `<button>` gets the `disabled` attribute. With any other `as`, such as a link or a component of your own, it gets `aria-disabled` and `tabIndex={-1}` in its place, its `onClick` and `onAuxClick` don't run, and bestax's CSS draws it the way Bulma draws a disabled `<button>`, which Bulma alone doesn't. With `as="a"`, neither a click nor a middle click follows the `href`. The `href` stays, though, so a browser can still open the link without a click, such as from the context menu's "Open link in new tab".                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `className`   | `string`                                                                                                                                                    | —         | Custom class name.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `textColor`   | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                                     | —         | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `bgColor`     | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'`                                                                                     | —         | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `type`        | `'button'` \| `'submit'` \| `'reset'`                                                                                                                       | `button`  | `button` unless you pass `submit` or `reset`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `aria-label`  | `string`                                                                                                                                                    | —         | Replaces the name from `labels` in both states. A name that doesn't change can't say what a press does, so set `labels` instead.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `onClick`     | `React.MouseEventHandler<HTMLButtonElement>`                                                                                                                | —         | Runs before the switch. An `onClick` that calls `preventDefault()` stops it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ref`         | `React.Ref<HTMLButtonElement>`                                                                                                                              | —         | Ref forwarded to the `<button>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `...`         | All standard `<button>` attributes and Bulma helper props                                                                                                   | —         | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

`ColorModeToggle` registers none of its own. It renders Bulma's `.button`, so it takes
[`Button`'s variables](../elements/button.md#css--sass-variables).
