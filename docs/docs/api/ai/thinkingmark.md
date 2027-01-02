---
title: ThinkingMark
sidebar_label: ThinkingMark
description: The `ThinkingMark` component animates your logo while the assistant thinks, with effects that combine and a series of frames that change shape from one to the next.
---

# ThinkingMark

## Overview

<!-- bestax:generated overview -->

The `ThinkingMark` component animates your logo while the assistant thinks, with effects that combine and a series of frames that change shape from one to the next.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-ai` package, the [AI kit](./overview.md). It's what a chat
shows beside "Thinking" while a reply is on its way: your own logo, or a series of images, moving.
It isn't a spinner, though spinning is one of its effects, and bestax-bulma's
[`Loader`](../elements/loader.md) is still the one for a page or a button that loads. The art is
yours. The mark draws none of its own, and its examples here use bestax's logo and shapes made up
for this page.

---

## Import

<!-- bestax:generated import -->

```tsx
import { ThinkingMark } from '@allxsmith/bestax-ai';
```

<!-- /bestax:generated import -->

The package takes React, React DOM and `@allxsmith/bestax-bulma` as peers, the copies your app
already has. The mark's motion comes from the kit's stylesheet, which loads after bestax-bulma's,
as [the AI kit guide's Stylesheet section](../../guides/library/ai.md#stylesheet) shows.

---

## Usage

### Basic Usage

Pass your logo's URL as `src`. With nothing else it squishes and turns gently, and it's
decoration, so put the words that carry the state beside it.

```tsx live
<Group gap="2" alignItems="center">
  <ThinkingMark src="/img/logo.svg" />
  <Paragraph>Thinking…</Paragraph>
</Group>
```

### Effects

`effects` takes any set of these, and they run together: `spin`, `turn`, `squish`, `pop-y`,
`pop-x`, `collapse`, `pulse`, `fade`, `blur`, `fuzz`, `fan` and `flow`. Each works on any image,
except `flow`, which needs a [shape](#shapes).

```tsx live
<Group gap="5" flexWrap="wrap">
  <ThinkingMark src="/img/logo.svg" size="large" effects={['spin']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['turn']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['squish']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['pop-y']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['pop-x']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['collapse']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['pulse']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['fade']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['blur']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['fuzz']} />
</Group>
```

### Combining Effects

A few effects give many looks. These go well together: a spin that squishes or pulses, the two
pops taking turns, a collapse that spins or fades, and a turn that goes soft.

```tsx live
<Group gap="5" flexWrap="wrap">
  <ThinkingMark src="/img/logo.svg" size="large" effects={['spin', 'squish']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['spin', 'pulse']} />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['pop-y', 'pop-x']} />
  <ThinkingMark
    src="/img/logo.svg"
    size="large"
    effects={['collapse', 'spin']}
  />
  <ThinkingMark
    src="/img/logo.svg"
    size="large"
    effects={['collapse', 'fade']}
  />
  <ThinkingMark src="/img/logo.svg" size="large" effects={['turn', 'blur']} />
