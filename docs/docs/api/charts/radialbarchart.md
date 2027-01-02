---
title: RadialBarChart
sidebar_label: RadialBarChart
description: The `RadialBarChart` component draws values as bars bent into rings, one ring per value, each filled as far as its value goes toward a full ring.
---

# RadialBarChart

## Overview

<!-- bestax:generated overview -->

The `RadialBarChart` component draws values as bars bent into rings, one ring per value, each filled as far as its value goes toward a full ring.

<!-- /bestax:generated overview -->

It wraps [Recharts' `RadialBarChart`](https://recharts.github.io/en-US/api/RadialBarChart/) and
comes from the `@allxsmith/bestax-charts` package, which the
[Charts guide](../../guides/library/charts/index.md) shows how to install. You give it `data`, the bars
from the innermost ring out, each with a `name`, a `value` and an optional `color`, and it draws
them with Bulma's colors, a track behind each bar, a legend whose entries hide and show bars, a
tooltip in a Bulma box, and a data table screen readers read.

---

## Import

<!-- bestax:generated import -->

```tsx
import { RadialBarChart } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Each bar of `data` has a `name` and a `value`, and runs clockwise from the top, as `RingProgress`
draws its ring. `max` is the value a full ring stands for. `label` names the chart; it's
required, because it's what a screen reader announces.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'danger' },
    { name: 'Exercise', value: 310, color: 'success' },
    { name: 'Stand', value: 240, color: 'info' },
  ];

  return (
    <RadialBarChart label="Daily goals" data={goals} max={500} hasLegend />
  );
}
```

### The Scale

Without `max`, the largest value is a full ring and the others are drawn against it. Hiding a
bar leaves that scale as it was, so the other bars keep their length. A value past `max` draws a
full ring, and the tooltip and the data table still give the value itself.

```tsx live
function example() {
  const regions = [
    { name: 'North', value: 820, color: 'primary' },
    { name: 'South', value: 540, color: 'link' },
    { name: 'West', value: 310, color: 'info' },
  ];

  return (
    <Columns>
      <Column>
        <RadialBarChart
          label="Sales by region, against the largest"
          showLabel
          data={regions}
          height={240}
        />
      </Column>
      <Column>
        <RadialBarChart
          label="Sales by region, against a target of 1,000"
          showLabel
          data={regions}
          max={1000}
          height={240}
        />
      </Column>
    </Columns>
  );
}
```

### Rings and Angles

`barSize` sets each ring's width in pixels; without it, the rings share the room between the
chart's middle and its edge. `hasBackground={false}` leaves out the track behind each bar.
`startAngle` and `endAngle` set where a bar starts and where a full one ends, in degrees
counter-clockwise from three o'clock, so `startAngle={180}` and `endAngle={0}` draw half rings.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'danger' },
    { name: 'Exercise', value: 310, color: 'success' },
    { name: 'Stand', value: 240, color: 'info' },
  ];

  return (
    <Columns>
      <Column>
        <RadialBarChart
          label="Daily goals, thin rings"
          data={goals}
          max={500}
          barSize={10}
          hasBackground={false}
          height={240}
        />
      </Column>
      <Column>
        <RadialBarChart
          label="Daily goals, half rings"
          data={goals}
          max={500}
          startAngle={180}
          endAngle={0}
          height={240}
        />
      </Column>
    </Columns>
  );
}
```

### Labels

`showLabels` writes each bar's value at its start, in its Bulma color's `-invert` color, which
stays readable on the bar. A bar too short for its value, such as one of 0, leaves the label on
the track, so it's written in the chart's strong text color there.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'danger' },
    { name: 'Exercise', value: 310, color: 'success' },
    { name: 'Stand', value: 240, color: 'info' },
  ];

  return (
    <RadialBarChart
      label="Daily goals"
      data={goals}
      max={500}
      unit=" kcal"
      showLabels
    />
  );
}
```

### Legend and Hidden Bars

