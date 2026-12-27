---
title: SkipLink
sidebar_label: SkipLink
description: The `SkipLink` component renders a link to the page's main content that shows only while it has focus, so a keyboard user can pass the navigation.
keywords:
  - skip link
  - skip to main content
  - skip navigation
  - SkipNavLink
  - bypass blocks
---

# SkipLink

## Overview

<!-- bestax:generated overview -->

The `SkipLink` component renders a link to the page's main content that shows only while it has focus, so a keyboard user can pass the navigation.

<!-- /bestax:generated overview -->

A keyboard user otherwise tabs through the whole navbar on each page before reaching what the page
is about. Render it first, give the main content an id and `tabIndex={-1}`, and the browser does the
rest: following the link scrolls to the content and moves the focus there, so the next Tab goes on
from it.

:::info
An [`AppFrame`](../layout/appframe.md) renders a skip link of its own, so a page in one doesn't
need this.
:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { SkipLink } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Put it before everything else on the page. It points at `#main-content`, so that's the id the main
content takes.

```tsx
import { Navbar, SkipLink } from '@allxsmith/bestax-bulma';

export default function App() {
  return (
    <>
      <SkipLink />
      <Navbar aria-label="Site">…</Navbar>
      <main id="main-content" tabIndex={-1}>
        …
      </main>
    </>
  );
}
```

### Try It