</Group>
```

### Shapes

A mark given as a shape, its `viewBox` and its `paths`, can do what an image can't: `flow` ripples
its outline. Pass one shape in `frames`. A path with no `fill` takes the text's color, so
`textColor` colors it, and `fan` suits a one-color mark like this: faint copies open from below it
like a hand of cards.

```tsx live
function example() {
  const pebble = {
    viewBox: '0 0 24 24',
    paths: [
      {
        d: 'M12 2.5 C17 2.5 21.5 6.5 21.5 12 C21.5 17.5 17.5 21.5 12 21.5 C6 21.5 2.5 17 2.5 12 C2.5 7 7 2.5 12 2.5 Z',
      },
    ],
  };

  return (
    <Group gap="5" flexWrap="wrap">
      <ThinkingMark frames={[pebble]} size="large" effects={['flow']} />
      <ThinkingMark
        frames={[pebble]}
        size="large"
        effects={['flow', 'turn']}
        textColor="primary"
      />
      <ThinkingMark frames={[pebble]} size="large" effects={['fan']} />
    </Group>
  );
}
```

### A Series That Changes Shape

Several shapes in `frames` are a series, and the mark truly changes shape from one to the next:
each path's outline becomes the matching path's of the next shape, and two hex fills mix on the
way. Effects run over it, and an empty `effects` leaves the change on its own.

```tsx live
function example() {
  const frames = [
    {
      viewBox: '0 0 24 24',
      paths: [
        { d: 'M12 2 L21 7 L21 17 L12 22 L3 17 L3 7 Z', fill: '#08519c' },
        {
          d: 'M12 7 L16.5 9.5 L16.5 14.5 L12 17 L7.5 14.5 L7.5 9.5 Z',
          fill: '#6baed6',
        },
      ],
    },
    {
      viewBox: '0 0 24 24',
      paths: [
        { d: 'M12 2 A10 10 0 1 0 12 22 A10 10 0 1 0 12 2 Z', fill: '#00796b' },
        { d: 'M12 7 A5 5 0 1 0 12 17 A5 5 0 1 0 12 7 Z', fill: '#4db6ac' },
      ],
    },
    {
      viewBox: '0 0 24 24',
      paths: [
        { d: 'M12 3 L22 20 L2 20 Z', fill: '#c2410c' },
        { d: 'M12 10 L16.5 17.5 L7.5 17.5 Z', fill: '#f59e5b' },
      ],
    },
  ];

  return (
    <Group gap="5" flexWrap="wrap">
      <ThinkingMark frames={frames} size="large" effects={[]} />
      <ThinkingMark frames={frames} size="large" effects={['turn']} />
      <ThinkingMark frames={frames} size="large" effects={['flow']} />
    </Group>
  );
}
```

### A Squishy Logo

A logo can go soft while it thinks. Give `frames` the logo as a shape, then rounder takes on the
same shape in the same colors, and run `squish` and `flow` over the morph: the mark squishes, its
outline ripples, and it changes shape and comes back. This one is bestax's logo, five nested
hexagons, with each corner pulled in or out a little and rounded off.

```tsx live
function example() {
  const fills = ['#08519c', '#bdd7e7', '#6baed6', '#3182bd', '#08519c'];
  const radii = [11.4, 9.3, 7.1, 5, 2.85];
  // A hexagon with each corner `reach` times as far out, rounded by `round`.
  const hexagon = (radius: number, reach: number[], round: number) => {
    const corners = reach.map((far, index) => {
      const angle = ((index * 60 - 90) * Math.PI) / 180;
      return [
        12 + radius * far * Math.cos(angle),
        12 + radius * far * Math.sin(angle),
      ];
    });
    const toward = (from: number[], to: number[]) =>
      from.map((value, axis) => value + (to[axis] - value) * round);
    const point = ([x, y]: number[]) => `${x.toFixed(2)} ${y.toFixed(2)}`;
    return (
      corners
        .map((corner, index) => {
          const before = toward(corner, corners[(index + 5) % 6]);
          const after = toward(corner, corners[(index + 1) % 6]);
          return `${index ? 'L' : 'M'}${point(before)} Q${point(corner)} ${point(after)}`;
        })
        .join(' ') + ' Z'
    );
  };
  const logo = (reach: number[], round: number) => ({
    viewBox: '0 0 24 24',
    paths: radii.map((radius, index) => ({
      d: hexagon(radius, reach, round),
      fill: fills[index],
    })),
  });
  const frames = [
    logo([1, 1, 1, 1, 1, 1], 0),
    logo([0.98, 0.84, 0.96, 0.87, 0.99, 0.84], 0.34),
    logo([0.85, 0.98, 0.84, 0.97, 0.86, 0.96], 0.5),
  ];

  return (
    <Group gap="2" alignItems="center">
      <ThinkingMark
        frames={frames}
        effects={['squish', 'flow']}
        duration={2800}
        size="medium"
      />
      <Paragraph>Thinking…</Paragraph>
    </Group>
  );
}
```

### A Series of Images

Images can't change shape, so a series of them takes another `transition`: `goo` melts one into
the next, `blur` takes one out of focus as the next comes in, and `swap` shrinks one away and pops
the next in. A series left on `morph` with an image in it gets `goo`.

```tsx live
function example() {
  const frames = ['/img/logo.svg', '/img/bestax-type.svg'];

  return (
    <Group gap="5" flexWrap="wrap">
      <ThinkingMark
        frames={frames}
        size="large"
        transition="goo"
        effects={[]}
      />
      <ThinkingMark
        frames={frames}
        size="large"
        transition="blur"
        effects={['turn']}
      />
      <ThinkingMark
        frames={frames}
        size="large"
        transition="swap"
        effects={[]}
      />
    </Group>
  );
}
```

### An Element as the Mark

Any element can be the mark, such as an inline `<svg>` or an
[`Icon`](../elements/icon.md), passed as children. It gets every effect but `flow`.

```tsx live
<ThinkingMark size="large" effects={['pulse', 'turn']} textColor="link">
  <svg viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2 14.6 9.4 22 12 14.6 14.6 12 22 9.4 14.6 2 12 9.4 9.4Z" />
  </svg>
