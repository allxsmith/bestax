---
title: Gauge
sidebar_label: Gauge
description: The `Gauge` component draws one reading against a scale, round or straight, with its normal range, its limits, the value in figures and its status in words.
---

# Gauge

## Overview

<!-- bestax:generated overview -->

The `Gauge` component draws one reading against a scale, round or straight, with its normal range, its limits, the value in figures and its status in words.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-charts` package, which the
[Charts guide](../../guides/library/charts/index.md) shows how to install. Recharts draws no gauge,
so this one draws its own. Use it for one level within a range, such as a pressure, a temperature
or a tank, where what matters is whether it's normal. For a share of a whole that fills from zero,
[`RingProgress`](../elements/ringprogress.md) is simpler.

---

## Import

<!-- bestax:generated import -->

```tsx
import { Gauge } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

`value` is the reading, and `min` and `max` are the ends of its scale. `normalRange` shades the
readings that are normal, and each of `limits` marks a value that's trouble to go past. The gauge
writes the reading's status from them in words. `label` names the gauge; it's required, because
it's what a screen reader announces.

```tsx live
<Gauge
  label="Line pressure"
  value={5.6}
  max={10}
  unit=" bar"
  normalRange={[4, 7]}
  limits={[
    { value: 1.5, label: 'Low limit', when: 'below' },
    { value: 8.5, label: 'High limit' },
  ]}
/>
```

### Normal Range and Limits

Both ends of `normalRange` count as normal, and a reading outside it is above or below normal. A
limit is crossed once the reading goes past it, on the side `when` names, and the stretch past it
is hatched. Crossing a limit says more than being out of the normal range, so that's what the
status says, with the farthest limit crossed where there are several.

Each status has its own words and its own shape: a circle for normal, a triangle that points the
way the reading is out, and an octagon with an exclamation mark for a limit crossed.

```tsx live
function example() {
  const gauge = {
    label: 'Line pressure',
    max: 10,
    unit: ' bar',
    normalRange: [4, 7],
    limits: [
      { value: 7.8, label: 'Warning', color: 'warning' },
      { value: 9, label: 'Trip' },
    ],
  } as const;

  return (
    <Columns>
      <Column>
        <Gauge {...gauge} value={7.4} />
      </Column>
      <Column>
        <Gauge {...gauge} value={8.3} />
      </Column>
      <Column>
        <Gauge {...gauge} value={9.6} />
      </Column>
    </Columns>
  );
}
```

### Straight

`shape="straight"` draws the same scale as a bar. It runs across, or up with
`orientation="vertical"`, such as for a tank. The word names the way the scale itself runs, as a
slider's does, so it isn't `BarChart`'s `orientation`, whose `vertical` bars run across.

```tsx live
<Columns>
  <Column>
    <Gauge
      label="Coolant temperature"
      shape="straight"
      value={-18}
      min={-40}
      max={60}
      unit=" °C"
      normalRange={[-10, 25]}
    />
  </Column>
  <Column>
    <Gauge
      label="Clean water"
      shape="straight"
      orientation="vertical"
      value={150}
      max={400}
      unit=" L"
      normalRange={[180, 360]}
      limits={[{ value: 80, label: 'Low limit', when: 'below' }]}
    />
  </Column>
</Columns>
```

### An Earlier Reading

`previousValue` draws a hollow pointer, and `previousLabel` says what it is in the key and the
table. It's larger than the present one and under it, so both show when the reading hasn't moved.

```tsx live
<Gauge
  label="Line pressure"
  value={7.6}
  max={10}
  unit=" bar"
  normalRange={[4, 7]}
  previousValue={5.6}
  previousLabel="An hour ago"
/>
```

### No Reading

A `value` of `null` is no reading, such as from a sensor that's offline. The gauge says so and
draws no pointer.

```tsx live
<Gauge label="Fan speed" value={null} max={3000} normalRange={[900, 2400]} />
```

### The Ring

