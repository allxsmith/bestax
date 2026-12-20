---
title: Tooltip
sidebar_label: Tooltip
description: The `Tooltip` component displays helpful information when users hover over or focus on an element.
---

# Tooltip

## Overview

<!-- bestax:generated overview -->

The `Tooltip` component displays helpful information when users hover over or focus on an element.

<!-- /bestax:generated overview -->

It supports multiple positions, colors, and styles. Perfect for providing additional context, abbreviation expansions, or action descriptions.

:::note On phones and tablets

By default a touch screen never shows a `Tooltip`: there's no hover, and a tap belongs to the
trigger. Anything a touch user needs to know can't live only in a tooltip. For a trigger with no
tap action of its own, `openOnTap` shows the tooltip with a tap, as
[On Touch Screens](#on-touch-screens) shows.

:::

---

## Import

<!-- bestax:generated import -->

```tsx
import { Tooltip } from '@allxsmith/bestax-bulma';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Tooltip

A simple tooltip on a button.

```tsx live
function example() {
  return (
    <Tooltip label="This is helpful information">
      <Button>Hover me</Button>
    </Tooltip>
  );
}
```

---

### Positions

Tooltip in different positions around the trigger.

```tsx live
function example() {
  return (
    <Buttons>
      <Tooltip label="Top tooltip" position="top">
        <Button>Top</Button>
      </Tooltip>
      <Tooltip label="Bottom tooltip" position="bottom">
        <Button>Bottom</Button>
      </Tooltip>
      <Tooltip label="Left tooltip" position="left">
        <Button>Left</Button>
      </Tooltip>
      <Tooltip label="Right tooltip" position="right">
        <Button>Right</Button>
      </Tooltip>
    </Buttons>
  );
}
```

---

### Colors

Tooltip with different color variants.

```tsx live
function example() {
  return (
    <Buttons>
      <Tooltip label="Primary" color="primary">
        <Button color="primary">Primary</Button>
      </Tooltip>
      <Tooltip label="Link" color="link">
        <Button color="link">Link</Button>
      </Tooltip>
      <Tooltip label="Info" color="info">
        <Button color="info">Info</Button>
      </Tooltip>
      <Tooltip label="Success" color="success">
        <Button color="success">Success</Button>
      </Tooltip>
      <Tooltip label="Warning" color="warning">
        <Button color="warning">Warning</Button>
      </Tooltip>
      <Tooltip label="Danger" color="danger">
        <Button color="danger">Danger</Button>
      </Tooltip>
    </Buttons>
  );
}
```

---

### Multiline

A tooltip is as wide as its text, and wraps a label once the box reaches `--bulma-tooltip-max-width`. `multiline` gives it a fixed width whatever its label's length, `--bulma-tooltip-multiline-width` up to `--bulma-tooltip-max-width`, with its text centered.

```tsx live
function example() {
  return (
    <Block p="5">
      <Tooltip
        label="This is a longer tooltip that wraps to multiple lines. It's useful for displaying more detailed information."
        multiline
      >
        <Button>Hover for more info</Button>
      </Tooltip>
    </Block>
  );
}
```

---

### Always Visible

Tooltip that's always visible, regardless of hover state.

```tsx live
function example() {
  return (
    <Block p="5">
      <Tooltip label="I'm always visible!" active color="info">
        <Button>Always visible tooltip</Button>
      </Tooltip>
    </Block>
  );
}
```

---

### Dashed Underline

Tooltip on text with a dashed underline to indicate more info is available. The `abbr` takes
`tabIndex={0}`, so keyboard users can reach it too, and a screen reader reads the full name as its
description.

```tsx live
function example() {
  return (
    <Paragraph>
      The term{' '}
      <Tooltip label="Application Programming Interface" dashed>
        <abbr tabIndex={0}>API</abbr>
      </Tooltip>{' '}
      is commonly used in software development.
    </Paragraph>
  );
}
```

---

### With Delay

Tooltip that appears after a delay.

```tsx live
function example() {
  return (
    <Buttons>
      <Tooltip label="No delay" delay={0}>
        <Button>No delay</Button>
      </Tooltip>
      <Tooltip label="500ms delay" delay={500}>
        <Button>500ms delay</Button>
      </Tooltip>
      <Tooltip label="1 second delay" delay={1000}>
        <Button>1s delay</Button>
      </Tooltip>
    </Buttons>
  );
}
```

---

### On Touch Screens

A touch screen has no hover, so a phone or tablet never shows the tooltip unless you pass
`openOnTap`. With it, a tap on the trigger shows the tooltip at once, and it stays until another tap
on the trigger or the tooltip, a tap anywhere else, or <kbd>Escape</kbd>. The tap still does
whatever the trigger does, so turn it on only for a trigger with no tap action of its own, like the
`Button` below, which has no `onClick`. Mouse and pen work the same either way.

```tsx live
<Tooltip label="Orders over $50 ship free" openOnTap>
  <Button>Shipping</Button>
</Tooltip>
```

---

### Disabled

`disabled` keeps the tooltip closed for as long as it's set, for a tooltip that applies only some
of the time. Its trigger stays mounted, so focus on it isn't dropped, as it would be if you rendered
the trigger without its `Tooltip`. While it's disabled, the trigger's `aria-describedby` doesn't
point at the tooltip, so a screen reader doesn't read one that never shows. Turned off again, it
opens on the next hover or focus.

```tsx live
function example() {
  const [disabled, setDisabled] = useState(true);
  return (
    <>
      <Block>
        <Checkbox
          checked={disabled}
          onChange={e => setDisabled(e.target.checked)}
        >
          Disable the tooltip
        </Checkbox>
      </Block>
      <Tooltip label="Saves a copy" disabled={disabled}>
        <Button>Save</Button>
      </Tooltip>
    </>
  );
}
```

---

### On Icons

Tooltips on icon-only buttons. A tooltip describes its trigger rather than naming it, so each
[`IconButton`](../elements/iconbutton.md) gets a name of its own with `aria-label`, which its types
require, and a screen reader reads the name and then the tooltip. Give the tooltip something to add
to the name, not the name again, or it's read twice.

```tsx live
function example() {
  return (
    <Buttons p="6">
      <Tooltip label="Moves it to the trash" color="danger" position="bottom">
        <IconButton icon="trash" aria-label="Delete" />
      </Tooltip>
      <Tooltip label="Opens it for editing" color="info" position="bottom">
        <IconButton icon="pen" aria-label="Edit" />
      </Tooltip>
      <Tooltip label="Saves a copy as a PDF" color="success" position="bottom">
        <IconButton icon="download" aria-label="Download" />
      </Tooltip>
    </Buttons>
  );
}
```

Tooltip wraps its trigger in a `<span>`, so these sit in a plain `Buttons` row rather than one
with `hasAddons`, whose joined corners go by where each button sits among its siblings.

---

### Form Field Help

Using tooltips to provide help for form fields. The help is a button beside the label rather than
inside it, since a label can't hold a control other than the one it names.

```tsx live
function example() {
  const id = React.useId();
  return (
    <Field>
      <Block display="flex" alignItems="center" mb="2">
        <label className="label mb-0" htmlFor={id}>
          Password
        </label>
        <Tooltip
          label="Must be at least 8 characters with one number and one special character"
          multiline
          color="info"
        >
          <Button size="small" color="ghost" aria-label="Password rules">
            <Icon name="fas fa-question-circle" />
          </Button>
        </Tooltip>
      </Block>
      <Control>
        <Input
          autoComplete="new-password"
          id={id}
          type="password"
          placeholder="Enter password"
        />
      </Control>
    </Field>
  );
}
```

---

### Abbreviations

Using tooltips to explain abbreviations in text. Each `abbr` takes `tabIndex={0}` so Tab reaches it,
as the [Dashed Underline](#dashed-underline) example does.

```tsx live
function example() {
  return (
    <Paragraph style={{ lineHeight: 1.8 }}>
      Hover over{' '}
      <Tooltip label="Cascading Style Sheets" color="info" dashed>
        <abbr tabIndex={0}>CSS</abbr>
      </Tooltip>{' '}
      or{' '}
      <Tooltip label="HyperText Markup Language" color="info" dashed>
        <abbr tabIndex={0}>HTML</abbr>
      </Tooltip>{' '}
      to see their full names.
    </Paragraph>
  );
}
```

---

## Accessibility

`Tooltip` is built to
[WCAG's Content on Hover or Focus](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)
criterion:

- **Dismissible:** <kbd>Escape</kbd> hides a shown tooltip wherever focus is, without you moving the
  pointer or focus, and it stays hidden until the pointer or focus leaves the trigger and comes
  back, or, with `openOnTap`, until the next tap on the trigger. The key goes on as well, to
  whatever has focus, so a control in the trigger, such as a `Dropdown`, still gets its own Escape.
  Inside a `Popover` or `Modal`, one Escape hides the tooltip and closes that too, since a tooltip
  only adds to what's there.
- **Hoverable:** the pointer can move from the trigger onto a shown tooltip, straight across the gap
  between them, and it stays. A hidden tooltip, or one only `active` shows, lets the pointer through
  to whatever is under it.
- **Persistent:** no timer hides a tooltip that's hovered or focused.

And around it:

- Keyboard focus on the trigger shows the tooltip, as hover does. Focus that a click or a tap brings
  doesn't, and neither does a touch pointer, so tapping the trigger just does what the trigger does.
  `openOnTap` shows it with a tap, for a trigger with no tap action of its own.
- An `active` tooltip is always shown, whatever the pointer, focus and Escape do.
- Tooltip content has `role="tooltip"`. While it's hidden, the stylesheet gives it
  `visibility: hidden`, which keeps it out of the accessibility tree.
- The tooltip describes its trigger. The trigger's `aria-describedby` points at it, after any ids it
  already had, so a screen reader reads the tooltip when the trigger takes focus. A hidden tooltip
  still counts as a description, so that's before any `delay` runs out. `content` is read as plain
  text.
- That takes a single element as `children`, which passes `aria-describedby` on to its DOM node, as
  native elements and bestax components do, and takes focus itself: a button, a link, or a `Span`
  with `tabIndex={0}`. Something focusable inside it doesn't get the link, and text, a fragment or
  several elements get none. A development build warns when the first element Tab reaches in the
  trigger doesn't carry the link, or there isn't one.
- A tooltip describes and doesn't name, so give an icon-only trigger a name of its own, such as an
  `IconButton`'s `aria-label`, as [On Icons](#on-icons) does.
- With `describesTrigger` off, the tooltip shows a name the trigger already has, as the labels of
  an [AppFrame](../layout/appframe.md) icon rail and a [FloatButton](./floatbutton.md) do. The trigger's `aria-describedby` is left as it
  is and the tooltip is `aria-hidden`, so a screen reader reads the name once. It still shows on
  hover and keyboard focus, and Escape still hides it.
- While it's `disabled`, the tooltip stays closed and the trigger's `aria-describedby` doesn't point
  at it, so a screen reader doesn't read a tooltip that never shows.
- A label too wide for the box at its maximum width wraps inside it, between words or inside a word longer than the box, so all of it shows on the tooltip's background, with wider letter and word spacing too (WCAG's Text Spacing).
- With `position="auto"`, the tooltip goes on the first side with room for all of it, measured with
  its arrow, so a long or `multiline` one on a trigger near the top of the window, as in a navbar or
  at a high zoom, opens below, where it fits, rather than above, where its first lines would run off
  the screen. Where no side has room for all of it, it goes on the side it overflows least.
- Bold text and links in `content` take the tooltip's own text color, whatever its `color`, rather
  than the page's colors for them, which can all but vanish on the tooltip's box. A link keeps an
  underline to tell it apart. A link drawn as a `Button`, a dropdown item or a `Tag` keeps its own
  colors, `code` keeps its own background, and a text color helper still wins.
  A tooltip is for reading, so put a link someone should follow in a `HoverCard` or `Popover`.
- The `dashed` style provides a visual cue that more information is available.
- **Forced colors:** forced colors (Windows' contrast themes) gives the tooltip the page's own
  background and paints every side of the arrow, so the box would read as loose text and the arrow
  as a square. bestax's styles outline the box in the system's text color there, and keep the
  arrow a triangle in that color, pointing at the trigger.

---

## Related Components

- [Icon](../elements/icon.md) - Icon component
- [Button](../elements/button.md) - Button component
- [IconButton](../elements/iconbutton.md) - A button that shows only an icon, the usual trigger for a tooltip
- [FloatButton](./floatbutton.md) - A round floating button whose tooltip shows its name
- [Popover](./popover.md) - A click-to-open panel for content people interact with
- [HoverCard](./hovercard.md) - A card that opens on hover or keyboard focus, for previews that hold links

---

## Props

<!-- bestax:generated props -->

| Prop               | Type                                                                                                     | Default | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`            | `string`                                                                                                 | —       | The tooltip text content.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `content`          | `React.ReactNode`                                                                                        | —       | Rich tooltip content (alternative to `label`), to read rather than use. Nothing in it should take focus or a click: it isn't in the Tab order while hidden, focus there isn't counted as being in the tooltip, and Escape hiding it would drop that focus. For links or buttons, use `HoverCard` or `Popover`. A screen reader reads it as plain text, since it's the trigger's description.                                                                                                                                                                                                                                                                                                                                                 |
| `position`         | `'top'` \| `'bottom'` \| `'left'` \| `'right'` \| `'auto'`                                               | `'top'` | Position of the tooltip. Default: 'top'. `'auto'` puts it on the first side with room for it as it is, its own size and its arrow's gap, and at least 40px, as a one-line tooltip has always had: top, then bottom, then the wider of right and left. Where none has room, it goes on the side that falls shortest of it. It's placed as it shows, and again when what it says, `multiline`, `size` or `tooltipClassName` changes.                                                                                                                                                                                                                                                                                                           |
| `color`            | `'primary'` \| `'link'` \| `'info'` \| `'success'` \| `'warning'` \| `'danger'` \| `'dark'` \| `'light'` | —       | Color variant for the tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `size`             | `'small'` \| `'medium'` \| `'large'`                                                                     | —       | Size of the tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `active`           | `boolean`                                                                                                | `false` | Force tooltip to be always visible. Hover, focus and Escape leave it shown, so Escape goes on to whatever has focus, or to a `Modal` or `Popover` around it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `multiline`        | `boolean`                                                                                                | `false` | Give the tooltip a fixed width, `--bulma-tooltip-multiline-width` up to `--bulma-tooltip-max-width`, whatever its label's length, with its text centered. Without it, the tooltip is as wide as its text, and wraps a label once the box reaches `--bulma-tooltip-max-width`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `animated`         | `boolean`                                                                                                | `true`  | Enable fade animation. Default: true.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `square`           | `boolean`                                                                                                | `false` | Use square corners instead of rounded.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `dashed`           | `boolean`                                                                                                | `false` | Show dashed underline on trigger.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `delay`            | `number`                                                                                                 | `0`     | How long the pointer or keyboard focus waits on the trigger before the tooltip shows, in milliseconds.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `closeDelay`       | `number`                                                                                                 | `0`     | How long the tooltip stays after the pointer and focus have left the trigger and the tooltip, in milliseconds. The pointer can move from the trigger onto a shown tooltip without one, across the default gap. A theme that raises `--bulma-tooltip-arrow-size` or `--bulma-tooltip-arrow-margin` widens the gap past what the pointer can cross on its own, so give it a `closeDelay` long enough to cross the rest.                                                                                                                                                                                                                                                                                                                        |
| `openOnTap`        | `boolean`                                                                                                | `false` | Show the tooltip with a tap on a touch screen. Touch has no hover, so without this a phone or tablet never shows it. With it, a tap on the trigger shows it at once, and it stays until another tap on the trigger or the tooltip, a tap anywhere else, or Escape. The tap still does whatever the trigger does, so turn this on only for a trigger with no tap action of its own. Mouse and pen work the same either way.                                                                                                                                                                                                                                                                                                                   |
| `describesTrigger` | `boolean`                                                                                                | `true`  | Whether the tooltip is its trigger's description. Turn it off for a tooltip that only shows the name the trigger already has, such as an icon button's `aria-label`, so a screen reader doesn't read the name twice. Off, the trigger's `aria-describedby` is left as it is, the tooltip is hidden from assistive technology with `aria-hidden`, and there's no warning about a trigger that can't carry the link. It still shows on hover and keyboard focus.                                                                                                                                                                                                                                                                               |
| `disabled`         | `boolean`                                                                                                | `false` | Keeps the tooltip closed, and leaves its trigger as it is: hover, keyboard focus and a tap don't open it, and one that's open closes. For a tooltip that applies only some of the time, without unmounting the trigger, which would drop its focus. While it's disabled the trigger's `aria-describedby` doesn't point at it, so a screen reader doesn't read a tooltip that's kept closed. Turned off again, it opens on the next hover or focus. `active` still shows it.                                                                                                                                                                                                                                                                  |
| `tooltipClassName` | `string`                                                                                                 | —       | Additional classes for the tooltip element.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `children`         | `React.ReactNode`                                                                                        | —       | The element that triggers the tooltip. Its `aria-describedby` points at the tooltip, after any ids it already had, so a screen reader reads the tooltip as its description when it takes focus, even while the tooltip is hidden. That takes a single element which passes `aria-describedby` on to its DOM node, as native elements and bestax components do, and takes focus itself, such as a button, a link or a `Span` with `tabIndex={0}`: something focusable inside it doesn't get the link, and text, a fragment or several elements get none. A development build warns when the first element Tab reaches in the trigger doesn't carry the link, or there isn't one. With `describesTrigger` off, there's no link and no warning. |
| `className`        | `string`                                                                                                 | —       | Additional CSS classes.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `...`              | All standard `<span>` attributes and Bulma helper props                                                  | —       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`Tooltip` registers these variables on its own `.tooltip` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                        | Sass Variable              | Default                            |
| ----------------------------------- | -------------------------- | ---------------------------------- |
| `--bulma-tooltip-background` ‡      | `$tooltip-background`      | `hsl(0, 0%, 21%)`                  |
| `--bulma-tooltip-color` ‡           | `$tooltip-color`           | `white`                            |
| `--bulma-tooltip-radius` ‡          | `$tooltip-radius`          | `var(--bulma-radius)`              |
| `--bulma-tooltip-padding` ‡         | `$tooltip-padding`         | `0.35rem 0.75rem`                  |
| `--bulma-tooltip-max-width` ‡       | `$tooltip-max-width`       | `15rem`                            |
| `--bulma-tooltip-multiline-width` ‡ | `$tooltip-multiline-width` | `15rem`                            |
| `--bulma-tooltip-arrow-size` ‡      | `$tooltip-arrow-size`      | `5px`                              |
| `--bulma-tooltip-arrow-margin` ‡    | `$tooltip-arrow-margin`    | `4px`                              |
| `--bulma-tooltip-z-index` ‡         | `$tooltip-z-index`         | `$extras-z-index-tooltip`          |
| `--bulma-tooltip-font-size` ‡       | `$tooltip-font-size`       | `calc($extras-size-normal * 0.85)` |
| `--bulma-tooltip-font-weight` ‡     | `$tooltip-font-weight`     | `$extras-weight-normal`            |
| `--bulma-tooltip-line-height` ‡     | `$tooltip-line-height`     | `1.25`                             |
| `--bulma-tooltip-dashed-color`      | `$tooltip-dashed-color`    | `hsl(0, 0%, 60%)`                  |

‡ declared on a constituent element: values set via `className`, the `style` prop, or an ancestor are only inherited and lose — target the declaring element in your CSS.

<!-- /bestax:generated cssvars -->

`--bulma-tooltip-arrow-size` and `--bulma-tooltip-arrow-margin` together set the gap between the
trigger and the tooltip. The bridge that carries the pointer across that gap is sized from their
Sass defaults, so it covers the default gap only. If you raise either variable, give the tooltip a
`closeDelay` long enough for the pointer to cross the wider gap, or it hides before the pointer
reaches it.