`hasLegend` draws a legend below the chart, or above it with `legendPosition="top"`. Each entry
is a toggle button that hides or shows its bar, and the rings shown take its room. A hidden bar
stays in the data table. The chart keeps that state itself, starting from
`defaultHiddenSeries`, or you hold it with `hiddenSeries` and `onHiddenSeriesChange`.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'danger' },
    { name: 'Exercise', value: 310, color: 'success' },
    { name: 'Stand', value: 240, color: 'info' },
  ];
  const [hidden, setHidden] = useState(['Stand']);

  return (
    <>
      <Buttons mb="3">
        <Button size="small" onClick={() => setHidden([])}>
          Show all
        </Button>
      </Buttons>
      <RadialBarChart
        label="Daily goals"
        data={goals}
        max={500}
        hasLegend
        legendPosition="top"
        hiddenSeries={hidden}
        onHiddenSeriesChange={setHidden}
      />
    </>
  );
}
```

### Formatting Values

Values are written as [`useNumberFormat`](../helpers/localeprovider.md) writes a number, in the
`LocaleProvider`'s locale. `valueFormatter` writes them your way instead, in the tooltip, on the
labels and in the data table, and `unit` is written after each one.

```tsx live
function example() {
  const spending = [
    { name: 'Marketing', value: 18250, color: 'primary' },
    { name: 'Engineering', value: 46100, color: 'link' },
    { name: 'Support', value: 9800, color: 'warning' },
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  return (
    <RadialBarChart
      label="Budget spent by team"
      data={spending}
      max={50000}
      valueFormatter={value => dollars.format(value)}
      showLabels
    />
  );
}
```

### Colors

A bar's `color` takes a Bulma color name (`primary`, `info`, `grey-dark` and the rest), a shade
of one of Bulma's six palette colors (`primary-30`, `info-dark`), or any CSS color. Bulma names
draw with Bulma's own CSS variables, so they follow [`Theme`](../helpers/theme.md) and dark mode.
A bar with no color takes the next of Bulma's palette colors.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'danger-40' },
    { name: 'Exercise', value: 310, color: 'danger-55' },
    { name: 'Stand', value: 240, color: 'danger-70' },
  ];

  return (
    <RadialBarChart
      label="Daily goals"
      data={goals}
      max={500}
      showLabels
      hasLegend
    />
  );
}
```

### Showing the Data Table

The data table is always there for screen readers: a row per bar, with its value and how much of
`max` it fills. `showTable` puts it on screen too, below the chart, and `showLabel` shows
the chart's label above it as a caption. `labels` renames the table's columns, and the share in
the tooltip, for a page in another language.

```tsx live
function example() {
  const goals = [
    { name: 'Bouger', value: 420 },
    { name: 'Exercice', value: 310 },
    { name: 'Debout', value: 240 },
  ];

  return (
    <RadialBarChart
      label="Objectifs du jour"
      showLabel
      showTable
      data={goals}
      max={500}
      labels={{ name: 'Objectif', value: 'Fait', share: 'Part' }}
      height={220}
    />
  );
}
```

### Recharts Props and Children

Each Recharts part the chart draws takes its own props after the chart's: `radialBarProps` for
Recharts' `RadialBar` (here, rounded ends), `chartProps` for its `RadialBarChart` (here, a larger
hole in the middle), and `tooltipProps`. `children` adds more Recharts elements, such as
`<defs>` for a pattern a bar names with `url(#id)`.

```tsx live
function example() {
  const goals = [
    { name: 'Move', value: 420, color: 'url(#move-stripes)' },
    { name: 'Exercise', value: 310, color: 'success' },
    { name: 'Stand', value: 240, color: 'info' },
  ];

  return (
    <RadialBarChart
      label="Daily goals"
      data={goals}
      max={500}
      barSize={18}
      radialBarProps={{ cornerRadius: 9 }}
      chartProps={{ innerRadius: '45%' }}
      hasLegend
    >
      <defs>
        <pattern
          id="move-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-danger)" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="8"
            stroke="var(--bulma-scheme-main)"
            strokeWidth="3"
          />
        </pattern>
      </defs>
    </RadialBarChart>
  );
}
```

### Size

The chart fills its container's width and is 300 pixels tall, and the rings fill the room that
leaves. `width` and `height` take pixels or a percentage of the container. A chart sized in
pixels draws on the server as well; one sized in percent draws once the browser has measured its
container, and its legend and data table render on the server either way.

```tsx live
<RadialBarChart
  label="Two goals"
  data={[
    { name: 'Move', value: 420 },
    { name: 'Stand', value: 240 },
  ]}
  max={500}
  width={220}
  height={180}
/>
```

---

## Theming

The chart draws its own lines and text from CSS variables that fall back to Bulma's tokens, so
it follows `Theme` and dark mode with nothing set. Radial bars use these, and the
[`BarChart` Theming section](./barchart.md#theming) lists the rest:

```css
:root {
  --bulma-chart-track-color: var(--bulma-border-weak); /* the track */
  --bulma-chart-text-color: var(--bulma-text-weak); /* labels on CSS colors */
}
```

---

## Accessibility

- The chart is a `<figure>` named by `label`. The drawing is named by the same caption, and the
  data table's caption is the same name. `description` is read with the name of both.
- A data table of every bar renders beside the drawing, visually hidden with Bulma's
  `is-sr-only`, so a screen reader reads the numbers the rings show
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). Each row has the
  bar's name as its row header, then its value and how much of `max` it fills. A hidden bar stays
  in it. `showTable` puts it on screen, in Bulma's `table-container`, which scrolls a table wider
  than the chart sideways inside itself. While it does, the container is a region a keyboard can
  reach and scroll, named by the table's caption.
