---
title: useColorMode
sidebar_label: useColorMode
description: useColorMode keeps a visitor's light, dark or system choice between visits, and gives the scheme on screen and the function that changes it.
keywords:
  - dark mode
  - color scheme
  - prefers-color-scheme
  - useColorMode
---

# useColorMode

## Overview

`useColorMode` keeps the visitor's light, dark or system choice between visits, and gives the scheme on screen and the function that changes it.

It's what [`ColorModeToggle`](../components/colormodetoggle.md) and
[`ColorModeSwitch`](../components/colormodeswitch.md) are built on. Use it for a control of your
own, or to read the scheme on screen, to pick a logo or a map style.

---

## Import

```tsx
import { useColorMode } from '@allxsmith/bestax-bulma';
```

---

## Usage

### A Control of Your Own

`colorMode` is what the visitor picked, `scheme` is what they see, and `setColorMode` changes both.

```tsx
function ModeMenu() {
  const { colorMode, scheme, setColorMode } = useColorMode();

  return (
    <>
      <Paragraph mb="3">
        You picked {colorMode}, so the page is {scheme}.
      </Paragraph>
      <Buttons>
        <Button onClick={() => setColorMode('light')}>Light</Button>
        <Button onClick={() => setColorMode('dark')}>Dark</Button>
        <Button onClick={() => setColorMode('system')}>System</Button>
      </Buttons>
    </>
  );
}
```

There's no live demo here, because the hook changes the whole page: it would flip this site rather
than the example. The
[Storybook story](https://bestax.io/storybook/?path=/story/helpers-usecolormode--default) is one to
try.

### An App With No Control on Every Page

The hook works while something on the page uses it, and the controls count. An app that shows a
control on its settings page only calls the hook once near its root, so every page has the choice.

```tsx
function App() {
  useColorMode();

  return <Pages />;
}
```

### A Key of Your Own

The choice is saved in `localStorage` under `theme`. When another app on the same origin uses that
name, set `storageKey`, and give the same one to the controls and to
[`getColorModeScript`](./getcolormodescript.md).

```tsx
const { colorMode } = useColorMode({ storageKey: 'tallypost-mode' });
```

Use one key in a page. Each key keeps a choice of its own, but the page has one scheme, so two keys
overwrite each other and the last one picked wins. That warns in development.

---

## What It Writes

- **On `<html>`:** Bulma's `data-theme`, `light` or `dark`, and no attribute for `system`, so Bulma
  follows the OS. Under a `ConfigProvider` `classPrefix` it writes the attribute a prefixed
  stylesheet reads as well, such as `data-bestax-theme`.
- **In `localStorage`:** `light`, `dark` or `system` under the `storageKey`, only once the visitor
  picks one. Nothing else is stored, and nothing is sent anywhere. Where storage is blocked or full,
  the choice lasts until the page reloads.

Until the visitor picks, it writes nothing. A page that pins a scheme on `<html>` keeps it, and the
hook reports the pinned one as the mode.

When another tab clears the storage, as a sign-out might, the page keeps its scheme until it reloads.

It follows other tabs, the OS setting while the choice is `system`, and anything else that changes
the attribute.

---

## With `Theme`

It needs no [`Theme`](./theme.md). In an app that has one for its colors, leave `colorMode` off:

```tsx
<Theme isRoot primaryH="265" primaryS="65%" primaryL="55%">
  <App />
</Theme>
```

Passing the mode on, `<Theme isRoot colorMode={colorMode}>`, works and changes nothing, and so does a
root `Theme` with `colorMode="system"`: a light or dark the visitor picked shows through it. If the
only control loads later, in a `React.lazy` chunk say, that `Theme` takes the scheme off until it
does, so [call the hook near the root](#an-app-with-no-control-on-every-page) too. The same goes for a
route with a system `Theme` and no control, when a visitor opens it first.

A `Theme` fixed to `light` or `dark`, for one dark page say, shows its own scheme when it mounts, and
keeps it when they pick another in a second tab. When it unmounts, the page goes back to what the
visitor picked. A choice they make on the page itself shows at once.

---

## Server Rendering

A server can't read `localStorage`, so a server render, and the first render in the browser, say
`system` and `light`. They match, so there's no hydration mismatch, and the hook corrects itself
before the browser paints what React rendered.

The page can paint before React runs at all, though. [`getColorModeScript`](./getcolormodescript.md)
gives you the script that puts the saved choice on the page first.

Text or an icon that depends on the mode is in the server's HTML too, and that can't know the
visitor's choice either. It shows `system` and `light` until React hydrates. Leave it out until then
with [`ClientOnly`](./clientonly.md) if it matters.

---

## Accessibility

- Name a control for what it does: "Switch to dark mode" on a button that flips the scheme, or a
  named group with the current choice marked. `ColorModeToggle` and `ColorModeSwitch` do each.
- Offer `system`, or leave the page on it until someone picks. It's the setting a person has already
  made for every site.
- Check your own colors in both schemes.
  [Dark Mode & Contrast](../../guides/features/css-variables.md#dark-mode--contrast) says how.

---

## Related Components

- [`ColorModeToggle`](../components/colormodetoggle.md): One button that flips light and dark.
- [`ColorModeSwitch`](../components/colormodeswitch.md): Light, dark and system as three segments.
- [`getColorModeScript`](./getcolormodescript.md): The script for the first paint.
- [`Theme`](./theme.md): Colors and other variables, and a fixed `colorMode`.

---

## Additional Resources

- [Storybook: useColorMode Stories](https://bestax.io/storybook/?path=/story/helpers-usecolormode--default)
- [MDN: prefers-color-scheme](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-color-scheme)
- [Bulma: Dark Mode](https://bulma.io/documentation/features/dark-mode/)

---

## API

```tsx
function useColorMode(options?: { storageKey?: string }): {
  colorMode: 'light' | 'dark' | 'system';
  scheme: 'light' | 'dark';
  setColorMode: (colorMode: 'light' | 'dark' | 'system') => void;
};
```

| Option       | Type     | Default   | Description                                    |
| ------------ | -------- | --------- | ---------------------------------------------- |
| `storageKey` | `string` | `'theme'` | The `localStorage` key the choice is saved in. |

| Returns        | Type                                                 | Description                                                                                |
| -------------- | ---------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `colorMode`    | `'light'` \| `'dark'` \| `'system'`                  | What the visitor picked. Before that, the scheme the page pins on `<html>`, or `'system'`. |
| `scheme`       | `'light'` \| `'dark'`                                | The scheme on screen, whichever way it got there.                                          |
| `setColorMode` | `(colorMode: 'light' \| 'dark' \| 'system') => void` | Saves a choice and puts it on the page. The same function from render to render.           |
