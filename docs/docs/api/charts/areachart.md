---
title: AreaChart
sidebar_label: AreaChart
description: The `AreaChart` component draws values as filled areas across the categories, one over another, stacked, as shares of a whole or split in two colors at zero.
---

# AreaChart

## Overview

<!-- bestax:generated overview -->

The `AreaChart` component draws values as filled areas across the categories, one over another, stacked, as shares of a whole or split in two colors at zero.

<!-- /bestax:generated overview -->

It wraps [Recharts' `AreaChart`](https://recharts.github.io/en-US/api/AreaChart/) and comes from
the `@allxsmith/bestax-charts` package, which the [Charts guide](../../guides/library/charts/index.md)
shows how to install. You give it rows of `data`, the `dataKey` that holds each row's category,
and the `series` to draw, and it draws them with Bulma's colors, a legend whose entries hide and
show series, a tooltip in a Bulma box, and a data table screen readers read.

---

## Import

<!-- bestax:generated import -->

```tsx
import { AreaChart } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Each row of `data` is a category, and each series names the key of the rows that holds its
values. `label` names the chart; it's required, because it's what a screen reader announces.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800 },
    { month: 'Feb', organic: 3050, paid: 2000 },
    { month: 'Mar', organic: 2370, paid: 1200 },
    { month: 'Apr', organic: 730, paid: 1900 },
    { month: 'May', organic: 2090, paid: 1300 },
  ];

  return (
    <AreaChart
      label="Traffic by source"
      data={traffic}
      dataKey="month"
      series={[
        { name: 'organic', label: 'Organic', color: 'primary' },
        { name: 'paid', label: 'Paid', color: 'info' },
      ]}
      hasLegend
    />
  );
}
```

### Stacked and Percent

`type="stacked"` stacks the areas one on another, so the top edge shows the total.
`type="percent"` stacks them to the same height, so each category shows its split, and the value
axis reads in percent. The tooltip and the data table still show the values the data holds.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800, referral: 420 },
    { month: 'Feb', organic: 3050, paid: 2000, referral: 610 },
    { month: 'Mar', organic: 2370, paid: 1200, referral: 580 },
    { month: 'Apr', organic: 730, paid: 1900, referral: 690 },
  ];
  const series = [
    { name: 'organic', label: 'Organic', color: 'primary' },
    { name: 'paid', label: 'Paid', color: 'info' },
    { name: 'referral', label: 'Referral', color: 'warning' },
  ];

  return (
    <Columns>
      <Column>
        <AreaChart
          label="Traffic, stacked"
          showLabel
          type="stacked"
          data={traffic}
          dataKey="month"
          series={series}
          height={240}
        />
      </Column>
      <Column>
        <AreaChart
          label="Traffic, as shares"
          showLabel
          type="percent"
          data={traffic}
          dataKey="month"
          series={series}
          height={240}
        />
      </Column>
    </Columns>
  );
}
```

To stack some series and not others, leave `type` at its default and give the series that stack
together the same `stackId`.

### Split at Zero

`type="split"` draws the first series alone, in one color above zero and another below it, the
way a balance or a profit runs. `splitColors` sets the two, `success` and `danger` unless you
name others. A reference line at zero makes the split easy to read.

```tsx live
function example() {
  const cashFlow = [
    { month: 'Jan', net: 1200 },
    { month: 'Feb', net: 800 },
    { month: 'Mar', net: -400 },
    { month: 'Apr', net: -900 },
    { month: 'May', net: 300 },
    { month: 'Jun', net: 1500 },
  ];

  return (
    <AreaChart
      label="Net cash flow"
      type="split"
      data={cashFlow}
      dataKey="month"
      series={[{ name: 'net', label: 'Net' }]}
      referenceLines={[{ y: 0 }]}
      hasDots
    />
  );
}
```

### Range Bands

`bands` shades a range around a series, between a lower and an upper key of `data`, such as the
range most values fall in or a forecast's spread. A band names its `series`, its `lower` and
`upper` keys, and a `label`, and a series can have several. Each is drawn in its series' color,
faint and flat, with a thin edge along each bound, and hides and shows with its series. The
tooltip writes each band's range for the category in focus, and the data table gives each bound a
column after its series, headed by `lowerLabel` and `upperLabel`, or by the keys without them.

A band is drawn at the values its keys hold, so it surrounds a series drawn at its own values.
Around a stacked series it isn't drawn, however the series is stacked: by a `stacked` or `percent`
chart, by its own `stackId`, or by a `stackId` in `areaProps`. A split series' band takes the
series' two colors. Below its series' line, a band lies on the series' own fill, so it reads
stronger there than above the line; a `LineChart` draws a band alone.

```tsx live
function example() {
  // A made-up town's average daily high, and the range most days fall in.
  const highs = [
    { month: 'Jan', average: 6, low: 1, high: 11 },
    { month: 'Feb', average: 8, low: 3, high: 13 },
    { month: 'Mar', average: 12, low: 6, high: 18 },
    { month: 'Apr', average: 16, low: 10, high: 22 },
    { month: 'May', average: 20, low: 14, high: 26 },
    { month: 'Jun', average: 24, low: 18, high: 30 },
  ];

  return (
    <AreaChart
      label="Daily highs by month"
      data={highs}
      dataKey="month"
      series={[{ name: 'average', label: 'Average high', color: 'warning' }]}
      bands={[
        {
          series: 'average',
          lower: 'low',
          upper: 'high',
          label: 'Usual range',
          lowerLabel: 'Usual low',
          upperLabel: 'Usual high',
        },
      ]}
      unit="°C"
    />
  );
}
```

### Fill

Each area fades from its top to its bottom, so an area of positive values is strongest along its
edge. `fillOpacity` sets the opacity it starts from, `0.2` unless you set it, and
`hasGradient={false}` fills each area with one flat color at that opacity instead.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800 },
    { month: 'Feb', organic: 3050, paid: 2000 },
    { month: 'Mar', organic: 2370, paid: 1200 },
    { month: 'Apr', organic: 730, paid: 1900 },
  ];
  const series = [
    { name: 'organic', label: 'Organic', color: 'primary' },
    { name: 'paid', label: 'Paid', color: 'info' },
  ];

  return (
    <Columns>
      <Column>
        <AreaChart
          label="Stronger gradient"
          showLabel
          data={traffic}
          dataKey="month"
          series={series}
          fillOpacity={0.6}
          height={220}
        />
      </Column>
      <Column>
        <AreaChart
          label="Flat fill"
          showLabel
          data={traffic}
          dataKey="month"
          series={series}
          hasGradient={false}
          fillOpacity={0.35}
          height={220}
        />
      </Column>
    </Columns>
  );
}
```

