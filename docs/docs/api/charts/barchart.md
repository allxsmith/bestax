---
title: BarChart
sidebar_label: BarChart
description: The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole, as a waterfall or diverging from zero.
---

# BarChart

## Overview

<!-- bestax:generated overview -->

The `BarChart` component draws values as bars, one group per category, side by side, stacked, as shares of a whole, as a waterfall or diverging from zero.

<!-- /bestax:generated overview -->

It wraps [Recharts' `BarChart`](https://recharts.github.io/en-US/api/BarChart/) and comes from
the `@allxsmith/bestax-charts` package, which the [Charts guide](../../guides/library/charts/index.md)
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
together the same `stackId`. With `showLabels`, a stacked series writes each value inside its own
slice, as `type="stacked"` does.

### Waterfall

`type="waterfall"` draws the first series as steps, each bar starting where the last one ended,
the way a cash flow or a budget runs. A row with `standalone: true` starts from zero instead, for
an opening or closing total, and a row's own `color` key colors its bar and its swatch in the
tooltip. The tooltip and the data table give each step's running total beside it, under the
heading `labels.total` names.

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

### Diverging

`type="diverging"` draws each category as one bar across zero, the usual way to show answers on a
scale, like a survey's strongly disagree to strongly agree. Give the series in the scale's order and
each value as a plain size. Laid out with `orientation="vertical"`, as these charts usually are, the
first half of the scale runs left of zero and the second half right, each starting from the answer
nearest the middle, and with an odd number of answers the middle one sits across zero, half on each
side. The axis reads as a distance from zero, so there's no minus sign to format away, and the
legend, the tooltip and the data table keep the scale's order and the values your data holds.

```tsx live
function example() {
  const answers = [
    { statement: 'Easy to use', sd: 6, d: 12, n: 18, a: 40, sa: 24 },
    { statement: 'Worth the price', sd: 14, d: 26, n: 22, a: 26, sa: 12 },
    { statement: 'Would recommend', sd: 8, d: 14, n: 20, a: 34, sa: 24 },
  ];

  return (
    <BarChart
      label="How people rated the product"
      type="diverging"
      orientation="vertical"
      grid="vertical"
      data={answers}
      dataKey="statement"
      series={[
        { name: 'sd', label: 'Strongly disagree', color: 'danger-50' },
        { name: 'd', label: 'Disagree', color: 'danger-75' },
        { name: 'n', label: 'Neutral', color: 'grey-lighter' },
        { name: 'a', label: 'Agree', color: 'success-75' },
        { name: 'sa', label: 'Strongly agree', color: 'success-50' },
      ]}
      unit="%"
      showLabels
      hasLegend
      yAxisProps={{ width: 120 }}
      height={240}
    />
  );
}
```

With the default `orientation`, the first half of the series runs below zero and the second half
above it, which suits two series that pull opposite ways, like money in and money out. A series
keeps its side when the legend hides another, and the rest close up toward zero.

The axis keeps the range your data reaches, so zero sits wherever the two sides put it. To center
it, give the value axis a domain that's the same both ways, such as
`xAxisProps={{ domain: [-80, 80] }}` here. A reference line on the first half's side takes a
negative `y`, since the axis still runs negative there and only writes its ticks without the sign.

### Diverging Percent

When your data holds counts rather than shares, `type="diverging-percent"` turns each bar into
its category's split, so every bar spans 100% however many people answered. The tooltip, the data
table and the labels still give the counts, as they do with `type="percent"`.

```tsx live
function example() {
  const counts = [
    { team: 'Design', sd: 2, d: 5, n: 8, a: 14, sa: 6 },
    { team: 'Engineering', sd: 9, d: 18, n: 15, a: 30, sa: 12 },
    { team: 'Sales', sd: 4, d: 6, n: 3, a: 9, sa: 8 },
  ];

  return (
    <BarChart
      label="Answers by team, as shares"
      type="diverging-percent"
      orientation="vertical"
      grid="vertical"
      data={counts}
      dataKey="team"
      series={[
        { name: 'sd', label: 'Strongly disagree', color: 'danger-50' },
        { name: 'd', label: 'Disagree', color: 'danger-75' },
        { name: 'n', label: 'Neutral', color: 'grey-lighter' },
        { name: 'a', label: 'Agree', color: 'success-75' },
        { name: 'sa', label: 'Strongly agree', color: 'success-50' },
      ]}
      showLabels
      hasLegend
      yAxisProps={{ width: 100 }}
      height={220}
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
`showLabels` writes each value beside its bar, or inside it when the bar is stacked, by `type` or by
a `stackId`. A label beside a bar takes the chart's text color. One inside a bar takes a color
readable on its series' Bulma color in light and dark mode, as Treemap's names do: the color's
`-invert`, or black or white on a grey. On a CSS color, or where `barProps` paints the bars with a
`fill`, `fillOpacity` or `opacity` of its own, it takes the chart's text color, so check that it
reads, and where a `shape` or a stylesheet repaints the bars, which the chart can't see. A value
with no room is left out, so that on a narrow chart the labels don't run together: one wider than
its bar's share of the category axis, or than the bar it's written in. The data table still gives
every value, and so does the tooltip where the chart has one.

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
`right`, when two series run on different scales. `rightValueFormatter` and `rightUnit` write
the values of that axis and its series apart from the left's: on the axis, in the tooltip, on the
labels and in the data table. Without them, the right takes `valueFormatter` and `unit` too.

```tsx live
function example() {
  const shop = [
    { month: 'Jan', orders: 120, revenue: 9800 },
    { month: 'Feb', orders: 150, revenue: 12500 },
    { month: 'Mar', orders: 90, revenue: 7100 },
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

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
      rightValueFormatter={value => dollars.format(value)}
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
`width` and `height` take pixels or a percentage of the container. Recharts draws in the browser,
so a server render holds the chart's caption, legend and data table, and the drawing appears
once the page hydrates.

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

`--bulma-chart-text-color` colors the value labels beside the bars too. A label inside a stacked bar
takes a color readable on its series' Bulma color instead (see Axes, Grid and Labels). To write
those labels in the chart's text color, give the series its color as a CSS color, such as
`var(--bulma-danger)` for `danger`, which draws the same bar.

The legend is a row of Bulma `button is-ghost` toggles, the tooltip a Bulma `box` and the data
table a Bulma `table`, so they take your Bulma styling as they are. The package ships no
stylesheet of its own.

---

## Accessibility

- The chart is a `<figure>` named by `label`, which also captions the data table. The drawing's
  `<svg>` takes the same name and `description` through `aria-labelledby` and
  `aria-describedby`, rather than a `<title>`, which a browser would show as a tooltip over the
  whole drawing.
- A data table of every category and series renders beside the drawing, visually hidden with
  Bulma's `is-sr-only`, so a screen reader reads the numbers the bars show
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). Its first column is
  a row header. A waterfall's table adds the running total each bar reaches, and a diverging
  chart's keeps its series in the scale's order with the values the data holds. `showTable` puts
  it on screen, in Bulma's `table-container`, which scrolls a table wider than the chart sideways
  inside itself. While it does, the container is a region a keyboard can reach and scroll, named
  by the table's caption.
- The drawing is a tab stop. Once it has focus, the left and right arrow keys move through the
  categories and the tooltip shows each one's values (Recharts' keyboard layer).
  With `orientation="vertical"`, where the categories run down the side, the down and right
  arrow keys step to the category below and the up and left keys to the one above, the other way
  round on a `reversed` category axis.
- Each legend entry is a `button` with `aria-pressed`. A hidden series' swatch is drawn hollow and
  its label greyed, so its state isn't told by color alone.
- The swatches in the legend and tooltip are `aria-hidden`; each entry's text says which series
  it is.
- Series colors are told apart by color alone in the drawing. When that matters, write the values
  on the bars with `showLabels`, or tell series apart with a pattern fill (see Recharts Props and
  Children). A value with no room for its label is left out of the drawing, and the data table
  gives it, as the tooltip does when the chart has one.
- A value label inside a stacked bar takes a color readable on its series' Bulma color in light and
  dark mode: the color's `-invert`, or black or white on a grey. On a CSS color, or on bars
  `barProps` paints, it takes the chart's text color, so check that it reads. A label beside a bar
  takes the chart's text color.

---

## Related Components

- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`RingProgress`](../elements/ringprogress.md): One value, or a few, drawn as a ring.
- [`Progress`](../elements/progress.md): One value drawn as a bar.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- In the gallery, Personal Finance (Budgeting and Debt): [Mortgage Amortization](../../guides/library/charts/gallery/personal-finance-budgeting.md#mortgage-amortization)
- In the gallery, Business Finance: [Revenue Bridge](../../guides/library/charts/gallery/business-finance.md#revenue-bridge), [Recurring Revenue Movements](../../guides/library/charts/gallery/business-finance.md#recurring-revenue-movements), [Budget Against Actual](../../guides/library/charts/gallery/business-finance.md#budget-against-actual), [Cash Flow](../../guides/library/charts/gallery/business-finance.md#cash-flow)
- In the gallery, Engineering and DevOps (Delivery): [DORA Metrics](../../guides/library/charts/gallery/devops-delivery.md#dora-metrics), [CI Pipeline Time by Stage](../../guides/library/charts/gallery/devops-delivery.md#ci-pipeline-time-by-stage), [Pull Request Cycle Time](../../guides/library/charts/gallery/devops-delivery.md#pull-request-cycle-time)
- In the gallery, Statistics (Distributions and Relationships): [Histogram](../../guides/library/charts/gallery/statistics-distributions.md#histogram)
- In the gallery, Survey Data: [Likert Answers](../../guides/library/charts/gallery/survey-data.md#likert-answers), [Net Promoter Score](../../guides/library/charts/gallery/survey-data.md#net-promoter-score), [Top Themes](../../guides/library/charts/gallery/survey-data.md#top-themes)
- In the gallery, Census and Demographics: [Population Pyramid](../../guides/library/charts/gallery/census-demographics.md#population-pyramid), [Age by Region](../../guides/library/charts/gallery/census-demographics.md#age-by-region), [Household Income Spread](../../guides/library/charts/gallery/census-demographics.md#household-income-spread)
- In the gallery, Economics: [GDP Growth with Recessions](../../guides/library/charts/gallery/economics.md#gdp-growth-with-recessions), [Trade Balance](../../guides/library/charts/gallery/economics.md#trade-balance)
- In the gallery, Blockchain: [Transactions per Block](../../guides/library/charts/gallery/blockchain.md#transactions-per-block)
- In the gallery, Product Analytics: [Feature Usage](../../guides/library/charts/gallery/product-analytics.md#feature-usage), [Session Length](../../guides/library/charts/gallery/product-analytics.md#session-length)
- In the gallery, Sports: [Points at Home and Away](../../guides/library/charts/gallery/sports.md#points-at-home-and-away)
- In the gallery, Education: [How a Final Grade Adds Up](../../guides/library/charts/gallery/education.md#how-a-final-grade-adds-up)
- In the gallery, Marketing: [Email Results](../../guides/library/charts/gallery/marketing.md#email-results)
- In the gallery, Logistics: [Early, On Time and Late](../../guides/library/charts/gallery/logistics.md#early-on-time-and-late), [Where the Time Goes in a Delivery](../../guides/library/charts/gallery/logistics.md#where-the-time-goes-in-a-delivery)
- In the gallery, Manufacturing and Quality: [A Day's Orders](../../guides/library/charts/gallery/manufacturing.md#a-days-orders), [Where a Line Loses Time](../../guides/library/charts/gallery/manufacturing.md#where-a-line-loses-time)
- In the gallery, Customer Support: [Backlog by Age](../../guides/library/charts/gallery/customer-support.md#backlog-by-age)
- In the gallery, Machine Learning: [What Moved One Prediction](../../guides/library/charts/gallery/machine-learning.md#what-moved-one-prediction)
- In the gallery, Retail: [Weeks of Stock Left](../../guides/library/charts/gallery/retail.md#weeks-of-stock-left), [Visitors and Sales by Hour](../../guides/library/charts/gallery/retail.md#visitors-and-sales-by-hour)
- [Recharts: BarChart](https://recharts.github.io/en-US/api/BarChart/)
- [Storybook: BarChart Stories](https://bestax.io/storybook/?path=/docs/charts-barchart--docs)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                                                                 | Default        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `series`               | `BarChartSeries[]`                                                                                   | —              | **Required.** The series to draw, in order.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `type`                 | `'default'` \| `'stacked'` \| `'percent'` \| `'waterfall'` \| `'diverging'` \| `'diverging-percent'` | `'default'`    | How the series share a category. `default` draws them side by side, `stacked` one on another, and `percent` stacked to the same height, each bar a share of its category's total. `waterfall` draws the first series as steps, each bar starting where the last ended; a row with `standalone: true` starts from zero instead, for a total, and a row's own `color` key colors its bar and its swatch in the tooltip. `diverging` draws each category as one bar across zero, such as survey answers from disagree to agree. Give the series in scale order, each value a size: a series' place in the scale sets its side, not the sign of its values. The first half run below zero, or left of it with `orientation="vertical"`, and the second half above it, or right, each side stacked out from zero starting with the series nearest the middle. With an odd number of series, the middle one straddles zero, half on each side. The value axis writes a value's distance from zero, though it still runs negative on the first half's side, so a reference line there takes a negative `y`. The legend, the tooltip, the data table and the labels keep the series' order and the data's own values. A series keeps its side while the legend hides another, and the rest close up toward zero. `diverging-percent` draws the same with each bar a share of its category's total, so every bar spans 100%, while the tooltip, the table and the labels still give the data's own values, as `percent` does. |
| `barProps`             | `Partial<Omit<BarProps, 'ref'>>`                                                                     | —              | Props passed to every Recharts `Bar`, after the chart's own, such as `radius`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasRightYAxis`        | `boolean`                                                                                            | `false`        | Draws a second value axis on the right, for the series and the reference lines whose `yAxisId` is `right`. Ignored with `orientation="vertical"`, and on a diverging chart, whose series all run out from the one zero.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `showLabels`           | `boolean`                                                                                            | `false`        | Writes each bar's value on the chart: beside the bar, or inside it when the bar is stacked, by `type` or by a `stackId`, a stack of one included. A label beside a bar takes the chart's text color, `--bulma-chart-text-color`. One inside a bar takes a color readable on its series' Bulma color in light and dark mode, as Treemap's names do: the color's `-invert`, or black or white on a grey. On a CSS color, or where `barProps` paints the bars with a `fill`, `fillOpacity` or `opacity` of its own, the chart can't tell which text reads, so a label inside the bar takes the chart's text color: check that it reads, and where a `shape` or a stylesheet repaints the bars, which the chart can't see. So a series whose Bulma color is given as a CSS color, such as `var(--bulma-danger)`, draws the same bars with its labels in the chart's text color. A value with no room is left out, so that neighboring labels don't run together on a narrow chart: one wider than its bar's share of the category axis, or than the bar it's written in. The data table still gives every value, and so does the tooltip where the chart has one.                                                                                                                                                                                                                                                                                                                                                        |
| `labels`               | `{ total?: string }`                                                                                 | —              | The data table's and tooltip's words for a waterfall's running total, for a page in another language.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `chartProps`           | `Partial<React.ComponentProps<typeof RechartsBarChart>>`                                             | —              | Props passed to Recharts' `BarChart`, after the chart's own, such as `barGap`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `data`                 | `readonly ChartRow[]`                                                                                | —              | **Required.** The rows to draw: one per category, with a key per series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `dataKey`              | `string`                                                                                             | —              | **Required.** The key of `data` that holds each row's category, such as `month`. A key with dots or brackets, such as `period.month`, reads a nested value, as Recharts does, unless a row has that key itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `orientation`          | `'horizontal'` \| `'vertical'`                                                                       | `'horizontal'` | Which way the chart runs. `vertical` puts the categories down the side and the values across.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `grid`                 | `'horizontal'` \| `'vertical'` \| `'both'` \| `'none'`                                               | `'horizontal'` | Which grid lines to draw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `gridProps`            | `Partial<CartesianGridProps>`                                                                        | —              | Props passed to Recharts' `CartesianGrid`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasXAxis`             | `boolean`                                                                                            | `true`         | Draws the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasYAxis`             | `boolean`                                                                                            | `true`         | Draws the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `xAxisLabel`           | `string`                                                                                             | —              | A title for the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `yAxisLabel`           | `string`                                                                                             | —              | A title for the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `xAxisProps`           | `Partial<XAxisProps>`                                                                                | —              | Props passed to Recharts' `XAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `yAxisProps`           | `Partial<YAxisProps>`                                                                                | —              | Props passed to Recharts' `YAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `rightYAxisLabel`      | `string`                                                                                             | —              | A title for the right y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `rightYAxisProps`      | `Partial<YAxisProps>`                                                                                | —              | Props passed to Recharts' `YAxis` for the right axis, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `valueFormatter`       | `ChartValueFormatter`                                                                                | —              | Writes each value on the axes, in the tooltip, on the labels and in the data table. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale. `rightValueFormatter` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `unit`                 | `string`                                                                                             | —              | Written after every value, such as `%` or ` kg`. `rightUnit` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `rightValueFormatter`  | `ChartValueFormatter`                                                                                | —              | Writes the values of the right axis and of the series whose `yAxisId` is `right`, in the tooltip, on the labels and in the data table, such as a share beside counts on the left. Defaults to `valueFormatter`. It applies only while the right axis is drawn. A `tickFormatter` in `rightYAxisProps` still writes that axis' ticks, and a `percent` chart's ticks are shares either way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `rightUnit`            | `string`                                                                                             | —              | Written after every value of the right axis and of the series whose `yAxisId` is `right`, such as `%`. Defaults to `unit`, so an empty string writes none there while the left's values have one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `referenceLines`       | `ChartReferenceLine[]`                                                                               | —              | Lines drawn across the chart at given values, such as a target: each at a `y` value or an `x` category, with an optional `label`, the `labelPosition` it's written at, a `color`, the `yAxisId` its `y` is read on, and an `ifOverflow`, which draws a line outside its axis' range.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tooltipProps`         | `Partial<TooltipProps>`                                                                              | —              | Props passed to Recharts' `Tooltip`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `className`            | `string`                                                                                             | —              | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `label`                | `string`                                                                                             | —              | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `description`          | `string`                                                                                             | —              | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `showLabel`            | `boolean`                                                                                            | `false`        | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `showTable`            | `boolean`                                                                                            | `false`        | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `hasTooltip`           | `boolean`                                                                                            | `true`         | Shows a tooltip with the values under the pointer, or under the keyboard focus as the arrow keys move through the chart. One too wide for a narrow chart wraps its lines to stay inside it, unless `tooltipProps` gives it its own `content`, or takes its place out of the chart's hands with a `portal`, an `allowEscapeViewBox` whose `x` is `true`, or a `position` with a number for `x`. The tooltip has no such cap on its height: one taller than the plot, such as many long lines wrapped in a short, narrow chart, runs past the plot's bottom, over the axis and what follows the chart. So such a chart wants a `height` whose plot, what's left of it once the axes are drawn, holds the tooltip.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `width`                | `ChartSize`                                                                                          | `'100%'`       | The chart's width, in pixels or as a percentage of its container. A percentage makes the chart follow its container's size as the browser measures it. Recharts draws in the browser either way: a server render holds the figure, its caption, legend and data table, and the drawing appears once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `height`               | `ChartSize`                                                                                          | `300`          | The chart's height, in pixels or as a percentage of its container, which then needs a height of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `children`             | `React.ReactNode`                                                                                    | —              | More Recharts elements to draw inside the chart, such as a `Brush`, a `ReferenceArea`, or `<defs>` for a pattern a color names with `url(#id)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `hasLegend`            | `boolean`                                                                                            | `false`        | Shows a legend. Each entry is a toggle button that hides or shows its series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `legendPosition`       | `'top'` \| `'bottom'`                                                                                | `'bottom'`     | Where the legend sits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hiddenSeries`         | `string[]`                                                                                           | —              | The names of the series that are hidden, when you hold that state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `defaultHiddenSeries`  | `string[]`                                                                                           | —              | The names of the series hidden to begin with, when the chart holds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `onHiddenSeriesChange` | `(hiddenSeries: string[]) => void`                                                                   | —              | Called with the names of the hidden series when the legend changes them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `ref`                  | `React.Ref<HTMLElement>`                                                                             | —              | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `...`                  | All standard HTML attributes and Bulma helper props                                                  | —              | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |

**Types:**

- `BarChartSeries`: One series of bars. Its fields:
  - `stackId`: `string` — Bars with the same `stackId` stack into one bar per category, so a default chart can stack some series and not others. With `stacked` and `percent`, a series without one stacks with the rest. A diverging chart draws every series in its one bar, whatever its `stackId`.
  - `yAxisId`: `'left'` | `'right'` — Which value axis it's drawn against. `right` needs `hasRightYAxis`; without it, in a vertical chart and in a diverging one, the series is drawn against the left axis and its values written in the left's format. Default `'left'`.
  - `name`: `string` — **Required.** The key of `data` that holds this series' values, and the name `hiddenSeries` holds. No two series share one. A key with dots or brackets reads a nested value, as Recharts does: `scores.ana` reads `row.scores.ana`, unless a row has a `scores.ana` key of its own.
  - `label`: `string` — What the legend, the tooltip and the data table call it. Defaults to `name`.
  - `color`: `ChartColor` — Its color. Without one, it takes the next of Bulma's palette colors.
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
