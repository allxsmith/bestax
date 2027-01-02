---
title: LineChart
sidebar_label: LineChart
description: The `LineChart` component draws values as lines across the categories, one line per series, to show how they change.
---

# LineChart

## Overview

<!-- bestax:generated overview -->

The `LineChart` component draws values as lines across the categories, one line per series, to show how they change.

<!-- /bestax:generated overview -->

It wraps [Recharts' `LineChart`](https://recharts.github.io/en-US/api/LineChart/) and comes from
the `@allxsmith/bestax-charts` package, which the [Charts guide](../../guides/library/charts/index.md)
shows how to install. You give it rows of `data`, the `dataKey` that holds each row's category,
and the `series` to draw, and it draws them with Bulma's colors, a legend whose entries hide and
show series, a tooltip in a Bulma box, and a data table screen readers read.

---

## Import

<!-- bestax:generated import -->

```tsx
import { LineChart } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

Each row of `data` is a category, and each series names the key of the rows that holds its
values. `label` names the chart; it's required, because it's what a screen reader announces.

```tsx live
function example() {
  const visitors = [
    { month: 'Jan', desktop: 1860, mobile: 800 },
    { month: 'Feb', desktop: 3050, mobile: 2000 },
    { month: 'Mar', desktop: 2370, mobile: 1200 },
    { month: 'Apr', desktop: 730, mobile: 1900 },
    { month: 'May', desktop: 2090, mobile: 1300 },
  ];

  return (
    <LineChart
      label="Monthly visitors"
      data={visitors}
      dataKey="month"
      series={[
        { name: 'desktop', label: 'Desktop', color: 'primary' },
        { name: 'mobile', label: 'Mobile', color: 'info' },
      ]}
      hasLegend
    />
  );
}
```

### Curves

`curveType` sets how the lines run between their points: `monotone` (the default) curves them
without overshooting a point, `linear` draws them straight, `natural` and `bump` bend them more
freely, and `step`, `stepBefore` and `stepAfter` draw steps. A series' own `curveType` wins over
the chart's.

```tsx live
function example() {
  const plans = [
    { month: 'Jan', basic: 120, pro: 40 },
    { month: 'Feb', basic: 135, pro: 52 },
    { month: 'Mar', basic: 128, pro: 61 },
    { month: 'Apr', basic: 150, pro: 75 },
    { month: 'May', basic: 162, pro: 80 },
  ];

  return (
    <LineChart
      label="Subscribers by plan"
      curveType="linear"
      data={plans}
      dataKey="month"
      series={[
        { name: 'basic', label: 'Basic', color: 'link' },
        { name: 'pro', label: 'Pro', color: 'success', curveType: 'step' },
      ]}
      hasLegend
    />
  );
}
```

### Dashed Series

A series' `strokeDasharray` draws its line dashed, such as a forecast beside the actual values,
which tells the two apart by more than their color.

```tsx live
function example() {
  const revenue = [
    { month: 'Jul', actual: 4200, forecast: null },
    { month: 'Aug', actual: 4600, forecast: null },
    { month: 'Sep', actual: 5100, forecast: 5100 },
    { month: 'Oct', actual: null, forecast: 5500 },
    { month: 'Nov', actual: null, forecast: 5800 },
  ];

  return (
    <LineChart
      label="Revenue and forecast"
      data={revenue}
      dataKey="month"
      series={[
        { name: 'actual', label: 'Actual', color: 'primary' },
        {
          name: 'forecast',
          label: 'Forecast',
          color: 'primary',
          strokeDasharray: '6 4',
        },
      ]}
      connectNulls={false}
      hasLegend
    />
  );
}
```

### Range Bands

`bands` shades a range around a series, between a lower and an upper key of `data`, such as a
forecast's spread or a confidence interval. A band names its `series`, its `lower` and `upper`
keys, and a `label`, and a series can have several, such as a 50% range inside a 90% one. Each is
drawn in its series' color, faint, with a thin edge along each bound, and hides and shows with its
series. The tooltip writes each band's range for the category in focus, and the data table gives
each bound a column after its series, headed by `lowerLabel` and `upperLabel`, or by the keys
without them.

```tsx live
function example() {
  // The last actual week starts the forecast, so its ranges start there too.
  const signups = [
    { week: 'W1', actual: 420 },
    { week: 'W2', actual: 460 },
    {
      week: 'W3',
      actual: 510,
      forecast: 510,
      low50: 510,
      high50: 510,
      low90: 510,
      high90: 510,
    },
    {
      week: 'W4',
      forecast: 550,
      low50: 525,
      high50: 575,
      low90: 490,
      high90: 610,
    },
    {
      week: 'W5',
      forecast: 580,
      low50: 540,
      high50: 625,
      low90: 480,
      high90: 680,
    },
    {
      week: 'W6',
      forecast: 640,
      low50: 580,
      high50: 700,
      low90: 530,
      high90: 760,
    },
  ];

  return (
    <LineChart
      label="Weekly signups and forecast"
      data={signups}
      dataKey="week"
      series={[
        { name: 'actual', label: 'Actual', color: 'primary' },
        {
          name: 'forecast',
          label: 'Forecast',
          color: 'link',
          strokeDasharray: '6 4',
        },
      ]}
      bands={[
        {
          series: 'forecast',
          lower: 'low90',
          upper: 'high90',
          label: '90% range',
          lowerLabel: '90% low',
          upperLabel: '90% high',
        },
        {
          series: 'forecast',
          lower: 'low50',
          upper: 'high50',
          label: '50% range',
          lowerLabel: '50% low',
          upperLabel: '50% high',
        },
      ]}
      connectNulls={false}
      hasLegend
    />
  );
}
```

### Dots, Gaps and Thickness

Each point gets a dot; `hasDots={false}` leaves them off, and the point under the pointer or the
keyboard focus is marked either way. A line runs across a gap in the data (a missing or `null`
value) unless `connectNulls={false}` breaks it there. `strokeWidth` sets how thick the lines are.

```tsx live
function example() {
  const readings = [
    { hour: '08:00', temperature: 14 },
    { hour: '09:00', temperature: 16 },
    { hour: '10:00', temperature: null },
    { hour: '11:00', temperature: 21 },
    { hour: '12:00', temperature: 23 },
  ];

  return (
    <Columns>
      <Column>
        <LineChart
          label="Temperature, gap connected"
          showLabel
          data={readings}
          dataKey="hour"
          series={[
            { name: 'temperature', label: 'Temperature', color: 'danger' },
          ]}
          unit=" °C"
          height={220}
        />
      </Column>
      <Column>
        <LineChart
          label="Temperature, gap broken"
          showLabel
          data={readings}
          dataKey="hour"
          series={[
            { name: 'temperature', label: 'Temperature', color: 'danger' },
          ]}
          unit=" °C"
          connectNulls={false}
          hasDots={false}
          strokeWidth={4}
          height={220}
        />
      </Column>
    </Columns>
  );
}
```

### Vertical

`orientation="vertical"` lays the categories down the side, with the values running across, the
way a profile by depth or height reads.

```tsx live
function example() {
  const ocean = [
    { depth: '0 m', temperature: 24 },
    { depth: '50 m', temperature: 22 },
    { depth: '100 m', temperature: 17 },
    { depth: '200 m', temperature: 11 },
    { depth: '500 m', temperature: 7 },
  ];

  return (
    <LineChart
      label="Water temperature by depth"
      orientation="vertical"
      grid="vertical"
      data={ocean}
      dataKey="depth"
      series={[{ name: 'temperature', label: 'Temperature', color: 'info' }]}
      unit=" °C"
      showLabels
      height={260}
    />
  );
}
```

### Axes, Grid and Labels

`xAxisLabel` and `yAxisLabel` title the axes, and `hasXAxis` and `hasYAxis` turn them off.
`grid` picks the grid lines: `horizontal` (the default), `vertical`, `both` or `none`.
`showLabels` writes each value above its point. A value with no room before the next point's is left
out, so the labels don't run together on a narrow chart, and the data table still gives every value.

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
    <LineChart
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
    { month: 'Jan', visitors: 9800, conversion: 2.1 },
    { month: 'Feb', visitors: 12500, conversion: 2.6 },
    { month: 'Mar', visitors: 11100, conversion: 2.4 },
    { month: 'Apr', visitors: 8900, conversion: 1.8 },
  ];

  return (
    <LineChart
      label="Visitors and conversion"
      data={shop}
      dataKey="month"
      series={[
        { name: 'visitors', label: 'Visitors', color: 'primary' },
        {
          name: 'conversion',
          label: 'Conversion',
          color: 'success',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      yAxisLabel="Visitors"
      rightYAxisLabel="Conversion"
      rightUnit="%"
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
end, to another of Recharts' label positions: here `insideBottomLeft`, which keeps the goal's
label clear of the line as it climbs past the goal.

```tsx live
function example() {
  const signups = [
    { week: 'W1', signups: 120 },
    { week: 'W2', signups: 180 },
    { week: 'W3', signups: 240 },
    { week: 'W4', signups: 210 },
    { week: 'W5', signups: 290 },
  ];

  return (
    <LineChart
      label="Weekly sign-ups"
      data={signups}
      dataKey="week"
      series={[{ name: 'signups', label: 'Sign-ups', color: 'primary' }]}
      referenceLines={[
        {
          y: 200,
          label: 'Goal',
          color: 'success',
          labelPosition: 'insideBottomLeft',
        },
        { x: 'W3', label: 'Launch' },
      ]}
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
  const visitors = [
    { month: 'Jan', desktop: 1860, mobile: 800, tablet: 420 },
    { month: 'Feb', desktop: 3050, mobile: 2000, tablet: 610 },
    { month: 'Mar', desktop: 2370, mobile: 1200, tablet: 580 },
    { month: 'Apr', desktop: 730, mobile: 1900, tablet: 690 },
  ];
  const [hidden, setHidden] = useState(['tablet']);

  return (
    <>
      <Buttons mb="3">
        <Button size="small" onClick={() => setHidden([])}>
          Show all
        </Button>
      </Buttons>
      <LineChart
        label="Monthly visitors"
        data={visitors}
        dataKey="month"
        series={[
          { name: 'desktop', label: 'Desktop', color: 'primary' },
          { name: 'mobile', label: 'Mobile', color: 'info' },
          { name: 'tablet', label: 'Tablet', color: 'warning' },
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
  const price = [
    { day: 'Mon', price: 182.4 },
    { day: 'Tue', price: 185.1 },
    { day: 'Wed', price: 179.9 },
    { day: 'Thu', price: 188.3 },
    { day: 'Fri', price: 191.7 },
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });

  return (
    <LineChart
      label="Closing price"
      data={price}
      dataKey="day"
      series={[{ name: 'price', label: 'Price', color: 'success' }]}
      valueFormatter={value => dollars.format(value)}
      yAxisProps={{ domain: ['dataMin - 5', 'dataMax + 5'] }}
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
    { round: '1', red: 30, blue: 20, green: 25 },
    { round: '2', red: 45, blue: 38, green: 30 },
    { round: '3', red: 52, blue: 60, green: 41 },
    { round: '4', red: 70, blue: 66, green: 58 },
  ];

  return (
    <LineChart
      label="Scores by round"
      data={scores}
      dataKey="round"
      series={[
        { name: 'red', label: 'Red', color: 'danger-40' },
        { name: 'blue', label: 'Blue', color: 'link-60' },
        { name: 'green', label: 'Green', color: '#2a9d8f' },
      ]}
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
  const visitors = [
    { month: 'Jan', desktop: 1860, mobile: 800 },
    { month: 'Feb', desktop: 3050, mobile: 2000 },
    { month: 'Mar', desktop: 2370, mobile: 1200 },
  ];

  return (
    <LineChart
      label="Monthly visitors"
      showLabel
      showTable
      data={visitors}
      dataKey="month"
      series={[
        { name: 'desktop', label: 'Desktop' },
        { name: 'mobile', label: 'Mobile' },
      ]}
      height={200}
    />
  );
}
```

### Recharts Props and Children

Each Recharts part the chart draws takes its own props after the chart's: `lineProps` for every
`Line`, `bandProps` for the `Area` each band is drawn with, `chartProps` for Recharts'
`LineChart` (its `ComposedChart` for a chart with `bands`, since only that draws areas with
lines), and `xAxisProps`, `yAxisProps`, `rightYAxisProps` and `tooltipProps`. `children` adds
more Recharts elements, imported from `recharts`, such as a `ReferenceArea`, a `Brush`, or here a
`ReferenceLine` drawn as a `segment` between two points, a sloped line that `referenceLines`,
across at a value or up from a category, can't draw.

```tsx live
import { ReferenceLine } from 'recharts';

function example() {
  const visitors = [
    { month: 'Jan', visitors: 1860 },
    { month: 'Feb', visitors: 3050 },
    { month: 'Mar', visitors: 2370 },
    { month: 'Apr', visitors: 2730 },
  ];

  return (
    <LineChart
      label="Monthly visitors"
      data={visitors}
      dataKey="month"
      series={[{ name: 'visitors', label: 'Visitors', color: 'link' }]}
      lineProps={{ strokeLinecap: 'round' }}
      chartProps={{ margin: { top: 24, right: 24, bottom: 0, left: 0 } }}
      strokeWidth={4}
    >
      <ReferenceLine
        segment={[
          { x: 'Jan', y: 2000 },
          { x: 'Apr', y: 2900 },
        ]}
        stroke="var(--bulma-success)"
        strokeDasharray="6 4"
        label={{
          value: 'Trend',
          position: 'insideTopLeft',
          fill: 'var(--bulma-text)',
        }}
      />
    </LineChart>
  );
}
```

### Size

The chart fills its container's width and is 300 pixels tall. `height` changes that, and
`width` and `height` take pixels or a percentage of the container. A chart sized in percent draws
once the browser has measured its container, and its legend and data table render on the server
either way.

```tsx live
<LineChart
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
  Bulma's `is-sr-only`, so a screen reader reads the numbers the lines show
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). Its first column is
  a row header, and a hidden series stays in it. `showTable` puts it on screen, in Bulma's
  `table-container`, which scrolls a table wider than the chart sideways inside itself. While it
  does, the container is a region a keyboard can reach and scroll, named by the table's caption.
- The drawing is a tab stop. Once it has focus, the left and right arrow keys move through the
  categories; the tooltip shows each one's values and a larger dot marks each line's point there
  (Recharts' keyboard layer).
  With `orientation="vertical"`, where the categories run down the side, the down and right
  arrow keys step to the category below and the up and left keys to the one above, the other way
  round on a `reversed` category axis.
- Each legend entry is a `button` with `aria-pressed`. A hidden series' swatch is drawn hollow and
  its label greyed, so its state isn't told by color alone.
- The swatches in the legend and tooltip are `aria-hidden`; each entry's text says which series
  it is.
- Series colors are told apart by color alone in the drawing. When that matters, dash a series
  with its `strokeDasharray`, write the values with `showLabels`, or keep the series few. A value
  with no room for its label is left out of the drawing, and the data table gives it.
- A band isn't only drawn: the data table gives each of its bounds a column, and the tooltip
  writes its range. Its fill is faint, and a thin edge in its series' color runs along each
  bound, so its extent stays plain where the fill hardly shows, as on the dark page forced colors
  can bring, where the chart keeps its own colors.

---

## Related Components

- [`BarChart`](./barchart.md): The same rows and series, drawn as bars.
- [`AreaChart`](./areachart.md): The same rows and series, drawn as filled areas.
- [`ComposedChart`](./composedchart.md): Bars, lines and areas in one chart.
- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- In the gallery, Personal Finance (Saving and Investing): [Fee Drag](../../guides/library/charts/gallery/personal-finance-saving.md#fee-drag), [Retirement Monte Carlo Fan](../../guides/library/charts/gallery/personal-finance-saving.md#retirement-monte-carlo-fan), [Social Security Claiming Age](../../guides/library/charts/gallery/personal-finance-saving.md#social-security-claiming-age)
- In the gallery, Personal Finance (Budgeting and Debt): [Tax Brackets, Marginal and Effective](../../guides/library/charts/gallery/personal-finance-budgeting.md#tax-brackets-marginal-and-effective), [Debt Payoff, Avalanche Against Snowball](../../guides/library/charts/gallery/personal-finance-budgeting.md#debt-payoff-avalanche-against-snowball), [Rent Against Buy](../../guides/library/charts/gallery/personal-finance-budgeting.md#rent-against-buy)
- In the gallery, Markets and Investing: [Price with Moving Averages](../../guides/library/charts/gallery/markets.md#price-with-moving-averages), [Portfolio Against Benchmark](../../guides/library/charts/gallery/markets.md#portfolio-against-benchmark)
- In the gallery, Business Finance: [KPI Tiles with Sparklines](../../guides/library/charts/gallery/business-finance.md#kpi-tiles-with-sparklines)
- In the gallery, Engineering and DevOps (Reliability): [Latency Percentiles with an SLO Line](../../guides/library/charts/gallery/devops-reliability.md#latency-percentiles-with-an-slo-line), [SLO Error Budget Burn-Down](../../guides/library/charts/gallery/devops-reliability.md#slo-error-budget-burn-down)
- In the gallery, Engineering and DevOps (Delivery): [DORA Metrics](../../guides/library/charts/gallery/devops-delivery.md#dora-metrics), [Build Time Control Chart](../../guides/library/charts/gallery/devops-delivery.md#build-time-control-chart), [Sprint Burndown](../../guides/library/charts/gallery/devops-delivery.md#sprint-burndown)
- In the gallery, Statistics (Estimates and Quality): [Confidence Intervals](../../guides/library/charts/gallery/statistics-estimates.md#confidence-intervals), [Survival Curves](../../guides/library/charts/gallery/statistics-estimates.md#survival-curves), [Control Chart](../../guides/library/charts/gallery/statistics-estimates.md#control-chart)
- In the gallery, Survey Data: [Response Rate](../../guides/library/charts/gallery/survey-data.md#response-rate), [Margin of Error](../../guides/library/charts/gallery/survey-data.md#margin-of-error)
- In the gallery, Census and Demographics: [Income by Percentile](../../guides/library/charts/gallery/census-demographics.md#income-by-percentile)
- In the gallery, Economics: [The Yield Curve](../../guides/library/charts/gallery/economics.md#the-yield-curve), [Interest Rate Path](../../guides/library/charts/gallery/economics.md#interest-rate-path), [Unemployment by Group](../../guides/library/charts/gallery/economics.md#unemployment-by-group)
- In the gallery, Blockchain: [Staking Rewards](../../guides/library/charts/gallery/blockchain.md#staking-rewards)
- In the gallery, Product Analytics: [Daily, Weekly and Monthly Actives](../../guides/library/charts/gallery/product-analytics.md#daily-weekly-and-monthly-actives), [Stickiness](../../guides/library/charts/gallery/product-analytics.md#stickiness)
- In the gallery, Health: [Blood Pressure Readings](../../guides/library/charts/gallery/health.md#blood-pressure-readings), [A Night's Sleep](../../guides/library/charts/gallery/health.md#a-nights-sleep), [How Long People Waited](../../guides/library/charts/gallery/health.md#how-long-people-waited)
- In the gallery, Sports: [The Title Race](../../guides/library/charts/gallery/sports.md#the-title-race)
- In the gallery, Education: [From Fall to Spring](../../guides/library/charts/gallery/education.md#from-fall-to-spring)
- In the gallery, Energy and Climate: [A Day's Demand](../../guides/library/charts/gallery/energy-climate.md#a-days-demand)
- In the gallery, Marketing: [Channels by Rank](../../guides/library/charts/gallery/marketing.md#channels-by-rank)
- In the gallery, Machine Learning: [Training Against Validation](../../guides/library/charts/gallery/machine-learning.md#training-against-validation), [Precision Against Recall](../../guides/library/charts/gallery/machine-learning.md#precision-against-recall)
- In the gallery, Retail: [A Season's Sell-Through](../../guides/library/charts/gallery/retail.md#a-seasons-sell-through), [Visitors and Sales by Hour](../../guides/library/charts/gallery/retail.md#visitors-and-sales-by-hour)
- In the gallery, Travel and Hotels: [Booking Pace](../../guides/library/charts/gallery/travel-hotels.md#booking-pace)
- In the gallery, Science and Lab: [A Titration](../../guides/library/charts/gallery/science-lab.md#a-titration), [Dose Response](../../guides/library/charts/gallery/science-lab.md#dose-response), [Growth on a Log Axis](../../guides/library/charts/gallery/science-lab.md#growth-on-a-log-axis)
- [Recharts: LineChart](https://recharts.github.io/en-US/api/LineChart/)
- [Storybook: LineChart Stories](https://bestax.io/storybook/?path=/docs/charts-linechart--docs)

---

## Props

<!-- bestax:generated props -->

| Prop                   | Type                                                                                                 | Default        | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ---------------------- | ---------------------------------------------------------------------------------------------------- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `series`               | `LineChartSeries[]`                                                                                  | —              | **Required.** The series to draw, in order.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `curveType`            | `'linear'` \| `'monotone'` \| `'natural'` \| `'step'` \| `'stepBefore'` \| `'stepAfter'` \| `'bump'` | `'monotone'`   | How every line runs between its points, unless its series names its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `hasDots`              | `boolean`                                                                                            | `true`         | Draws a dot on each point. The point under the pointer or keyboard focus is marked with a larger dot either way.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `connectNulls`         | `boolean`                                                                                            | `true`         | Draws a line across a gap in the data, a row whose value is missing or `null`, rather than breaking it there.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `strokeWidth`          | `number`                                                                                             | `2`            | How thick each line is, in pixels.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `bands`                | `ChartBand[]`                                                                                        | —              | Shaded ranges around series, such as a forecast's spread or a 50% and a 90% range around a median. Each names its series, its lower and upper keys, and a label.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `lineProps`            | `Partial<Omit<LineProps, 'ref'>>`                                                                    | —              | Props passed to every Recharts `Line`, after the chart's own, such as `dot`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `bandProps`            | `Partial<Omit<AreaProps<ChartRow, unknown>, 'ref'>>`                                                 | —              | Props passed to the Recharts `Area` each band is drawn with, after the chart's own, such as `fillOpacity`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `chartProps`           | `Partial<React.ComponentProps<typeof RechartsLineChart>>`                                            | —              | Props passed to Recharts' `LineChart`, after the chart's own, such as `margin`. A chart with `bands` draws with Recharts' `ComposedChart` instead, which takes the same props, since only it draws areas and lines together.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `data`                 | `readonly ChartRow[]`                                                                                | —              | **Required.** The rows to draw: one per category, with a key per series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `dataKey`              | `string`                                                                                             | —              | **Required.** The key of `data` that holds each row's category, such as `month`. A key with dots or brackets, such as `period.month`, reads a nested value, as Recharts does, unless a row has that key itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `orientation`          | `'horizontal'` \| `'vertical'`                                                                       | `'horizontal'` | Which way the chart runs. `vertical` puts the categories down the side and the values across.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `grid`                 | `'horizontal'` \| `'vertical'` \| `'both'` \| `'none'`                                               | `'horizontal'` | Which grid lines to draw.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `gridProps`            | `Partial<CartesianGridProps>`                                                                        | —              | Props passed to Recharts' `CartesianGrid`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasXAxis`             | `boolean`                                                                                            | `true`         | Draws the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `hasYAxis`             | `boolean`                                                                                            | `true`         | Draws the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `xAxisLabel`           | `string`                                                                                             | —              | A title for the x axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `yAxisLabel`           | `string`                                                                                             | —              | A title for the y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `xAxisProps`           | `Partial<XAxisProps>`                                                                                | —              | Props passed to Recharts' `XAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `yAxisProps`           | `Partial<YAxisProps>`                                                                                | —              | Props passed to Recharts' `YAxis`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `hasRightYAxis`        | `boolean`                                                                                            | `false`        | Draws a second value axis on the right, for the series and the reference lines whose `yAxisId` is `right`. Ignored with `orientation="vertical"`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `rightYAxisLabel`      | `string`                                                                                             | —              | A title for the right y axis.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `rightYAxisProps`      | `Partial<YAxisProps>`                                                                                | —              | Props passed to Recharts' `YAxis` for the right axis, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `valueFormatter`       | `ChartValueFormatter`                                                                                | —              | Writes each value on the axes, in the tooltip, on the labels and in the data table. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale. `rightValueFormatter` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `unit`                 | `string`                                                                                             | —              | Written after every value, such as `%` or ` kg`. `rightUnit` takes its place for the right axis' values, when set.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `rightValueFormatter`  | `ChartValueFormatter`                                                                                | —              | Writes the values of the right axis and of the series whose `yAxisId` is `right`, in the tooltip, on the labels and in the data table, such as a share beside counts on the left. Defaults to `valueFormatter`. It applies only while the right axis is drawn. A `tickFormatter` in `rightYAxisProps` still writes that axis' ticks, and a `percent` chart's ticks are shares either way.                                                                                                                                                                                                                                                                                                                       |
| `rightUnit`            | `string`                                                                                             | —              | Written after every value of the right axis and of the series whose `yAxisId` is `right`, such as `%`. Defaults to `unit`, so an empty string writes none there while the left's values have one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `referenceLines`       | `ChartReferenceLine[]`                                                                               | —              | Lines drawn across the chart at given values, such as a target: each at a `y` value or an `x` category, with an optional `label`, the `labelPosition` it's written at, a `color`, the `yAxisId` its `y` is read on, and an `ifOverflow`, which draws a line outside its axis' range.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `showLabels`           | `boolean`                                                                                            | `false`        | Writes each value on the chart beside its mark. A value with no room is left out, so that neighboring labels don't run together on a narrow chart: one wider than the step from its point to the next along the category axis. The data table still gives every value, and so does the tooltip where the chart has one.                                                                                                                                                                                                                                                                                                                                                                                         |
| `tooltipProps`         | `Partial<TooltipProps>`                                                                              | —              | Props passed to Recharts' `Tooltip`, after the chart's own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `className`            | `string`                                                                                             | —              | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `label`                | `string`                                                                                             | —              | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `description`          | `string`                                                                                             | —              | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `showLabel`            | `boolean`                                                                                            | `false`        | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `showTable`            | `boolean`                                                                                            | `false`        | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width.                                                                                                                                                                                                                                                                                                               |
| `hasTooltip`           | `boolean`                                                                                            | `true`         | Shows a tooltip with the values under the pointer, or under the keyboard focus as the arrow keys move through the chart. One too wide for a narrow chart wraps its lines to stay inside it, unless `tooltipProps` gives it its own `content`, or takes its place out of the chart's hands with a `portal`, an `allowEscapeViewBox` whose `x` is `true`, or a `position` with a number for `x`. The tooltip has no such cap on its height: one taller than the plot, such as many long lines wrapped in a short, narrow chart, runs past the plot's bottom, over the axis and what follows the chart. So such a chart wants a `height` whose plot, what's left of it once the axes are drawn, holds the tooltip. |
| `width`                | `ChartSize`                                                                                          | `'100%'`       | The chart's width, in pixels or as a percentage of its container. A percentage makes the chart follow its container's size as the browser measures it. Recharts draws in the browser either way: a server render holds the figure, its caption, legend and data table, and the drawing appears once the page hydrates.                                                                                                                                                                                                                                                                                                                                                                                          |
| `height`               | `ChartSize`                                                                                          | `300`          | The chart's height, in pixels or as a percentage of its container, which then needs a height of its own.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `children`             | `React.ReactNode`                                                                                    | —              | More Recharts elements to draw inside the chart, such as a `Brush`, a `ReferenceArea`, or `<defs>` for a pattern a color names with `url(#id)`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `hasLegend`            | `boolean`                                                                                            | `false`        | Shows a legend. Each entry is a toggle button that hides or shows its series.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `legendPosition`       | `'top'` \| `'bottom'`                                                                                | `'bottom'`     | Where the legend sits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `hiddenSeries`         | `string[]`                                                                                           | —              | The names of the series that are hidden, when you hold that state.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `defaultHiddenSeries`  | `string[]`                                                                                           | —              | The names of the series hidden to begin with, when the chart holds it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `onHiddenSeriesChange` | `(hiddenSeries: string[]) => void`                                                                   | —              | Called with the names of the hidden series when the legend changes them.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `ref`                  | `React.Ref<HTMLElement>`                                                                             | —              | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `...`                  | All standard HTML attributes and Bulma helper props                                                  | —              | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |

**Types:**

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
- `LineChartSeries`: One series of a line chart: a line through its values. Its fields:
  - `curveType`: `'linear'` | `'monotone'` | `'natural'` | `'step'` | `'stepBefore'` | `'stepAfter'` | `'bump'` — How this line runs between its points. Defaults to the chart's `curveType`.
  - `strokeDasharray`: `string` — Draws this line dashed, as an SVG `stroke-dasharray` such as `5 5`: the length of each dash, then of each gap. A dashed line tells a series apart by more than its color, such as a forecast beside the actuals.
  - `yAxisId`: `'left'` | `'right'` — Which value axis it's drawn against. `right` needs `hasRightYAxis`; without it, and in a vertical chart, the series is drawn against the left axis. Default `'left'`.
  - `name`: `string` — **Required.** The key of `data` that holds this series' values, and the name `hiddenSeries` holds. No two series share one. A key with dots or brackets reads a nested value, as Recharts does: `scores.ana` reads `row.scores.ana`, unless a row has a `scores.ana` key of its own.
  - `label`: `string` — What the legend, the tooltip and the data table call it. Defaults to `name`.
  - `color`: `ChartColor` — Its color. Without one, it takes the next of Bulma's palette colors.

<!-- /bestax:generated props -->