Click the button and press Shift+Tab: the link shows in the corner of the window. Press Enter, and
the focus moves to the content. The examples here run in a shadow root, where the browser doesn't
look for an id a link points at, so this one moves the focus [itself](#with-a-hash-router).

```tsx live
function Example() {
  const main = React.useRef<HTMLDivElement>(null);
  return (
    <>
      <SkipLink
        onClick={event => {
          event.preventDefault();
          main.current?.focus();
        }}
      />
      <Button mb="4">Start here</Button>
      <div id="main-content" tabIndex={-1} ref={main}>
        <Box>The main content</Box>
      </div>
    </>
  );
}
```

### The Target

`href` takes the id of the content when it isn't `main-content`.

```tsx
<SkipLink href="#article" />
<article id="article" tabIndex={-1}>…</article>
```

- **It needs `tabIndex={-1}`.** An element such as `<main>` can't take the focus without one. The
  page still scrolls to it, and the next Tab goes on from there, but nothing has the focus.
- **The browser may draw a focus ring around it.** It isn't a control, so you can take the ring off
  with `outline: none` in your CSS.
- **It can render later.** The browser looks for the id when the link is pressed, so content that's
  still loading works once it's on the page. Until then, and with an id that's nowhere on the page,
  the focus stays on the link. Put the id on an element that's there from the start, around the part
  that loads.

### Under a Sticky Header

A [`Navbar`](../components/navbar.md) with `fixed` pads the page's scroll by its height, so the
content lands below it. For a sticky or fixed header of your own, set the padding yourself:

```css
html {
  scroll-padding-top: 4rem; /* your header's height */
}
```

### With a Router

A router that keeps its routes in the path, such as React Router's `createBrowserRouter`, needs
nothing. The route stays, the address gains `#main-content`, and the history gains an entry, as with
any link inside a page. Keep the link a plain `SkipLink` rather than a router's own link, which
changes the address without moving the focus.

### With a Hash Router

A router that keeps its routes in the hash, such as `createHashRouter`, reads `#main-content` as a
route, and shows its "not found" page. Move the focus yourself in `onClick` there. `focus()` scrolls
to the content too, and the address and the history stay as they were.

```tsx
import { useRef } from 'react';
import { SkipLink } from '@allxsmith/bestax-bulma';
import { Outlet } from 'react-router';

function Layout() {
  const main = useRef<HTMLElement>(null);
  return (
    <>
      <SkipLink
        onClick={event => {
          event.preventDefault();
          main.current?.focus();
        }}
      />
      <main id="main-content" tabIndex={-1} ref={main}>
        <Outlet />
      </main>
    </>
  );
}
```

### Another Language

Pass the text as children.

```tsx
<SkipLink>Zum Inhalt springen</SkipLink>
```

### Changing Its Colors

It takes the page's background and Bulma's link text color, in light and dark. Set its variables to
change them, and keep the two at a contrast of 4.5:1 or more.

```css
.skip-link-anchor {
  --bulma-skip-link-background: var(--bulma-scheme-invert);
  --bulma-skip-link-color: var(--bulma-scheme-main);
}
```

`--bulma-skip-link-offset` is its distance from the window's edges, and `--bulma-skip-link-padding`
the space around its text.

---

## Accessibility

- **Bypass Blocks:** it's one way for a page to meet WCAG 2.4.1. It has to be the first thing Tab
  reaches, so render it before the navbar.
- **Hidden, not removed:** at rest it's clipped to a pixel rather than `display: none`, so the
  keyboard reaches it and a screen reader finds it among the page's links. It adds no sideways
  scroll, left to right or right to left.
- **Focus ring:** it shows with the ring the other components draw, which forced colors (Windows'
  contrast themes) keeps in the system's own color.
- **Over the page:** it shows at the window's top, on the side the text starts from, above a fixed
  `Navbar`. A long label wraps within the window at 320 pixels.
- **Motion:** it shows at once, with no transition.
- **Safari** reaches links with Tab only when "Press Tab to highlight each item on a webpage" is on
  in its settings, and with Option+Tab otherwise. That holds for every link on a page.

---

## Related Components

- [`AppFrame`](../layout/appframe.md): An app's whole frame, with a skip link built in.
- [`Navbar`](../components/navbar.md): The navigation it usually passes.
- [`Link`](./link.md): What it renders through, for every other link.
- [`TableOfContents`](../components/tableofcontents.md): Links to each section of a long page.

---

## Additional Resources

- [Storybook: SkipLink Stories](https://bestax.io/storybook/?path=/story/elements-skiplink--default)
- [Understanding WCAG 2.4.1: Bypass Blocks](https://www.w3.org/WAI/WCAG22/Understanding/bypass-blocks.html)
- [WCAG technique G1: a link at the top of each page to the main content](https://www.w3.org/WAI/WCAG22/Techniques/general/G1)

---

## Props

<!-- bestax:generated props -->

| Prop        | Type                                                                    | Default                  | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| ----------- | ----------------------------------------------------------------------- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `href`      | `string`                                                                | `'#main-content'`        | Where the link goes: `#` and the id of the page's main content. That element needs the id, and `tabIndex={-1}` to take the focus, since a `<main>` can't on its own. Without the `tabIndex`, the page scrolls and the next Tab goes on from there, but nothing has focus. The browser looks for the id when the link is pressed, so content rendered later works once it's on the page, and with no such id the focus stays on the link. A router that keeps its routes in the hash reads `#main-content` as a route. There, call `preventDefault()` in `onClick` and focus the content yourself. |
| `children`  | `React.ReactNode`                                                       | `'Skip to main content'` | The link's text. Pass your own for a page in another language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `className` | `string`                                                                | —                        | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `textColor` | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —                        | Text color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `bgColor`   | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —                        | Background color helper.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`       | `React.Ref<HTMLAnchorElement>`                                          | —                        | Ref forwarded to the `<a>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `...`       | All standard `<a>` attributes and Bulma helper props                    | —                        | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`SkipLink` registers these variables on its own `.skip-link-anchor` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                   | Sass Variable           | Default                    |
| ------------------------------ | ----------------------- | -------------------------- |
| `--bulma-skip-link-background` | `$skip-link-background` | `var(--bulma-scheme-main)` |
| `--bulma-skip-link-color`      | `$skip-link-color`      | `var(--bulma-link-text)`   |
| `--bulma-skip-link-offset`     | `$skip-link-offset`     | `0.5rem`                   |
| `--bulma-skip-link-padding`    | `$skip-link-padding`    | `0.5em 1em`                |

<!-- /bestax:generated cssvars -->