</ThinkingMark>
```

### Starting and Stopping

`isActive` says whether it's moving, such as while a reply streams. Set to `false`, it doesn't
freeze where it is: each effect finishes the loop it's in, a series goes back to its first frame,
and the mark holds still there.

```tsx live
function example() {
  const [isActive, setActive] = useState(true);

  return (
    <Group gap="4" alignItems="center">
      <ThinkingMark
        src="/img/logo.svg"
        size="large"
        effects={['spin', 'pulse']}
        isActive={isActive}
      />
      <Button size="small" onClick={() => setActive(now => !now)}>
        {isActive ? 'Stop' : 'Start'}
      </Button>
    </Group>
  );
}
```

### Pacing

`duration` is one loop of the effects in milliseconds, 3200 unless you say. `interval` is how long
each frame of a series has, its change into the next included, and is half the `duration` unless
you say. A `duration` under 1000 is taken as 1000 and an `interval` under 500 as 500, so nothing
flashes.

```tsx live
<Group gap="5" flexWrap="wrap">
  <ThinkingMark src="/img/logo.svg" size="large" duration={6000} />
  <ThinkingMark src="/img/logo.svg" size="large" />
  <ThinkingMark src="/img/logo.svg" size="large" duration={1000} />
</Group>
```

### Sizes

`size` is on [`Icon`](../elements/icon.md)'s scale: `small`, the default, `medium` and `large`.

```tsx live
<Group gap="4" alignItems="center">
  <ThinkingMark src="/img/logo.svg" size="small" />
  <ThinkingMark src="/img/logo.svg" />
  <ThinkingMark src="/img/logo.svg" size="medium" />
  <ThinkingMark src="/img/logo.svg" size="large" />