`startAngle` and `endAngle` set where a round scale starts and ends, in degrees counter-clockwise
from three o'clock, as [`RadialBarChart`](./radialbarchart.md) counts them. `height` is the most
the ring is tall, and it's narrower than that in a narrow column.

```tsx live
<Columns>
  <Column>
    <Gauge
      label="Fan speed"
      value={1840}
      max={3000}
      unit=" rpm"
      startAngle={180}
      endAngle={0}
    />
  </Column>
  <Column>
    <Gauge
      label="Heading"
      value={128}
      max={360}
      tickCount={9}
      unit="°"
      startAngle={90}
      endAngle={-270}
    />
  </Column>
</Columns>
```

### Small Gauges

The gauge measures the room it has. In a narrow column it draws fewer ticks, sizes the figures to
keep clear of the pointer, and writes what doesn't fit inside the ring under it, so a wall of
gauges stays readable on a phone. Turn the key off with `hasLegend={false}` where the gauges share
what it would say, and show each one's name with `showLabel`.

```tsx live
function example() {
  const readings = [
    {
      label: 'Coolant',
      value: -18,
      min: -40,
      max: 60,
      unit: ' °C',
      normalRange: [-10, 25],
    },
    {
      label: 'Steam',
      value: 12480.5,
      max: 20000,
      unit: ' kPa',
      normalRange: [9000, 14000],
    },
    {
      label: 'Battery',
      value: 12,
      unit: '%',
      normalRange: [40, 100],
      limits: [{ value: 20, label: 'Low limit', when: 'below' }],
    },
    {
      label: 'Oxygen',
      value: 20.9,
      min: 15,
      max: 25,
      unit: '%',
      normalRange: [19.5, 23.5],
    },
  ] as const;

  return (
    <Grid minCol={6}>
      {readings.map(reading => (
        <Cell key={reading.label}>
          <Gauge
            {...reading}
            showLabel
            hasLegend={false}
            textAlign="centered"
          />
        </Cell>
      ))}
    </Grid>
  );
}
```

### Formatting Values

Values are written as [`useNumberFormat`](../helpers/localeprovider.md) writes a number, in the
`LocaleProvider`'s locale, with a minus sign rather than a hyphen. `valueFormatter` writes them
your way instead, the ticks among them. `unit` follows the reading and the other values, and the
ticks go without it to save their room.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  return (
    <Gauge
      label="Cost per hour"
      value={42.5}
      max={80}
      normalRange={[20, 50]}
      limits={[{ value: 65, label: 'Budget' }]}
      valueFormatter={value => dollars.format(value)}
    />
  );
}
```

### A Live Reading

A gauge that updates isn't announced by itself. A reading that changes every second would talk
over everything else on the page, so a screen reader reads a gauge when its reader gets to it.
Announce the change that matters instead, when the status changes, with a
[`StatusRegion`](../helpers/statusregion.md) that's there from the start.

```tsx live
function example() {
  const limit = 8.5;
  const [pressure, setPressure] = useState(5.6);
  const isHigh = pressure > limit;
  const alerts = isHigh
    ? [{ id: 'high', text: 'Line pressure is past its high limit' }]
    : [];

  return (
    <>
      <Gauge
        label="Line pressure"
        value={pressure}
        max={10}
        unit=" bar"
        normalRange={[4, 7]}
        limits={[{ value: limit, label: 'High limit' }]}
      />
      <StatusRegion items={alerts} describe={alert => alert.text} />
      <Buttons mt="3" isCentered>
        <Button size="small" onClick={() => setPressure(isHigh ? 5.6 : 9.2)}>
          {isHigh ? 'Release the pressure' : 'Raise the pressure'}
        </Button>
      </Buttons>
    </>
  );
}
```

### Right to Left

In a right-to-left page a straight scale that runs across starts on the right, and the key and the
figures follow the page too. A round scale keeps running clockwise, as dials and clocks do in
every script, and swapping `startAngle` and `endAngle` turns it round. A scale that runs up is the
same in both.

```tsx live
<LocaleProvider dir="rtl">
  <Gauge
    label="Line pressure"
    shape="straight"
    value={7.6}
    max={10}
    unit=" bar"
    normalRange={[4, 7]}
  />