- The drawing is a tab stop. Once it has focus, the tooltip shows the innermost bar, the right
  and left arrow keys move out and in through the bars, and Enter hides and shows the tooltip
  (Recharts' keyboard layer).
- Each legend entry is a `button` with `aria-pressed`. A hidden bar's swatch is drawn hollow and
  its label greyed, so its state isn't told by color alone.
- The swatches in the legend and tooltip are `aria-hidden`; each entry's text says which bar it
  is.
- The drawing doesn't name the bars, so they're told apart by their order and their color. The
  legend lists them from the innermost ring out, and the tooltip and the data table name them.
  `max` is shown only by the track; say what a full ring means in `description` when it matters.
- A label takes its Bulma color's `-invert` color; on a CSS color it takes the chart's text
  color, so check that it reads. A label too long for its bar sits on the track instead, in the
  chart's strong text color.

---

## Related Components

- [`PieChart`](./piechart.md): Parts of a whole as the slices of a pie or a donut.
- [`FunnelChart`](./funnelchart.md): The stages of a process, each as wide as its value.
- [`RingProgress`](../elements/ringprogress.md): One value, or a few, drawn as a ring.
- [`BarChart`](./barchart.md): Values as bars, one group per category.
- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- In the gallery, Personal Finance (Saving and Investing): [Savings Goal Progress](../../guides/library/charts/gallery/personal-finance-saving.md#savings-goal-progress)
- In the gallery, Engineering and DevOps (Delivery): [DORA Metrics](../../guides/library/charts/gallery/devops-delivery.md#dora-metrics)
- In the gallery, Education: [A Learner's Progress](../../guides/library/charts/gallery/education.md#a-learners-progress)
- In the gallery, Energy and Climate: [Output Against Capacity](../../guides/library/charts/gallery/energy-climate.md#output-against-capacity)
- In the gallery, Manufacturing and Quality: [Overall Effectiveness](../../guides/library/charts/gallery/manufacturing.md#overall-effectiveness)
- In the gallery, Travel and Hotels: [The Front Desk at Noon](../../guides/library/charts/gallery/travel-hotels.md#the-front-desk-at-noon)
- [Recharts: RadialBarChart](https://recharts.github.io/en-US/api/RadialBarChart/)
- [Recharts: RadialBar](https://recharts.github.io/en-US/api/RadialBar/)
- [Storybook: RadialBarChart Stories](https://bestax.io/storybook/?path=/docs/charts-radialbarchart--docs)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                           | Default                                                                                          | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `data`                 | `readonly ChartSlice[]`                                        | —                                                                                                | **Required.** The bars, from the innermost ring out, each a `name`, a `value` and an optional `color`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hiddenSeries`         | `string[]`                                                     | —                                                                                                | The names of the bars that are hidden, when you hold that state. A hidden bar leaves the drawing and the tooltip, and the rings shown take its room, but it stays in the data table.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `barSize`              | `number`                                                       | —                                                                                                | The width of each ring, in pixels. Without one, the rings share the room between the chart's middle and its edge. Rings wider than their share of it overlap.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `startAngle`           | `number`                                                       | `90`                                                                                             | Where each bar starts, in degrees counter-clockwise from three o'clock. The default and `endAngle`'s run the bars clockwise from the top, as `RingProgress` does.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `endAngle`             | `number`                                                       | `-270`                                                                                           | Where a bar of value `max` ends, in degrees counter-clockwise from three o'clock.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasBackground`        | `boolean`                                                      | `true`                                                                                           | Draws each bar's track, the full ring a bar of value `max` fills.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `max`                  | `number`                                                       | `the largest value in `data`, hidden bars included, so hiding one leaves the others as they are` | The value a full ring stands for. A larger value still draws a full ring, and one below zero an empty one. A `max` that isn't more than 0 is ignored.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `showLabels`           | `boolean`                                                      | `false`                                                                                          | Writes each bar's value at its start. The label takes the `-invert` color of a Bulma color, which stays readable on the bar; on a CSS color it takes the chart's text color, so check that it reads. A bar too short for its label, such as one of 0, leaves it on the track, in the chart's strong text color.                                                                                                                                                                                                                                                                                                                                                                                                 |
| `radialBarProps`       | `Partial<Omit<RadialBarProps, 'ref'>>`                         | —                                                                                                | Props passed to Recharts' `RadialBar`, after the chart's own, such as `cornerRadius`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `chartProps`           | `Partial<React.ComponentProps<typeof RechartsRadialBarChart>>` | —                                                                                                | Props passed to Recharts' `RadialBarChart`, after the chart's own, such as `innerRadius` for the size of the hole in the middle.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `hasLegend`            | `boolean`                                                      | `false`                                                                                          | Shows a legend of the slices. Each entry is a toggle button that hides or shows its slice.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `defaultHiddenSeries`  | `string[]`                                                     | —                                                                                                | The names of the slices hidden to begin with, when the chart holds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onHiddenSeriesChange` | `(hiddenSeries: string[]) => void`                             | —                                                                                                | Called with the names of the hidden slices when the legend changes them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `labels`               | `{ name?: string; value?: string; share?: string }`            | —                                                                                                | The data table's column headers and the tooltip's name for a share, for a page in another language. The table lists each slice's name, its value and its share: of the whole on a `PieChart`, of the first stage on a `FunnelChart`, and of `max` on a `RadialBarChart`.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tooltipProps`         | `Partial<TooltipProps>`                                        | —                                                                                                | Props passed to Recharts' `Tooltip`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`            | `string`                                                       | —                                                                                                | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `label`                | `string`                                                       | —                                                                                                | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `description`          | `string`                                                       | —                                                                                                | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `showLabel`            | `boolean`                                                      | `false`                                                                                          | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `showTable`            | `boolean`                                                      | `false`                                                                                          | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width.                                                                                                                                                                                                                                                                                                               |
| `hasTooltip`           | `boolean`                                                      | `true`                                                                                           | Shows a tooltip with the values under the pointer, or under the keyboard focus as the arrow keys move through the chart. One too wide for a narrow chart wraps its lines to stay inside it, unless `tooltipProps` gives it its own `content`, or takes its place out of the chart's hands with a `portal`, an `allowEscapeViewBox` whose `x` is `true`, or a `position` with a number for `x`. The tooltip has no such cap on its height: one taller than the plot, such as many long lines wrapped in a short, narrow chart, runs past the plot's bottom, over the axis and what follows the chart. So such a chart wants a `height` whose plot, what's left of it once the axes are drawn, holds the tooltip. |
| `valueFormatter`       | `ChartValueFormatter`                                          | —                                                                                                | Writes each value on the axes, in the tooltip, on the labels and in the data table. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `unit`                 | `string`                                                       | —                                                                                                | Written after every value, such as `%` or ` kg`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `width`                | `ChartSize`                                                    | `'100%'`                                                                                         | The chart's width, in pixels or as a percentage of its container. A percentage makes the chart follow its container's size as the browser measures it. Recharts draws in the browser either way: a server render holds the figure, its caption, legend and data table, and the drawing appears once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                          |
| `height`               | `ChartSize`                                                    | `300`                                                                                            | The chart's height, in pixels or as a percentage of its container, which then needs a height of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `children`             | `React.ReactNode`                                              | —                                                                                                | More Recharts elements to draw inside the chart, such as a `Brush`, a `ReferenceArea`, or `<defs>` for a pattern a color names with `url(#id)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `legendPosition`       | `'top'` \| `'bottom'`                                          | `'bottom'`                                                                                       | Where the legend sits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `ref`                  | `React.Ref<HTMLElement>`                                       | —                                                                                                | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`                  | All standard HTML attributes and Bulma helper props            | —                                                                                                | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

- `ChartColor`: [Bulma color](../helpers/valid-values.md) | `` `${(typeof paletteColors)[number]}-${(typeof validColorShades)[number]}` `` | `(string & {})` — A color for a series, a slice or a mark. A Bulma color name such as `primary` or `grey-light`, a shade of one of Bulma's six palette colors such as `primary-60` or `info-dark`, or any CSS color, such as `#3e8ed0`, `var(--brand)` or `url(#stripes)` for a pattern the chart's children define. A Bulma name draws with Bulma's own CSS variable, so it follows `Theme` and dark mode.
- `ChartSize`: `number` | `` `${number}%` `` — A chart's width or height: pixels, or a percentage of its container.
- `ChartSlice`: One slice of a chart that draws parts of a whole: a name and a value. Its fields:
  - `name`: `string` — **Required.** What the legend, the tooltip and the data table call it, and the name `hiddenSeries` holds. Give each slice a name no other has: the chart tells its slices apart by name, so two of one name share a legend entry and a tooltip.
  - `value`: `number` — **Required.** Its value.
  - `color`: `ChartColor` — Its color. Without one, it takes the next of Bulma's palette colors.
- `ChartValueFormatter`: `(value: number) => string` — Writes a value for the axes, the tooltip, the labels and the data table.

<!-- /bestax:generated props -->