</Group>
```

### On Its Own

With no words beside it, give it a `label`: it becomes an image with that name.

```tsx live
<ThinkingMark src="/img/logo.svg" size="medium" label="Thinking" />
```

---

## What Each Kind of Art Can Do

| The mark is                    | Effects              | In a series                   |
| ------------------------------ | -------------------- | ----------------------------- |
| An image (`src`, or a URL)     | All but `flow`       | `goo`, `blur` or `swap`       |
| An element (`children`)        | All but `flow`       | `goo`, `blur` or `swap`       |
| A shape (`{ viewBox, paths }`) | All, `flow` included | `morph`, or any of the others |

- **A path is one closed outline.** The morph resamples each path with the browser's own path
  geometry, so any path syntax works, lines, curves and arcs, but a path with a hole or two
  separate pieces in one `d` doesn't morph cleanly. Give each piece a path of its own.
- **Shapes match path for path,** in order. A shape with fewer paths than another grows the rest
  from the center of its last one, and they shrink back into it.
- **Each shape can have its own `viewBox`.** A morph is drawn in the first shape's box, and a
  shape drawn in another is scaled to fit whole and centered there, as an SVG fits its own.
- **Fills mix when both are six-digit hex colors.** Any other pair, `currentColor` included,
  changes over halfway through.
- **A browser that can't measure a path** gets `goo` in place of `morph`, and no `flow`.
- **`src` and image frames are loaded as given.** They're for your own art. Don't pass an address
  a model wrote.

---

## Accessibility

- **Decoration by default:** the mark is `aria-hidden`, since the words beside it, or the status
  line or reasoning section it sits in, say what's happening. Its images have an empty `alt` and
  its SVGs are hidden too.
- **A label makes it an image:** with `label` the root gets `role="img"` and that name, and isn't
  hidden. Use it for a mark with no words beside it.
- **Reduced motion:** under `prefers-reduced-motion: reduce` the mark holds still on its first
  frame, with no effect running and no copies around it, and follows the setting if it changes
  while the page is open. The mark then says nothing by moving, so the text beside it, or its
  label, carries the state.
- **No flashing:** a loop takes a second at least and a frame of a series half a second at least,
  whatever `duration` and `interval` say, so nothing changes faster than WCAG's three flashes a
  second.
- **It announces nothing.** Starting and stopping is told by the words around it, such as
  [`ChatThread`](./chatthread.md)'s announcements of a reply starting and finishing.

---

## Related Components

- [`ChatThread`](./chatthread.md): Lays out a conversation, and announces a reply as it starts
  and ends.
- [`ChatEntry`](./chatentry.md): One message in a chat, whose `indicator` takes a mark to draw
  while a reply is on its way.
- [`Loader`](../elements/loader.md): bestax-bulma's spinner, for something that loads.
- [`Icon`](../elements/icon.md): Whose sizes the mark takes.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Storybook: ThinkingMark Stories](https://bestax.io/storybook/?path=/story/ai-thinkingmark--default)
- [WCAG 2.2: Three Flashes or Below Threshold](https://www.w3.org/WAI/WCAG22/Understanding/three-flashes-or-below-threshold.html)
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)

---

## Props

<!-- bestax:generated props -->

| Prop         | Type                                                                    | Default              | Description                                                                                                                                                                                                                                    |
| ------------ | ----------------------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `className`  | `string`                                                                | —                    | Additional CSS classes to apply.                                                                                                                                                                                                               |
| `src`        | `string`                                                                | —                    | The mark as one image: its URL. It's your own art, such as your logo, and is loaded as given, so it's not for an address a model wrote.                                                                                                        |
| `children`   | `React.ReactNode`                                                       | —                    | The mark as an element, such as an inline `<svg>` or an `Icon`. It's decoration, so give it no name. `src` and `frames` come before it.                                                                                                        |
| `frames`     | `readonly ThinkingMarkFrame[]`                                          | —                    | The mark as a series: image URLs, shapes or elements, shown one after another, each becoming the next by the `transition`. One shape on its own is the way to give a single mark that `flow` can ripple. It comes before `src` and `children`. |
| `effects`    | `readonly ThinkingMarkEffect[]`                                         | `['squish', 'turn']` | How the mark moves: any set of effects, which run together. An empty list leaves a series changing frames and nothing else. `flow` needs shapes, and does nothing to an image or an element.                                                   |
| `transition` | `'morph'` \| `'goo'` \| `'blur'` \| `'swap'`                            | `'morph'`            | How a frame of a series becomes the next. `morph` needs every frame to be a shape, and a series with an image or an element in it, or a browser that can't measure a path, gets `goo` instead.                                                 |
| `duration`   | `number`                                                                | `DEFAULT_DURATION`   | How long one loop of the effects takes, in milliseconds. A shorter one than 1000 is taken as 1000, so nothing flashes.                                                                                                                         |
| `interval`   | `number`                                                                | `half of `duration`` | How long each frame of a series has, in milliseconds, its change into the next included. A shorter one than 500 is taken as 500.                                                                                                               |
| `isActive`   | `boolean`                                                               | `true`               | Whether the mark is moving. Set to `false`, it finishes the loop it's in, goes back to the first frame and holds still there.                                                                                                                  |
| `size`       | `'small'` \| `'medium'` \| `'large'`                                    | —                    | The mark's size, on Icon's scale.                                                                                                                                                                                                              |
| `label`      | `string`                                                                | —                    | Names the mark, such as "Thinking", for one that stands on its own: it gets `role="img"` and this name. Left out, the mark is decoration and hidden from assistive technology, since the text beside it says what's happening.                 |
| `textColor`  | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —                    | Text color helper, which a shape filled with `currentColor` takes.                                                                                                                                                                             |
| `bgColor`    | [Bulma color](../helpers/valid-values.md) \| `'inherit'` \| `'current'` | —                    | Background color helper.                                                                                                                                                                                                                       |
| `ref`        | `React.Ref<HTMLSpanElement>`                                            | —                    | Forwarded to the underlying element.                                                                                                                                                                                                           |
| `...`        | All standard `<span>` attributes and Bulma helper props                 | —                    | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                              |

**Types:**

- `ThinkingMarkEffect`: `'spin'` | `'turn'` | `'squish'` | `'pop-y'` | `'pop-x'` | `'collapse'` | `'pulse'` | `'fade'` | `'blur'` | `'fuzz'` | `'fan'` | `'flow'` — A way the mark moves. Any set of them runs at once: `spin` turns it all the way round, `turn` rocks it from side to side, `squish` presses it wide then tall, `pop-y` hops it upward and `pop-x` springs it sideways, `collapse` shrinks it to a dot and back, `pulse` swells it a little, `fade` and `blur` take it faint or soft and back, `fuzz` roughens its edges, `fan` opens faint copies of it from below like a hand of cards, and `flow` ripples the outline of a shape.
- `ThinkingMarkFrame`: `string` | `{ viewBox: string; paths: ThinkingMarkPath[] }` | `React.ReactElement` — One frame of the mark: an image's URL, a shape, or an element such as an inline `<svg>`.
- `ThinkingMarkPath`: One path of a shape. Its fields:
  - `d`: `string` — **Required.** The path's outline, as an SVG path's `d`: one closed outline.
  - `fill`: `string` — Its fill. Two six-digit hex colors mix as one shape becomes the next. Default `'currentColor'`.

<!-- /bestax:generated props -->

---

## CSS & Sass Variables

<!-- bestax:generated cssvars -->

`ThinkingMark` registers these variables on its own `.thinking-mark` element. Override them there (or via `className`) — a value set on an ancestor is only inherited, and loses to the component-level declaration. See [Theme](../helpers/theme.md).

| CSS Variable                            | Sass Variable                    | Default  |
| --------------------------------------- | -------------------------------- | -------- |
| `--bulma-thinking-mark-size`            | `$thinking-mark-size`            | `1.5rem` |
| `--bulma-thinking-mark-size-small`      | `$thinking-mark-size-small`      | `1rem`   |
| `--bulma-thinking-mark-size-medium`     | `$thinking-mark-size-medium`     | `2rem`   |
| `--bulma-thinking-mark-size-large`      | `$thinking-mark-size-large`      | `3rem`   |
| `--bulma-thinking-mark-duration`        | `$thinking-mark-duration`        | `3200ms` |
| `--bulma-thinking-mark-turn-angle`      | `$thinking-mark-turn-angle`      | `13deg`  |
| `--bulma-thinking-mark-squish-amount`   | `$thinking-mark-squish-amount`   | `0.085`  |
| `--bulma-thinking-mark-collapse-amount` | `$thinking-mark-collapse-amount` | `0.58`   |
| `--bulma-thinking-mark-pulse-amount`    | `$thinking-mark-pulse-amount`    | `0.11`   |
| `--bulma-thinking-mark-fade-opacity`    | `$thinking-mark-fade-opacity`    | `0.38`   |
| `--bulma-thinking-mark-blur-amount`     | `$thinking-mark-blur-amount`     | `0.06`   |
| `--bulma-thinking-mark-fan-angle`       | `$thinking-mark-fan-angle`       | `30deg`  |
| `--bulma-thinking-mark-fan-opacity`     | `$thinking-mark-fan-opacity`     | `0.4`    |

<!-- /bestax:generated cssvars -->