</LocaleProvider>
```

### Values It Can't Draw

A development build warns about these, and the gauge draws what it can:

- A `min` that isn't below `max` is no scale. The gauge draws an empty ring or bar, and still
  writes the reading and its status.
- A `value` or a `previousValue` of `NaN` or `Infinity` is no reading.
- A `normalRange` with its high end first is turned round, and one that isn't two numbers is left
  out.
- A limit or a `normalRange` off the scale isn't drawn, and still counts toward the status. A
  `normalRange` that's partly off it is drawn as far as the scale goes.
- A reading off the scale has its pointer at the nearest end, and the figures give the reading.
  That one is no mistake, so there's no warning.

---

## Theming

The gauge draws from CSS variables that fall back to Bulma's tokens, so it follows `Theme` and dark
mode with nothing set. Set them in your stylesheet to change them:

```css
:root {
  --bulma-chart-text-color: var(--bulma-text); /* ticks, pointers and words */
  --bulma-chart-label-color: var(--bulma-text-strong); /* the figures */
}
```

The scale itself is a tint of the text color. `color` sets the normal range's color, and each limit has a `color` of its own. The
[BarChart's Theming section](./barchart.md#theming) lists the variables the other charts draw with.

---

## Accessibility

- The gauge is a `<figure>` named by `label`, which also captions the data table. Its drawing is a
  `meter` with the same name, its scale's ends and its reading, and its value is read with its unit
  and its status, such as "9.2 bar, High limit crossed".
- With no reading, or no scale to put it on, the drawing is an image whose name says so, such as
  "Fan speed: No reading", since a meter has to have a value within a range.
- A data table of what the drawing shows renders beside it, visually hidden with Bulma's
  `is-sr-only`: the reading, its status, the normal range, each limit with the side of it that's trouble,
  the earlier reading and the scale. `showTable` puts it on screen.
- No status is told by color alone. Each has its own words and its own shape, a limit is a line
  across the scale with the stretch past it hatched, and the earlier pointer is hollow.
- In forced colors, the text, the ticks, the pointers and every mark's edge take the page's text
  color. The fills keep their own, and the hatching still tells the stretch past a limit from the
  normal range.
- The key is `aria-hidden`, since the data table says the same.
- A change of reading isn't announced. See [A Live Reading](#a-live-reading) for how to announce a
  change of status.
- The pointer moves with no animation, so there's nothing to reduce.

---

## Related Components

- [`RingProgress`](../elements/ringprogress.md): A share of a whole, as a ring that fills from
  zero.
- [`RadialBarChart`](./radialbarchart.md): Several values as bars bent into rings.
- [`StatusRegion`](../helpers/statusregion.md): Announces a change of status to screen readers.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the gauge writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- [WAI-ARIA Meter Pattern](https://www.w3.org/WAI/ARIA/apg/patterns/meter/)
- [Storybook: Gauge Stories](https://bestax.io/storybook/?path=/docs/charts-gauge--docs)

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                | Default        | Description                                                                                                                                                                                                                                                                                                                                                                                       |
| ---------------- | --------------------------------------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value`          | `number` \| `null`                                  | —              | **Required.** The reading. `null` is no reading, such as from a sensor that's offline: the gauge says so and draws no pointer. One off the scale puts the pointer at the nearest end, and the figures still give the reading.                                                                                                                                                                     |
| `min`            | `number`                                            | `0`            | The low end of the scale, which can be below zero. It has to be less than `max`.                                                                                                                                                                                                                                                                                                                  |
| `max`            | `number`                                            | `100`          | The high end of the scale.                                                                                                                                                                                                                                                                                                                                                                        |
| `shape`          | `'round'` \| `'straight'`                           | `'round'`      | Draws the scale as a ring, open at the bottom, or as a straight bar.                                                                                                                                                                                                                                                                                                                              |
| `orientation`    | `'horizontal'` \| `'vertical'`                      | `'horizontal'` | Which way a straight scale runs: across, or up with `vertical`. It names the way the scale itself runs, as a slider's orientation does, where `BarChart`'s names the way its category axis is turned, so there `vertical` bars run across. A round gauge ignores it.                                                                                                                              |
| `normalRange`    | `readonly [number, number]`                         | —              | The readings that are normal, `[low, high]`, shaded on the scale. Both ends count as normal. A reading outside it is above or below normal, which the gauge writes in words.                                                                                                                                                                                                                      |
| `limits`         | `readonly GaugeLimit[]`                             | `[]`           | The values that are trouble to go past, each marked across the scale with the stretch past it hatched. A reading past one says so in words, with the farthest one it's past.                                                                                                                                                                                                                      |
| `previousValue`  | `number` \| `null`                                  | —              | An earlier reading, drawn as a hollow pointer behind the present one, such as the reading an hour ago.                                                                                                                                                                                                                                                                                            |
| `previousLabel`  | `string`                                            | `'Earlier'`    | What the key and the table call `previousValue`, such as "An hour ago".                                                                                                                                                                                                                                                                                                                           |
| `color`          | `ChartColor`                                        | `'success'`    | The color of `normalRange`.                                                                                                                                                                                                                                                                                                                                                                       |
| `hasTicks`       | `boolean`                                           | `true`         | Draws ticks with their values beside the scale. One whose label would run into another's is left out, and the ends of the scale come first.                                                                                                                                                                                                                                                       |
| `tickCount`      | `number`                                            | `5`            | About how many ticks the scale has, at round values, with its two ends always among them. A small gauge draws fewer.                                                                                                                                                                                                                                                                              |
| `showValue`      | `boolean`                                           | `true`         | Writes the reading in figures. The data table gives it either way.                                                                                                                                                                                                                                                                                                                                |
| `showStatus`     | `boolean`                                           | `true`         | Writes the reading's status in words beside a shape of its own, such as "Above normal", on a gauge with a `normalRange` or `limits`. Without it, the status is still read by a screen reader and in the data table.                                                                                                                                                                               |
| `hasLegend`      | `boolean`                                           | `true`         | Shows a key to the marks: the normal range, each limit and the earlier reading, each with its value. Screen readers skip it, and read the same from the data table.                                                                                                                                                                                                                               |
| `legendPosition` | `'top'` \| `'bottom'`                               | `'bottom'`     | Where the key sits.                                                                                                                                                                                                                                                                                                                                                                               |
| `startAngle`     | `number`                                            | `210`          | Where a round scale starts, in degrees counter-clockwise from three o'clock, as `RadialBarChart` counts them. The scale runs clockwise from here to `endAngle` by default, in a right-to-left page too.                                                                                                                                                                                           |
| `endAngle`       | `number`                                            | `-30`          | Where a round scale ends, in degrees, as `startAngle` is. 180 and 0 draw a half ring, and an `endAngle` greater than `startAngle` runs the scale counter-clockwise.                                                                                                                                                                                                                               |
| `labels`         | `GaugeLabels`                                       | —              | The text the gauge writes itself, to translate.                                                                                                                                                                                                                                                                                                                                                   |
| `valueFormatter` | `ChartValueFormatter`                               | —              | Writes each value: the figures, the ticks, the key and the data table. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale, with a minus sign rather than a hyphen.                                                                                                                                                                            |
| `unit`           | `string`                                            | —              | Written after the reading and the other values, such as `%` or ` bar`. One that starts with a space is written smaller than the figures. The ticks go without it, to save their room.                                                                                                                                                                                                             |
| `width`          | `ChartSize`                                         | `'100%'`       | The gauge's width, in pixels or as a percentage of its container. It's drawn on the server as well as in the browser, which then fits it to the width it has, so its text keeps its size in a narrow column.                                                                                                                                                                                      |
| `height`         | `number`                                            | `200`          | The most a round gauge is tall, and how tall an upright one is, in pixels. A round gauge is as tall as its ring needs at its width, up to this. A straight gauge that runs across is as tall as its parts.                                                                                                                                                                                        |
| `className`      | `string`                                            | —              | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                  |
| `label`          | `string`                                            | —              | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                          |
| `description`    | `string`                                            | —              | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                        |
| `showLabel`      | `boolean`                                           | `false`        | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                     |
| `showTable`      | `boolean`                                           | `false`        | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width. |
| `ref`            | `React.Ref<HTMLElement>`                            | —              | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                             |
| `...`            | All standard HTML attributes and Bulma helper props | —              | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                 |