### Curves, Dots and Gaps

`curveType` sets how the areas' edges run between their points, as on
[`LineChart`](./linechart.md#curves), and a series' own `curveType` wins. `hasDots` draws a dot
on each point, and a series' `strokeDasharray` dashes its edge. An area runs across a gap in the
data unless `connectNulls={false}` breaks it there.

```tsx live
function example() {
  const requests = [
    { day: 'Mon', requests: 4200 },
    { day: 'Tue', requests: 4800 },
    { day: 'Wed', requests: null },
    { day: 'Thu', requests: 5100 },
    { day: 'Fri', requests: 5600 },
    { day: 'Sat', requests: 3100 },
  ];

  return (
    <AreaChart
      label="Requests per day"
      data={requests}
      dataKey="day"
      series={[
        {
          name: 'requests',
          label: 'Requests',
          color: 'success',
          curveType: 'step',
        },
      ]}
      connectNulls={false}
      hasDots
    />
  );
}
```

### Vertical

`orientation="vertical"` lays the categories down the side, with the areas running across.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800 },
    { month: 'Feb', organic: 3050, paid: 2000 },
    { month: 'Mar', organic: 2370, paid: 1200 },
    { month: 'Apr', organic: 730, paid: 1900 },
  ];

  return (
    <AreaChart
      label="Traffic by source"
      orientation="vertical"
      grid="vertical"
      type="stacked"
      data={traffic}
      dataKey="month"
      series={[
        { name: 'organic', label: 'Organic', color: 'primary' },
        { name: 'paid', label: 'Paid', color: 'info' },
      ]}
      hasLegend
      height={260}
    />
  );
}
```

### Axes, Grid and Labels

`xAxisLabel` and `yAxisLabel` title the axes, and `hasXAxis` and `hasYAxis` turn them off.
`grid` picks the grid lines: `horizontal` (the default), `vertical`, `both` or `none`.
`showLabels` writes each value above its point, the value the data holds even on a stacked chart. A
value with no room before the next point's is left out, so the labels don't run together on a narrow
chart, and the data table still gives every value.

```tsx live
function example() {
  const visits = [
    { day: 'Mon', visits: 320 },
    { day: 'Tue', visits: 410 },
    { day: 'Wed', visits: 380 },
    { day: 'Thu', visits: 450 },
    { day: 'Fri', visits: 290 },
  ];

  return (
    <AreaChart
      label="Visits per day"
      data={visits}
      dataKey="day"
      series={[{ name: 'visits', label: 'Visits', color: 'link' }]}
      xAxisLabel="Day"
      yAxisLabel="Visits"
      grid="both"
      showLabels
    />
  );
}
```

### Two Value Axes

`hasRightYAxis` draws a second value axis on the right, for the series whose `yAxisId` is
`right`, when two series run on different scales. `rightValueFormatter` and `rightUnit` write
the values of that axis and its series apart from the left's: on the axis, in the tooltip, on the
labels and in the data table. Without them, the right takes `valueFormatter` and `unit` too.

```tsx live
function example() {
  const server = [
    { hour: '09:00', requests: 4200, latency: 180 },
    { hour: '10:00', requests: 5300, latency: 210 },
    { hour: '11:00', requests: 6100, latency: 260 },
    { hour: '12:00', requests: 5800, latency: 240 },
  ];

  return (
    <AreaChart
      label="Requests and response time"
      data={server}
      dataKey="hour"
      series={[
        { name: 'requests', label: 'Requests', color: 'primary' },
        {
          name: 'latency',
          label: 'Response time',
          color: 'danger',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      yAxisLabel="Requests"
      rightYAxisLabel="Response time"
      rightUnit=" ms"
      hasLegend
    />
  );
}
```

### Reference Lines

`referenceLines` draws lines across the chart at a value (`y`) or a category (`x`), each with an
optional `label` and `color`. On a chart with `hasRightYAxis`, a line with `yAxisId: 'right'` is
drawn at its `y` on the right axis.
A line outside the axis' range, such as a target above every value,
isn't drawn unless its `ifOverflow` says otherwise: `extendDomain` stretches the axis to reach it.
`labelPosition` moves a line's label from its default place, inside the top at the line's far
end, to another of Recharts' label positions, such as `insideTop` in the middle of the line.

```tsx live
function example() {
  const storage = [
    { month: 'Jan', used: 420 },
    { month: 'Feb', used: 510 },
    { month: 'Mar', used: 640 },
    { month: 'Apr', used: 730 },
  ];

  return (
    <AreaChart
      label="Storage used"
      data={storage}
      dataKey="month"
      series={[{ name: 'used', label: 'Used', color: 'warning' }]}
      unit=" GB"
      referenceLines={[{ y: 800, label: 'Quota', color: 'danger' }]}
    />
  );
}
```

### Legend and Hidden Series

`hasLegend` draws a legend below the chart, or above it with `legendPosition="top"`. Each entry
is a toggle button that hides or shows its series. The chart keeps that state itself, starting
from `defaultHiddenSeries`, or you hold it with `hiddenSeries` and `onHiddenSeriesChange`.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800, referral: 420 },
    { month: 'Feb', organic: 3050, paid: 2000, referral: 610 },
    { month: 'Mar', organic: 2370, paid: 1200, referral: 580 },
  ];
  const [hidden, setHidden] = useState(['referral']);

  return (
    <>
      <Buttons mb="3">
        <Button size="small" onClick={() => setHidden([])}>
          Show all
        </Button>
      </Buttons>
      <AreaChart
        label="Traffic by source"
        type="stacked"
        data={traffic}
        dataKey="month"
        series={[
          { name: 'organic', label: 'Organic', color: 'primary' },
          { name: 'paid', label: 'Paid', color: 'info' },
          { name: 'referral', label: 'Referral', color: 'warning' },
        ]}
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
`LocaleProvider`'s locale. `valueFormatter` writes them your way instead, on the axes, in the
tooltip, on the labels and in the data table, and `unit` is written after each one.

```tsx live
function example() {
  const revenue = [
    { quarter: 'Q1', revenue: 48200 },
    { quarter: 'Q2', revenue: 53900 },
    { quarter: 'Q3', revenue: 61400 },
    { quarter: 'Q4', revenue: 58800 },
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  return (
    <AreaChart
      label="Revenue by quarter"
      data={revenue}
      dataKey="quarter"
      series={[{ name: 'revenue', label: 'Revenue', color: 'success' }]}
      valueFormatter={value => dollars.format(value)}
    />
  );
}
```

### Colors

A series' `color` takes a Bulma color name (`primary`, `info`, `grey-dark` and the rest), a shade
of one of Bulma's six palette colors (`primary-30`, `info-dark`), or any CSS color. Bulma names
draw with Bulma's own CSS variables, so they follow [`Theme`](../helpers/theme.md) and dark mode.
A series with no color takes the next of Bulma's palette colors.

```tsx live
function example() {
  const energy = [
    { month: 'Jan', solar: 20, wind: 45, hydro: 35 },
    { month: 'Feb', solar: 28, wind: 40, hydro: 32 },
    { month: 'Mar', solar: 39, wind: 36, hydro: 30 },
    { month: 'Apr', solar: 48, wind: 30, hydro: 29 },
  ];

  return (
    <AreaChart
      label="Energy by source"
      type="percent"
      data={energy}
      dataKey="month"
      series={[
        { name: 'solar', label: 'Solar', color: 'success-30' },
        { name: 'wind', label: 'Wind', color: 'success-50' },
        { name: 'hydro', label: 'Hydro', color: 'success-70' },
      ]}
      hasGradient={false}
      fillOpacity={0.8}
      hasLegend
      height={240}
    />
  );
}
```

### Showing the Data Table

The data table is always there for screen readers. `showTable` puts it on screen too, below the
chart, and `showLabel` shows the chart's label above it as a caption.

```tsx live
function example() {
  const traffic = [
    { month: 'Jan', organic: 1860, paid: 800 },
    { month: 'Feb', organic: 3050, paid: 2000 },
    { month: 'Mar', organic: 2370, paid: 1200 },
  ];

  return (
    <AreaChart
      label="Traffic by source"
      showLabel
      showTable
      data={traffic}
      dataKey="month"
      series={[
        { name: 'organic', label: 'Organic' },
        { name: 'paid', label: 'Paid' },
      ]}
      height={200}
    />
  );
}
```

### Recharts Props and Children

Each Recharts part the chart draws takes its own props after the chart's: `areaProps` for every
series' `Area` (here, filling down to the smallest value rather than zero), `bandProps` for the
`Area` each band is drawn with, `chartProps` for Recharts' `AreaChart`, and `xAxisProps`, `yAxisProps`, `rightYAxisProps` and `tooltipProps`. `children`
adds more Recharts elements, such as a `ReferenceArea`, a `Brush`, or `<defs>` for a pattern a
series names with `url(#id)`.

```tsx live
function example() {
  const price = [
    { day: 'Mon', price: 182 },
    { day: 'Tue', price: 185 },
    { day: 'Wed', price: 180 },
    { day: 'Thu', price: 188 },
    { day: 'Fri', price: 192 },
  ];

  return (
    <AreaChart
      label="Closing price"
      data={price}
      dataKey="day"
      series={[{ name: 'price', label: 'Price', color: 'link' }]}
      areaProps={{ baseValue: 'dataMin' }}
      yAxisProps={{ domain: ['dataMin', 'dataMax'] }}
      chartProps={{ margin: { top: 16, right: 16, bottom: 0, left: 0 } }}
    />
  );
}
```

### Size

The chart fills its container's width and is 300 pixels tall. `height` changes that, and
`width` and `height` take pixels or a percentage of the container. A chart sized in percent draws
once the browser has measured its container, and its legend and data table render on the server
either way.

```tsx live
<AreaChart
  label="Two months"
  data={[
    { month: 'Jan', visitors: 1200 },
    { month: 'Feb', visitors: 1900 },
  ]}
  dataKey="month"
  series={[{ name: 'visitors', label: 'Visitors' }]}
  width={320}
  height={180}
/>
```

---

## Theming

The chart draws its grid, axes, text and reference lines from the same `--bulma-chart-*` CSS
variables as every chart, with the same fallbacks to Bulma's tokens; see
[BarChart's Theming section](./barchart.md#theming). The line that marks the focused category
takes the axis color, and the ring around each dot takes `--bulma-chart-stroke-color`, which falls
back to `--bulma-scheme-main`, the page's background.

---

## Accessibility

- The chart is a `<figure>` named by `label`, and the drawing is named by the same caption.
  `description` describes both.
- A data table of every category and series renders beside the drawing, visually hidden with
  Bulma's `is-sr-only`, so a screen reader reads the numbers the areas show
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). Its first column is
  a row header, and a hidden series stays in it. It lists the values the data holds, so a stacked
  or percent chart's table reads the same as a default one's. `showTable` puts it on screen, in
  Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself.
  While it does, the container is a region a keyboard can reach and scroll, named by the table's
  caption.
- The drawing is a tab stop. Once it has focus, the left and right arrow keys move through the
  categories; the tooltip shows each one's values and a dot marks each area's point there
  (Recharts' keyboard layer).
  With `orientation="vertical"`, where the categories run down the side, the down and right
  arrow keys step to the category below and the up and left keys to the one above, the other way
  round on a `reversed` category axis.
- Each legend entry is a `button` with `aria-pressed`. A hidden series' swatch is drawn hollow and
  its label greyed, so its state isn't told by color alone.
- The swatches in the legend and tooltip are `aria-hidden`; each entry's text says which series
  it is.
- Series colors are told apart by color alone in the drawing. When that matters, dash a series'
  edge with its `strokeDasharray`, write the values with `showLabels`, or keep the series few. A
  value with no room for its label is left out of the drawing, and the data table gives it.
  A split chart's two colors repeat what the value axis already says, above or below zero, and
  a reference line at zero marks where they meet.
- A band isn't only drawn: the data table gives each of its bounds a column, and the tooltip
  writes its range. Its fill is faint, and a thin edge in its series' color runs along each
  bound, so its extent stays plain where the fill hardly shows, as on the dark page forced colors
  can bring, where the chart keeps its own colors.

---

## Related Components

- [`LineChart`](./linechart.md): The same rows and series, drawn as lines.
- [`BarChart`](./barchart.md): The same rows and series, drawn as bars.
- [`ComposedChart`](./composedchart.md): Bars, lines and areas in one chart.
- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- In the gallery, Personal Finance (Saving and Investing): [Compound Growth](../../guides/library/charts/gallery/personal-finance-saving.md#compound-growth), [Target-Date Glide Path](../../guides/library/charts/gallery/personal-finance-saving.md#target-date-glide-path)
- In the gallery, Markets and Investing: [Drawdown](../../guides/library/charts/gallery/markets.md#drawdown)
- In the gallery, Engineering and DevOps (Reliability): [Queue Depth and Consumer Lag](../../guides/library/charts/gallery/devops-reliability.md#queue-depth-and-consumer-lag)
- In the gallery, Engineering and DevOps (Delivery): [Cumulative Flow](../../guides/library/charts/gallery/devops-delivery.md#cumulative-flow)
- In the gallery, Statistics (Distributions and Relationships): [Normal Curve with a Shaded Tail](../../guides/library/charts/gallery/statistics-distributions.md#normal-curve-with-a-shaded-tail)
- In the gallery, Statistics (Estimates and Quality): [A/B Test Posteriors](../../guides/library/charts/gallery/statistics-estimates.md#ab-test-posteriors)
- In the gallery, Census and Demographics: [Population over Time](../../guides/library/charts/gallery/census-demographics.md#population-over-time)
- In the gallery, Blockchain: [Supply Schedule](../../guides/library/charts/gallery/blockchain.md#supply-schedule), [Active Addresses](../../guides/library/charts/gallery/blockchain.md#active-addresses)
- In the gallery, Product Analytics: [Plan Mix over Time](../../guides/library/charts/gallery/product-analytics.md#plan-mix-over-time)
- In the gallery, Sports: [The Lead, Minute by Minute](../../guides/library/charts/gallery/sports.md#the-lead-minute-by-minute)
- In the gallery, Energy and Climate: [Generation by Source](../../guides/library/charts/gallery/energy-climate.md#generation-by-source), [Solar Against Use](../../guides/library/charts/gallery/energy-climate.md#solar-against-use)
- In the gallery, Science and Lab: [A Chromatogram](../../guides/library/charts/gallery/science-lab.md#a-chromatogram)
- [Recharts: AreaChart](https://recharts.github.io/en-US/api/AreaChart/)
- [Storybook: AreaChart Stories](https://bestax.io/storybook/?path=/docs/charts-areachart--docs)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                                                                 | Default                 | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `series`               | `AreaChartSeries[]`                                                                                  | —                       | **Required.** The series to draw, in order.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `type`                 | `'default'` \| `'stacked'` \| `'percent'` \| `'split'`                                               | `'default'`             | How the series share the chart. `default` draws each area from the axis, one over another, `stacked` one on another, and `percent` stacked to the same height, each a share of its category's total. `split` draws the first series alone, in one color above zero and another below it, from `splitColors`.                                                                                                                                                                                                                                                                                                                                                                                                    |
| `splitColors`          | `[ChartColor, ChartColor]`                                                                           | `['success', 'danger']` | The colors a `split` chart draws its series in: above zero, then below it. The series' own `color` isn't used.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `curveType`            | `'linear'` \| `'monotone'` \| `'natural'` \| `'step'` \| `'stepBefore'` \| `'stepAfter'` \| `'bump'` | `'monotone'`            | How every area's edge runs between its points, unless its series names its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hasDots`              | `boolean`                                                                                            | `false`                 | Draws a dot on each point. The point under the pointer or keyboard focus is marked with a dot either way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `connectNulls`         | `boolean`                                                                                            | `true`                  | Draws an area across a gap in the data, a row whose value is missing or `null`, rather than breaking it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `strokeWidth`          | `number`                                                                                             | `2`                     | How thick each series' edge is, in pixels. A band's edges take `bandProps`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `fillOpacity`          | `number`                                                                                             | `0.2`                   | How opaque each series' fill is, from 0 to 1. With `hasGradient`, it's the opacity the fade starts from. A band's fill takes `bandProps`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasGradient`          | `boolean`                                                                                            | `true`                  | Fades each series' fill from `fillOpacity` at its top to nothing at its bottom, or from its right to its left when the chart runs vertically, so an area of positive values is strongest along its edge and fades toward the axis. Without it, the fill is one flat color. A `split` chart always fills flat, in its two colors, and so does every band.                                                                                                                                                                                                                                                                                                                                                        |
| `bands`                | `ChartBand[]`                                                                                        | —                       | Shaded ranges around series, such as a forecast's spread or a 50% and a 90% range around a median. Each names its series, its lower and upper keys, and a label. A band is drawn at the values its keys hold, so a stacked series, drawn on top of the ones below it, takes none, however it's stacked: by `type`, its own `stackId`, or one in `areaProps`.                                                                                                                                                                                                                                                                                                                                                    |
| `areaProps`            | `Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>>`                                                 | —                       | Props passed to every series' Recharts `Area`, after the chart's own, such as `baseValue`. A band's `Area` takes `bandProps`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `bandProps`            | `Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>>`                                                 | —                       | Props passed to the Recharts `Area` each band is drawn with, after the chart's own, such as `fillOpacity`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `chartProps`           | `Partial<React.ComponentProps<typeof RechartsAreaChart>>`                                            | —                       | Props passed to Recharts' `AreaChart`, after the chart's own, such as `margin`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `data`                 | `readonly ChartRow[]`                                                                                | —                       | **Required.** The rows to draw: one per category, with a key per series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `dataKey`              | `string`                                                                                             | —                       | **Required.** The key of `data` that holds each row's category, such as `month`. A key with dots or brackets, such as `period.month`, reads a nested value, as Recharts does, unless a row has that key itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `orientation`          | `'horizontal'` \| `'vertical'`                                                                       | `'horizontal'`          | Which way the chart runs. `vertical` puts the categories down the side and the values across.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `grid`                 | `'horizontal'` \| `'vertical'` \| `'both'` \| `'none'`                                               | `'horizontal'`          | Which grid lines to draw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `gridProps`            | `Partial<CartesianGridProps>`                                                                        | —                       | Props passed to Recharts' `CartesianGrid`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasXAxis`             | `boolean`                                                                                            | `true`                  | Draws the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasYAxis`             | `boolean`                                                                                            | `true`                  | Draws the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `xAxisLabel`           | `string`                                                                                             | —                       | A title for the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `yAxisLabel`           | `string`                                                                                             | —                       | A title for the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `xAxisProps`           | `Partial<XAxisProps>`                                                                                | —                       | Props passed to Recharts' `XAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `yAxisProps`           | `Partial<YAxisProps>`                                                                                | —                       | Props passed to Recharts' `YAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasRightYAxis`        | `boolean`                                                                                            | `false`                 | Draws a second value axis on the right, for the series and the reference lines whose `yAxisId` is `right`. Ignored with `orientation="vertical"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `rightYAxisLabel`      | `string`                                                                                             | —                       | A title for the right y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `rightYAxisProps`      | `Partial<YAxisProps>`                                                                                | —                       | Props passed to Recharts' `YAxis` for the right axis, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `valueFormatter`       | `ChartValueFormatter`                                                                                | —                       | Writes each value on the axes, in the tooltip, on the labels and in the data table. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale. `rightValueFormatter` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `unit`                 | `string`                                                                                             | —                       | Written after every value, such as `%` or ` kg`. `rightUnit` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rightValueFormatter`  | `ChartValueFormatter`                                                                                | —                       | Writes the values of the right axis and of the series whose `yAxisId` is `right`, in the tooltip, on the labels and in the data table, such as a share beside counts on the left. Defaults to `valueFormatter`. It applies only while the right axis is drawn. A `tickFormatter` in `rightYAxisProps` still writes that axis' ticks, and a `percent` chart's ticks are shares either way.                                                                                                                                                                                                                                                                                                                       |
| `rightUnit`            | `string`                                                                                             | —                       | Written after every value of the right axis and of the series whose `yAxisId` is `right`, such as `%`. Defaults to `unit`, so an empty string writes none there while the left's values have one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `referenceLines`       | `ChartReferenceLine[]`                                                                               | —                       | Lines drawn across the chart at given values, such as a target: each at a `y` value or an `x` category, with an optional `label`, the `labelPosition` it's written at, a `color`, the `yAxisId` its `y` is read on, and an `ifOverflow`, which draws a line outside its axis' range.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `showLabels`           | `boolean`                                                                                            | `false`                 | Writes each value on the chart beside its mark. A value with no room is left out, so that neighboring labels don't run together on a narrow chart: one wider than the step from its point to the next along the category axis. The data table still gives every value, and so does the tooltip where the chart has one.                                                                                                                                                                                                                                                                                                                                                                                         |
| `tooltipProps`         | `Partial<TooltipProps>`                                                                              | —                       | Props passed to Recharts' `Tooltip`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`            | `string`                                                                                             | —                       | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `label`                | `string`                                                                                             | —                       | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `description`          | `string`                                                                                             | —                       | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `showLabel`            | `boolean`                                                                                            | `false`                 | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `showTable`            | `boolean`                                                                                            | `false`                 | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width.                                                                                                                                                                                                                                                                                                               |
| `hasTooltip`           | `boolean`                                                                                            | `true`                  | Shows a tooltip with the values under the pointer, or under the keyboard focus as the arrow keys move through the chart. One too wide for a narrow chart wraps its lines to stay inside it, unless `tooltipProps` gives it its own `content`, or takes its place out of the chart's hands with a `portal`, an `allowEscapeViewBox` whose `x` is `true`, or a `position` with a number for `x`. The tooltip has no such cap on its height: one taller than the plot, such as many long lines wrapped in a short, narrow chart, runs past the plot's bottom, over the axis and what follows the chart. So such a chart wants a `height` whose plot, what's left of it once the axes are drawn, holds the tooltip. |
| `width`                | `ChartSize`                                                                                          | `'100%'`                | The chart's width, in pixels or as a percentage of its container. A percentage makes the chart follow its container's size as the browser measures it. Recharts draws in the browser either way: a server render holds the figure, its caption, legend and data table, and the drawing appears once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                          |
| `height`               | `ChartSize`                                                                                          | `300`                   | The chart's height, in pixels or as a percentage of its container, which then needs a height of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `children`             | `React.ReactNode`                                                                                    | —                       | More Recharts elements to draw inside the chart, such as a `Brush`, a `ReferenceArea`, or `<defs>` for a pattern a color names with `url(#id)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hasLegend`            | `boolean`                                                                                            | `false`                 | Shows a legend. Each entry is a toggle button that hides or shows its series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `legendPosition`       | `'top'` \| `'bottom'`                                                                                | `'bottom'`              | Where the legend sits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hiddenSeries`         | `string[]`                                                                                           | —                       | The names of the series that are hidden, when you hold that state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `defaultHiddenSeries`  | `string[]`                                                                                           | —                       | The names of the series hidden to begin with, when the chart holds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onHiddenSeriesChange` | `(hiddenSeries: string[]) => void`                                                                   | —                       | Called with the names of the hidden series when the legend changes them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `ref`                  | `React.Ref<HTMLElement>`                                                                             | —                       | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`                  | All standard HTML attributes and Bulma helper props                                                  | —                       | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

- `AreaChartSeries`: One series of an area chart: a line through its values, filled down to the axis. Its fields:
  - `curveType`: `'linear'` | `'monotone'` | `'natural'` | `'step'` | `'stepBefore'` | `'stepAfter'` | `'bump'` — How this area's edge runs between its points. Defaults to the chart's `curveType`.
  - `strokeDasharray`: `string` — Draws this area's edge dashed, as an SVG `stroke-dasharray` such as `5 5`: the length of each dash, then of each gap.
  - `stackId`: `string` — Areas with the same `stackId` stack one on another, so a default chart can stack some series and not others. With `stacked` and `percent`, a series without one stacks with the rest.
  - `yAxisId`: `'left'` | `'right'` — Which value axis it's drawn against. `right` needs `hasRightYAxis`; without it, and in a vertical chart, the series is drawn against the left axis. Default `'left'`.
  - `name`: `string` — **Required.** The key of `data` that holds this series' values, and the name `hiddenSeries` holds. No two series share one. A key with dots or brackets reads a nested value, as Recharts does: `scores.ana` reads `row.scores.ana`, unless a row has a `scores.ana` key of its own.
  - `label`: `string` — What the legend, the tooltip and the data table call it. Defaults to `name`.
  - `color`: `ChartColor` — Its color. Without one, it takes the next of Bulma's palette colors.
- `ChartBand`: A shaded range around a series, between two keys of `data`, such as a forecast's spread or a confidence interval. It's drawn in its series' color, faint, with a thin edge along each bound, and it hides and shows with its series. The data table gives each bound a column after its series', and the tooltip writes the range for the category under the pointer or the keyboard focus. Its fields:
  - `series`: `string` — **Required.** The `name` of the series it surrounds. A series can have several bands, such as a 50% and a 90% range. A band whose series isn't drawn isn't either.
  - `lower`: `string` — **Required.** The key of `data` that holds the band's lower bound, read as a series' `name` is. Where a row has no value for either bound, the band has a gap, drawn across or broken as the chart's `connectNulls` says.
  - `upper`: `string` — **Required.** The key of `data` that holds the band's upper bound.
  - `label`: `string` — What the tooltip calls the band, such as `90% range`. Defaults to its two bounds' labels with a dash between them.
  - `lowerLabel`: `string` — What the data table heads the column of lower bounds. Defaults to `lower`.
  - `upperLabel`: `string` — What the data table heads the column of upper bounds. Defaults to `upper`.
- `ChartColor`: [Bulma color](../helpers/valid-values.md) | `` `${(typeof paletteColors)[number]}-${(typeof validColorShades)[number]}` `` | `(string & {})` — A color for a series, a slice or a mark. A Bulma color name such as `primary` or `grey-light`, a shade of one of Bulma's six palette colors such as `primary-60` or `info-dark`, or any CSS color, such as `#3e8ed0`, `var(--brand)` or `url(#stripes)` for a pattern the chart's children define. A Bulma name draws with Bulma's own CSS variable, so it follows `Theme` and dark mode.
- `ChartReferenceLine`: A line drawn across a chart at one value, such as a target. Its fields:
  - `x`: `string` | `number` — Where it crosses the category axis, as a category of `data`. On a chart whose x axis holds numbers, such as a scatter chart, it's a number there.
  - `y`: `number` — Where it crosses the value axis.
  - `label`: `string` — Text written beside the line.
  - `labelPosition`: `'insideTop'` | `'insideBottom'` | `'insideLeft'` | `'insideRight'` | `'insideTopLeft'` | `'insideTopRight'` | `'insideBottomLeft'` | `'insideBottomRight'` — Where `label` is written, as one of the positions Recharts names inside the line's own box. On a line across the chart, `insideTopLeft`, `insideTop` and `insideTopRight` hang it under the line at its start, middle or end, and the `insideBottom` ones stand it on the line there. On a line up the chart, `insideTopLeft`, `insideLeft` and `insideBottomLeft` write it to the line's right at its top, middle or bottom, and the `Right` ones to its left. The rest, `insideLeft` and `insideRight` across and `insideTop` and `insideBottom` up, write it over the line. Near the plot's edge, a label can reach past it. Without one, it's `insideTopRight` on a line across the chart and `insideTopLeft` on a line up it.
  - `color`: `ChartColor` — Its color.
  - `yAxisId`: `'left'` | `'right'` — Which value axis its `y` is read on. `right` reads it on the right axis, on a chart with `hasRightYAxis` that runs horizontally. Where the chart draws no right axis, `y` is read on its one value axis: the left one, or the bottom one in a vertical chart. Default `'left'`.
  - `ifOverflow`: `'discard'` | `'extendDomain'` | `'visible'` | `'hidden'` — What happens to a line outside its axis' range, which by default spans the data, such as a target above every value. Such a line is dropped unless this is set: `extendDomain` stretches a value axis to reach it, and `visible` draws it where it falls, past the edge of the plot. `hidden` clips the line to the plot, so a line wholly outside it is dropped, as with `discard`. A category that isn't in `data` has no place on its axis, so a line there is dropped whatever this says. Passed to Recharts' `ReferenceLine`. Default `'discard'`.
- `ChartRow`: `Record<string, any>` — One row of a chart's `data`: an object whose keys the chart's `dataKey` and series name.
- `ChartSize`: `number` | `` `${number}%` `` — A chart's width or height: pixels, or a percentage of its container.
- `ChartValueFormatter`: `(value: number) => string` — Writes a value for the axes, the tooltip, the labels and the data table.

<!-- /bestax:generated props -->
