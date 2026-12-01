---
title: BarChart
sidebar_label: BarChart
description: The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole or as a waterfall.
---

# BarChart

## Overview

<!-- bestax:generated overview -->

The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole or as a waterfall.

<!-- /bestax:generated overview -->

It wraps [Recharts' `BarChart`](https://recharts.github.io/en-US/api/BarChart/) and comes from
the `@allxsmith/bestax-charts` package, which the [Charts guide](../../guides/library/charts.md)
shows how to install. You give it rows of `data`, the `dataKey` that holds each row's category,
and the `series` to draw, and it draws them with Bulma's colors, a legend whose entries hide and
show series, a tooltip in a Bulma box, and a data table screen readers read.

---

## Import

<!-- bestax:generated import -->

```tsx
import { BarChart } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Each row of `data` is a category, and each series names the key of the rows that holds its
values. `label` names the chart; it's required, because it's what a screen reader announces.

```tsx live
function example() {
  const sales = [
    { month: 'Jan', online: 1200, retail: 900 },
    { month: 'Feb', online: 1900, retail: 1200 },
    { month: 'Mar', online: 400, retail: 1000 },
    { month: 'Apr', online: 1000, retail: 200 },
  ];

  return (
    <BarChart
      label="Monthly sales"
      data={sales}
      dataKey="month"
      series={[
        { name: 'online', label: 'Online', color: 'primary' },
        { name: 'retail', label: 'Retail', color: 'info' },
      ]}
      hasLegend
    />
  );
}
```

### Stacked and Percent

`type="stacked"` stacks the series in one bar per category. `type="percent"` stacks them to the
same height, so each bar shows its category's split, and the value axis reads in percent. The
tooltip and the data table still show the values the data holds.

```tsx live
function example() {
  const sales = [
    { month: 'Jan', online: 1200, retail: 900, wholesale: 400 },
    { month: 'Feb', online: 1900, retail: 1200, wholesale: 500 },
    { month: 'Mar', online: 400, retail: 1000, wholesale: 700 },
  ];
  const series = [
    { name: 'online', label: 'Online', color: 'primary' },
    { name: 'retail', label: 'Retail', color: 'info' },
    { name: 'wholesale', label: 'Wholesale', color: 'warning' },
  ];

  return (
    <Columns>
      <Column>
        <BarChart
          label="Sales, stacked"
          showLabel
          type="stacked"
          data={sales}
          dataKey="month"
          series={series}
          height={240}
        />
      </Column>
      <Column>
        <BarChart
          label="Sales, as shares"
          showLabel
          type="percent"
          data={sales}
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

### Waterfall

`type="waterfall"` draws the first series as steps, each bar starting where the last one ended,
the way a cash flow or a budget runs. A row with `standalone: true` starts from zero instead, for
an opening or closing total, and a row's own `color` key colors its bar.

```tsx live
function example() {
  const cashFlow = [
    { item: 'Opening', amount: 1000, standalone: true },
    { item: 'Sales', amount: 600 },
    { item: 'Services', amount: 250 },
    { item: 'Payroll', amount: -700, color: 'danger' },
    { item: 'Closing', amount: 1150, standalone: true, color: 'success' },
  ];

  return (
    <BarChart
      label="Cash flow"
      type="waterfall"
      data={cashFlow}
      dataKey="item"
      series={[{ name: 'amount', label: 'Amount', color: 'info' }]}
      showLabels
    />
  );
}
```

### Vertical

`orientation="vertical"` lays the categories down the side, which suits long category names.

```tsx live
function example() {
  const languages = [
    { name: 'TypeScript', repos: 820 },
    { name: 'JavaScript', repos: 760 },
    { name: 'Python', repos: 640 },
    { name: 'Go', repos: 310 },
  ];

  return (
    <BarChart
      label="Repositories by language"
      orientation="vertical"
      grid="vertical"
      data={languages}
      dataKey="name"
      series={[{ name: 'repos', label: 'Repositories', color: 'link' }]}
      showLabels
      height={240}
    />
  );
}
```

### Axes, Grid and Labels

`xAxisLabel` and `yAxisLabel` title the axes, and `hasXAxis` and `hasYAxis` turn them off.
`grid` picks the grid lines: `horizontal` (the default), `vertical`, `both` or `none`.
`showLabels` writes each value beside its bar.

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
    <BarChart
      label="Visits per day"
      data={visits}
      dataKey="day"
      series={[{ name: 'visits', label: 'Visits', color: 'success' }]}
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
`right`, when two series run on different scales.

```tsx live
function example() {
  const shop = [
    { month: 'Jan', orders: 120, revenue: 9800 },
    { month: 'Feb', orders: 150, revenue: 12500 },
    { month: 'Mar', orders: 90, revenue: 7100 },
  ];

  return (
    <BarChart
      label="Orders and revenue"
      data={shop}
      dataKey="month"
      series={[
        { name: 'orders', label: 'Orders', color: 'primary' },
        {
          name: 'revenue',
          label: 'Revenue',
          color: 'warning',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      yAxisLabel="Orders"
      rightYAxisLabel="Revenue"
      hasLegend
    />
  );
}
```

### Reference Lines

`referenceLines` draws lines across the chart at a value (`y`) or a category (`x`), each with an
optional `label` and `color`.

```tsx live
function example() {
  const sales = [
    { month: 'Jan', sales: 1200 },
    { month: 'Feb', sales: 1900 },
    { month: 'Mar', sales: 1400 },
    { month: 'Apr', sales: 1700 },
  ];

  return (
    <BarChart
      label="Sales against target"
      data={sales}
      dataKey="month"
      series={[{ name: 'sales', label: 'Sales', color: 'primary' }]}
      referenceLines={[{ y: 1500, label: 'Target', color: 'danger' }]}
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
  const sales = [
    { month: 'Jan', online: 1200, retail: 900, wholesale: 400 },
    { month: 'Feb', online: 1900, retail: 1200, wholesale: 500 },
    { month: 'Mar', online: 400, retail: 1000, wholesale: 700 },
  ];
  const [hidden, setHidden] = useState(['wholesale']);

  return (
    <>
      <Buttons mb="3">
        <Button size="small" onClick={() => setHidden([])}>
          Show all
        </Button>
      </Buttons>
      <BarChart
        label="Monthly sales"
        data={sales}
        dataKey="month"
        series={[
          { name: 'online', label: 'Online', color: 'primary' },
          { name: 'retail', label: 'Retail', color: 'info' },
          { name: 'wholesale', label: 'Wholesale', color: 'warning' },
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
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  return (
    <BarChart
      label="Revenue by quarter"
      data={revenue}
      dataKey="quarter"
      series={[{ name: 'revenue', label: 'Revenue', color: 'success' }]}
      valueFormatter={value => dollars.format(value)}
      showLabels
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
  const scores = [
    { team: 'Red', low: 30, mid: 50, high: 20 },
    { team: 'Blue', low: 20, mid: 45, high: 35 },
  ];

  return (
    <BarChart
      label="Score bands by team"
      type="stacked"
      data={scores}
      dataKey="team"
      series={[
        { name: 'low', label: 'Low', color: 'primary-30' },
        { name: 'mid', label: 'Mid', color: 'primary-50' },
        { name: 'high', label: 'High', color: 'primary-70' },
      ]}
      hasLegend
      height={220}
    />
  );
}
```

### Showing the Data Table

The data table is always there for screen readers. `showTable` puts it on screen too, below the
chart, and `showLabel` shows the chart's label above it as a caption.

```tsx live
function example() {
  const sales = [
    { month: 'Jan', online: 1200, retail: 900 },
    { month: 'Feb', online: 1900, retail: 1200 },
  ];

  return (
    <BarChart
      label="Monthly sales"
      showLabel
      showTable
      data={sales}
      dataKey="month"
      series={[
        { name: 'online', label: 'Online' },
        { name: 'retail', label: 'Retail' },
      ]}
      height={200}
    />
  );
}
```

### Recharts Props and Children

Each Recharts part the chart draws takes its own props after the chart's: `barProps` for every
`Bar` (here, rounded tops), `chartProps` for Recharts' `BarChart`, and `xAxisProps`,
`yAxisProps`, `rightYAxisProps` and `tooltipProps`. `children` adds more Recharts elements, such
as a `ReferenceArea`, a `Brush`, or `<defs>` for a pattern a series names with `url(#id)`.

```tsx live
function example() {
  const sales = [
    { month: 'Jan', sales: 1200 },
    { month: 'Feb', sales: 1900 },
    { month: 'Mar', sales: 1400 },
  ];

  return (
    <BarChart
      label="Monthly sales"
      data={sales}
      dataKey="month"
      series={[{ name: 'sales', label: 'Sales', color: 'url(#sales-stripes)' }]}
      barProps={{ radius: [6, 6, 0, 0] }}
      chartProps={{ barCategoryGap: '30%' }}
    >
      <defs>
        <pattern
          id="sales-stripes"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="8" height="8" fill="var(--bulma-link)" />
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
    </BarChart>
  );
}
```

### Size

The chart fills its container's width and is 300 pixels tall. `height` changes that, and
`width` and `height` take pixels or a percentage of the container. A chart sized in pixels draws
on the server as well; one sized in percent draws once the browser has measured its container,
and its legend and data table render on the server either way.

```tsx live
<BarChart
  label="Two months"
  data={[
    { month: 'Jan', sales: 1200 },
    { month: 'Feb', sales: 1900 },
  ]}
  dataKey="month"
  series={[{ name: 'sales', label: 'Sales' }]}
  width={320}
  height={180}
/>
```

---

## Theming

The chart draws its own lines and text from CSS variables that fall back to Bulma's tokens, so
it follows `Theme` and dark mode with nothing set. Set them in your stylesheet to change them:

```css
:root {
  --bulma-chart-grid-color: var(--bulma-border); /* grid lines */
  --bulma-chart-axis-color: var(--bulma-border); /* axis lines */
  --bulma-chart-text-color: var(--bulma-text-weak); /* ticks and axis titles */
  --bulma-chart-cursor-color: var(
    --bulma-background
  ); /* the hovered category */
  --bulma-chart-reference-color: var(--bulma-text); /* reference lines */
}
```

The legend is a row of Bulma `button is-ghost` toggles, the tooltip a Bulma `box` and the data
table a Bulma `table`, so they take your Bulma styling as they are. The package ships no
stylesheet of its own.

---

## Accessibility

- The chart is a `<figure>` named by `label`. The same name is the drawing's `<title>` and the
  data table's caption. `description` is read with the name and written into the drawing's
  `<desc>`.
- A data table of every category and series renders beside the drawing, visually hidden with
  Bulma's `is-sr-only`, so a screen reader reads the numbers the bars show
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). Its first column is
  a row header. `showTable` puts it on screen.
- The drawing is a tab stop. Once it has focus, the left and right arrow keys move through the
  categories and the tooltip shows each one's values (Recharts' keyboard layer).
- Each legend entry is a `button` with `aria-pressed`. A hidden series' swatch is drawn hollow and
  its label greyed, so its state isn't told by color alone.
- The swatches in the legend and tooltip are `aria-hidden`; each entry's text says which series
  it is.
- Series colors are told apart by color alone in the drawing. When that matters, write the values
  on the bars with `showLabels`, or tell series apart with a pattern fill (see Recharts Props and
  Children).

---

## Related Components

- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`RingProgress`](../elements/ringprogress.md): One value, or a few, drawn as a ring.
- [`Progress`](../elements/progress.md): One value drawn as a bar.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts.md)
- [Recharts: BarChart](https://recharts.github.io/en-US/api/BarChart/)
- [Storybook: BarChart Stories](https://bestax.io/storybook/?path=/docs/charts-barchart--docs)

---

## Props

<!-- bestax:generated props -->

<!-- /bestax:generated props -->