**Types:**

- `ChartColor`: [Bulma color](../helpers/valid-values.md) | `` `${(typeof paletteColors)[number]}-${(typeof validColorShades)[number]}` `` | `(string & {})` — A color for a series, a slice or a mark. A Bulma color name such as `primary` or `grey-light`, a shade of one of Bulma's six palette colors such as `primary-60` or `info-dark`, or any CSS color, such as `#3e8ed0`, `var(--brand)` or `url(#stripes)` for a pattern the chart's children define. A Bulma name draws with Bulma's own CSS variable, so it follows `Theme` and dark mode.
- `ChartSize`: `number` | `` `${number}%` `` — A chart's width or height: pixels, or a percentage of its container.
- `ChartValueFormatter`: `(value: number) => string` — Writes a value for the axes, the tooltip, the labels and the data table.
- `GaugeLabels`: The text a gauge writes itself, to translate. Its fields:
  - `normal`: `string` — The status of a reading inside `normalRange`, and the key's name for the range. Default `'Normal'`.
  - `aboveNormal`: `string` — The status of a reading over `normalRange`. Default `'Above normal'`.
  - `belowNormal`: `string` — The status of a reading under `normalRange`. Default `'Below normal'`.
  - `limitCrossed`: `(label: string) => string` — The status of a reading past a limit, from the limit's `label`. Without one, it reads "High limit crossed".
  - `withinLimits`: `string` — The status of a reading past no limit, on a gauge with no `normalRange`. Default `'Within limits'`.
  - `aboveScale`: `string` — The status of a reading over `max`, where no limit or `normalRange` says more. Default `'Above the scale'`.
  - `belowScale`: `string` — The status of a reading under `min`, where no limit or `normalRange` says more. Default `'Below the scale'`.
  - `noReading`: `string` — The status of a gauge with no reading. Default `'No reading'`.
  - `range`: `(low: string, high: string) => string` — Writes a range from its two ends. Without one, it reads "4 to 7".
  - `aboveLimit`: `(value: string) => string` — Writes a limit that's trouble to go over in the data table, from its value. Without one, it reads "Above 8.5".
  - `belowLimit`: `(value: string) => string` — Writes a limit that's trouble to go under in the data table, from its value. Without one, it reads "Below 1.5".
  - `measure`: `string` — The data table's first column header. Default `'Measure'`.
  - `value`: `string` — The data table's second column header. Default `'Value'`.
  - `reading`: `string` — The data table's row for the reading. Default `'Reading'`.
  - `status`: `string` — The data table's row for the status. Default `'Status'`.
  - `normalRange`: `string` — The data table's row for `normalRange`. Default `'Normal range'`.
  - `scale`: `string` — The data table's row for the scale's two ends. Default `'Scale'`.
- `GaugeLimit`: A value on a gauge's scale that's trouble to go past. Its fields:
  - `value`: `number` — **Required.** Where it is on the scale.
  - `label`: `string` — **Required.** Its name, such as "High limit", written in the key, the table and the status.
  - `when`: `'above'` | `'below'` — The side of it that's trouble. A reading at the limit itself isn't past it. Default `'above'`.
  - `color`: `ChartColor` — The color of its mark and of the stretch past it. Default `'danger'`.

<!-- /bestax:generated props -->
