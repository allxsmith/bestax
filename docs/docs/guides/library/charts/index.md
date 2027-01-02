---
title: Charts
sidebar_label: Charts
description: Charts for bestax-bulma, from the @allxsmith/bestax-charts package, drawn with Bulma's colors and readable by screen readers.
---

# Charts

**bestax-charts** draws the charts of [Recharts](https://recharts.github.io) with Bulma's colors,
in a package of its own, `@allxsmith/bestax-charts`. Each chart takes its data as plain rows,
follows `Theme` and dark mode, writes numbers in your `LocaleProvider`'s locale, and comes with a
legend whose entries hide and show series, a tooltip in a Bulma box, and a data table that screen
readers read.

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

The [Charts Gallery](./gallery/index.md) shows the charts at work in real apps, a page per genre.

---

## Installation

The charts need bestax-bulma and its stylesheet, as any bestax app has, plus Recharts and
`react-is`, which the charts take from your app rather than bundling their own copies:

<PackageManagerTabs>

```bash
pnpm add @allxsmith/bestax-charts recharts react-is
```

</PackageManagerTabs>

Install `react-is` at the same major as your `react`: Recharts reads React elements through it,
and a `react-is` of another major misreads them. The package has no stylesheet to import; it draws
with Bulma's classes and CSS variables.

```tsx
import { BarChart } from '@allxsmith/bestax-charts';
```

### Jest and CommonJS

The package depends on [d3-geo](https://d3js.org/d3-geo), which lays out `ChoroplethChart`'s maps
and ships only as an ES module. A bundler, Vite, Vitest and Node's own `import` take it as it is.
Two setups need a word:

- **Jest** loads the package's CommonJS build, and won't run an ES module from it, whichever chart
  a test imports. d3-geo and the d3 packages it uses also ship a CommonJS build, under the `umd`
  export condition, so add that condition after your test environment's own:

  ```js
  // jest.config.js, with the jsdom environment
  module.exports = {
    testEnvironment: 'jsdom',
    testEnvironmentOptions: { customExportConditions: ['browser', 'umd'] },
  };
  ```

  With the `node` environment, the list is `['node', 'node-addons', 'umd']`.

- **`require()` in Node** loads the CommonJS build too, which needs a Node that can `require` an ES
  module: 20.19 or later on Node 20, or 22.12 or later.

---

## Data and Series

A chart doesn't take a Recharts element per series. It takes its data in the shape that suits its
kind:

- **Rows and series**, for the charts that plot measures against categories, such as `BarChart`.
  Each row of `data` is a category, `dataKey` names the key that holds it, and `series` lists the
  keys to draw, each with a `label` and a `color`.
- **Slices**, for one value per part of a whole: `PieChart`, `FunnelChart` and `RadialBarChart`.
  `data` is a list of `{ name, value, color }`.
- **Trees and flows**: `Treemap` and `SunburstChart` take nested `{ name, value, children }`
  nodes, and `Sankey` takes `nodes` and the `links` between them.
- **Points**, for `ScatterChart`: each series carries its own points, and `dataKey` names their x
  and y (and z, for bubble sizes).
- **Prices**, for `CandlestickChart`: each row of `data` is a period, and `dataKey` names the keys
  that hold its period, its open, high, low and close, and its volume if you have one.
- **Cells**, for `Heatmap`: a row of `data` per cell, and `dataKey` names the keys that hold its
  column, its row and its value.
- **Regions**, for `ChoroplethChart`: the map's `shapes` as GeoJSON your app loads, and a row of
  `data` per region, whose `dataKey` names the keys that hold its region and its value.
- **One reading**, for `Gauge`: a `value` against the scale from `min` to `max`, with its
  `normalRange` and its `limits`.

Every chart takes a `label`, which names it. It's required, because it's what a screen reader
announces, and `showLabel` puts it on screen as a caption.

---

## Colors and Theming

A color is a Bulma color name (`primary`, `info`, `grey-dark`), a shade of one of Bulma's six
palette colors (`primary-30`, `danger-dark`), or any CSS color. Bulma names draw with Bulma's own
CSS variables, so a chart follows [`Theme`](../../../api/helpers/theme.md) and dark mode with
nothing more. A series or slice with no color takes the next of Bulma's palette colors.

Series that run in order, such as low to high, read best as shades of one color, from light to
dark:

```tsx live
function example() {
  const scores = [
    { team: 'Design', low: 30, mid: 50, high: 20 },
    { team: 'Support', low: 20, mid: 45, high: 35 },
    { team: 'Sales', low: 25, mid: 40, high: 35 },
  ];

  return (
    <BarChart
      label="Score bands by team"
      type="stacked"
      data={scores}
      dataKey="team"
      series={[
        { name: 'low', label: 'Low', color: 'primary-60' },
        { name: 'mid', label: 'Mid', color: 'primary-45' },
        { name: 'high', label: 'High', color: 'primary-30' },
      ]}
      hasLegend
      height={220}
    />
  );
}
```

The grid, axes and text read `--bulma-chart-*` CSS variables that fall back to Bulma's tokens.
[BarChart's Theming section](../../../api/charts/barchart.md#theming) lists them.

---

## Numbers

Values are written as bestax-bulma's [`useNumberFormat`](../../../api/helpers/localeprovider.md)
writes a number, in the `LocaleProvider`'s locale, on the axes, in the tooltip, on the labels and
in the data table. `valueFormatter` writes them your way instead, and `unit` is written after each
one. A chart with a right axis writes that axis' values with `rightValueFormatter` and
`rightUnit`, when it has them.

```tsx live
function example() {
  const revenue = [
    { quarter: 'Q1', revenue: 48200.5 },
    { quarter: 'Q2', revenue: 53900.25 },
    { quarter: 'Q3', revenue: 61400.75 },
  ];

  return (
    <LocaleProvider locale="de-DE">
      <BarChart
        label="Umsatz pro Quartal"
        data={revenue}
        dataKey="quarter"
        series={[{ name: 'revenue', label: 'Umsatz', color: 'success' }]}
        unit=" €"
        showLabels
        showTable
      />
    </LocaleProvider>
  );
}
```

---

## Accessibility

A chart is a picture of numbers, so bestax-charts makes sure the numbers are there too:

- Each chart is a `<figure>` named by its `label`, and `description` adds a sentence on what it
  shows, read with the name.
- A data table of every value renders beside the drawing, visually hidden with Bulma's
  `is-sr-only`, so a screen reader reads what the drawing shows. `showTable` puts it on screen, in
  Bulma's `table-container`, which scrolls a wide table sideways inside itself. In a flex layout,
  such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that.
- Recharts' keyboard layer stays on: the drawing is a tab stop, and the arrow keys move the
  tooltip through the data. `Heatmap` keeps a keyboard layer of its own, whose arrow keys move
  through its cells in two directions, and `ChoroplethChart`'s move focus from region to region,
  each named by its name and its value. `Gauge` is a `meter` with nothing to move through, so it
  isn't a tab stop. Each chart's API page says what the keys reach for that
  chart.
- The legend's entries are toggle buttons (`aria-pressed`) that hide and show series, and a
  hidden one's entry shows a hollow swatch and greyed text, so its state isn't told by color
  alone.

Colors alone tell series apart in a drawing, other than `Gauge`'s, whose marks differ in shape too. Where that matters, write the values on the marks
with `showLabels`, keep the legend, or point readers to the table.

---

## Sizing and Server Rendering

A chart fills its container's width and is 300 pixels tall unless you set `width` and `height`,
which take pixels or a percentage of the container. A chart sized in percent follows its
container as the browser measures it.

On a narrow chart, such as one on a phone, a tooltip wraps its lines to stay inside the chart's
width, unless `tooltipProps` gives it its own `content` or places it across: a `portal`, an
`allowEscapeViewBox` whose `x` is `true`, or a `position` with a number for `x`. Its height is yours
to plan for: a tooltip taller than the plot runs past the plot's bottom, over the axis and what
follows the chart. Give a narrow chart whose tooltip lists many long lines, such as several series
with bands, a `height` whose plot holds it.

Recharts draws in the browser. A server render, or a page a static site generator writes, holds
each chart's figure, caption, legend and data table, so the numbers are in the HTML from the
start, and the drawing appears once the page hydrates. `ChoroplethChart` draws its map itself, so
the map is in the server's HTML too. Its height follows its shape at the chart's width, and its
`height` is the most it may be, rather than a fixed size. `Gauge` draws itself too, and its `height` works the
same way for a round one.

---

## Animation and Live Data

Most charts animate when they first draw and again when their values change, unless the reader
prefers reduced motion. Recharts hides a series' value labels while the series animates, so with
`showLabels` they come back once it settles.

A page with live data often renders its charts when nothing in them has changed. `AreaChart`,
`BarChart`, `CandlestickChart`, `ComposedChart`, `FunnelChart`, `LineChart`, `PieChart`,
`RadarChart` and `RadialBarChart` compare the values they get rather than the array that holds
them, so once a chart has settled, a render with equal values leaves it and its labels alone.

Keep the rows to plain objects, holding values such as numbers, strings and dates. A row that is a
class instance, or holds one or a function, only matches itself, so a new one animates the chart
again.

A render during an animation can start it again, and the labels wait for it to end. A chart that
redraws faster than its animation runs should turn the animation off, or its labels may never
show. Pass Recharts' `isAnimationActive` to its series:

```tsx
<FunnelChart
  label="Sign-ups"
  data={stages}
  funnelProps={{ isAnimationActive: false }}
/>
```

---

## Going Further with Recharts

Each chart passes props through to the Recharts parts it draws, after its own: `chartProps` to the
Recharts chart itself, and props named for each part, such as `xAxisProps`, `tooltipProps` and
`barProps`. Anything you pass as `children` is drawn inside the Recharts chart, such as a `Brush`,
a `ReferenceArea`, or SVG `<defs>` for a pattern a color names with `url(#id)`. `ChoroplethChart`
draws no Recharts chart, so it takes none of these.

---

## The Charts

### BarChart

Values as bars, one group per category: side by side, stacked, as shares of a whole, as a
waterfall or diverging from zero. [View full documentation.](../../../api/charts/barchart.md)

```tsx live
function example() {
  const cashFlow = [
    { item: 'Opening', amount: 1000, standalone: true },
    { item: 'Sales', amount: 600 },
    { item: 'Payroll', amount: -700, color: 'danger' },
    { item: 'Closing', amount: 900, standalone: true, color: 'success' },
  ];

  return (
    <BarChart
      label="Cash flow"
      type="waterfall"
      data={cashFlow}
      dataKey="item"
      series={[{ name: 'amount', label: 'Amount', color: 'info' }]}
      showLabels
      height={240}
    />
  );
}
```

### LineChart

Values as lines across the categories, one per series, to show how they change. Lines take a
curve, dashes and dots per series, and shaded range bands around a series.
[View full documentation.](../../../api/charts/linechart.md)

```tsx live
function example() {
  const visitors = [
    { week: 'W1', desktop: 820, mobile: 610 },
    { week: 'W2', desktop: 940, mobile: 780 },
    { week: 'W3', desktop: 880, mobile: 920 },
    { week: 'W4', desktop: 1010, mobile: 1130 },
  ];

  return (
    <LineChart
      label="Weekly visitors"
      data={visitors}
      dataKey="week"
      series={[
        { name: 'desktop', label: 'Desktop', color: 'primary' },
        {
          name: 'mobile',
          label: 'Mobile',
          color: 'link',
          strokeDasharray: '5 5',
        },
      ]}
      hasLegend
      height={240}
    />
  );
}
```

### AreaChart

Values as filled areas, one over another, stacked, as shares of a whole, or one series split in
two colors at zero, with shaded range bands around a series.
[View full documentation.](../../../api/charts/areachart.md)

```tsx live
function example() {
  const balance = [
    { month: 'Jan', net: 420 },
    { month: 'Feb', net: 180 },
    { month: 'Mar', net: -260 },
    { month: 'Apr', net: -90 },
    { month: 'May', net: 310 },
  ];

  return (
    <AreaChart
      label="Net cash by month"
      type="split"
      data={balance}
      dataKey="month"
      series={[{ name: 'net', label: 'Net' }]}
      height={240}
    />
  );
}
```

### ComposedChart

Several series against the same categories, each drawn as bars, a line or an area, such as sales
as bars with their trend as a line. [View full documentation.](../../../api/charts/composedchart.md)

```tsx live
function example() {
  const sales = [
    { month: 'Jan', sales: 1200, target: 1000 },
    { month: 'Feb', sales: 1900, target: 1300 },
    { month: 'Mar', sales: 1400, target: 1600 },
    { month: 'Apr', sales: 2100, target: 1900 },
  ];

  return (
    <ComposedChart
      label="Sales against target"
      data={sales}
      dataKey="month"
      series={[
        { name: 'sales', label: 'Sales', type: 'bar', color: 'primary' },
        { name: 'target', label: 'Target', type: 'line', color: 'danger' },
      ]}
      hasLegend
      height={240}
    />
  );
}
```

### PieChart

Parts of a whole as the slices of a pie or, with `isDonut`, a donut, with each slice's share in
the tooltip and the data table. [View full documentation.](../../../api/charts/piechart.md)

```tsx live
function example() {
  const browsers = [
    { name: 'Chrome', value: 640, color: 'primary' },
    { name: 'Safari', value: 210, color: 'link' },
    { name: 'Firefox', value: 90, color: 'warning' },
    { name: 'Other', value: 60, color: 'grey-light' },
  ];

  return (
    <PieChart
      label="Visits by browser"
      data={browsers}
      isDonut
      centerLabel="1,000 visits"
      hasLegend
      height={260}
    />
  );
}
```

### FunnelChart

The stages of a process, each as wide as its value, with each stage read against the first.
[View full documentation.](../../../api/charts/funnelchart.md)

```tsx live
function example() {
  const signUp = [
    { name: 'Visited', value: 5000, color: 'primary' },
    { name: 'Started', value: 2600, color: 'link' },
    { name: 'Signed up', value: 1800, color: 'info' },
    { name: 'Paid', value: 420, color: 'success' },
  ];

  return <FunnelChart label="Sign-up funnel" data={signUp} height={260} />;
}
```

### RadialBarChart

Values as bars bent into rings, each filled as far as its value goes toward `max`.
[View full documentation.](../../../api/charts/radialbarchart.md)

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
      hasLegend
      height={260}
    />
  );
}
```

### Treemap

A tree of values as nested tiles, each sized by its share of the whole. With `type="nest"`, a
group opens into its children, by keyboard as well as by pointer.
[View full documentation.](../../../api/charts/treemap.md)

```tsx live
function example() {
  const storage = [
    {
      name: 'Media',
      color: 'primary',
      children: [
        { name: 'Photos', value: 420 },
        { name: 'Video', value: 680 },
      ],
    },
    {
      name: 'Documents',
      color: 'info',
      children: [
        { name: 'Work', value: 210 },
        { name: 'Personal', value: 90 },
      ],
    },
    { name: 'Apps', value: 300, color: 'warning' },
  ];

  return (
    <Treemap label="Storage by folder" data={storage} unit=" MB" height={260} />
  );
}
```

### SunburstChart

The same tree of values as rings, each node a sector of its parent's.
[View full documentation.](../../../api/charts/sunburstchart.md)

```tsx live
function example() {
  const storage = [
    {
      name: 'Media',
      color: 'primary',
      children: [
        { name: 'Photos', value: 420 },
        { name: 'Video', value: 680 },
      ],
    },
    {
      name: 'Documents',
      color: 'info',
      children: [
        { name: 'Work', value: 210 },
        { name: 'Personal', value: 90 },
      ],
    },
    { name: 'Apps', value: 300, color: 'warning' },
  ];

  return (
    <SunburstChart
      label="Storage by folder"
      data={storage}
      unit=" MB"
      height={300}
    />
  );
}
```

### Sankey

Flows between nodes, each link as wide as the amount that runs along it, such as energy from its
sources to its uses. [View full documentation.](../../../api/charts/sankey.md)

```tsx live
function example() {
  const energy = {
    nodes: [
      { name: 'Solar', color: 'warning' },
      { name: 'Wind', color: 'info' },
      { name: 'Gas', color: 'danger' },
      { name: 'Grid', color: 'link' },
      { name: 'Homes', color: 'success' },
      { name: 'Industry', color: 'primary' },
    ],
    links: [
      { source: 0, target: 3, value: 120 },
      { source: 1, target: 3, value: 180 },
      { source: 2, target: 3, value: 260 },
      { source: 3, target: 4, value: 250 },
      { source: 3, target: 5, value: 310 },
    ],
  };

  return (
    <Sankey
      label="Electricity, from source to use"
      data={energy}
      unit=" TWh"
      height={280}
    />
  );
}
```

### ScatterChart

Points by two values, in groups, with an optional third value as each point's size for a bubble
chart. Groups can differ by shape as well as color.
[View full documentation.](../../../api/charts/scatterchart.md)

```tsx live
function example() {
  return (
    <ScatterChart
      label="Study hours and exam scores"
      dataKey={{ x: 'hours', y: 'score' }}
      series={[
        {
          name: 'morning',
          label: 'Morning class',
          color: 'primary',
          data: [
            { hours: 2, score: 58 },
            { hours: 5, score: 71 },
            { hours: 7, score: 80 },
          ],
        },
        {
          name: 'evening',
          label: 'Evening class',
          color: 'info',
          shape: 'triangle',
          data: [
            { hours: 1, score: 49 },
            { hours: 4, score: 66 },
            { hours: 9, score: 83 },
          ],
        },
      ]}
      xAxisLabel="Hours studied"
      yAxisLabel="Score"
      hasLegend
      height={260}
    />
  );
}
```

### RadarChart

Each series as a shape through its values on spokes, one spoke per category, to compare a few
measures at a glance. [View full documentation.](../../../api/charts/radarchart.md)

```tsx live
function example() {
  const skills = [
    { skill: 'Speed', ada: 80, grace: 65 },
    { skill: 'Accuracy', ada: 70, grace: 90 },
    { skill: 'Teamwork', ada: 85, grace: 75 },
    { skill: 'Endurance', ada: 60, grace: 80 },
    { skill: 'Focus', ada: 90, grace: 70 },
  ];

  return (
    <RadarChart
      label="Skills compared"
      data={skills}
      dataKey="skill"
      series={[
        { name: 'ada', label: 'Ada', color: 'primary' },
        { name: 'grace', label: 'Grace', color: 'warning' },
      ]}
      hasLegend
      height={280}
    />
  );
}
```

### CandlestickChart

Each period's open, high, low and close as a candle or an OHLC bar, with an optional pane of volume
bars under them. A period that went up is hollow and one that went down is filled, so the shape
tells them apart as well as the color. The prices here are made up.
[View full documentation.](../../../api/charts/candlestickchart.md)

```tsx live
function example() {
  const prices = [
    { day: 'Mon', open: 20.1, high: 21.4, low: 19.8, close: 21.2, vol: 5200 },
    { day: 'Tue', open: 21.2, high: 21.5, low: 20.3, close: 20.6, vol: 7400 },
    { day: 'Wed', open: 20.6, high: 22.1, low: 20.5, close: 21.9, vol: 6100 },
    { day: 'Thu', open: 21.9, high: 22.0, low: 20.9, close: 21.1, vol: 8800 },
    { day: 'Fri', open: 21.1, high: 21.8, low: 20.7, close: 21.6, vol: 4900 },
  ];

  return (
    <CandlestickChart
      label="A week of a made-up stock"
      data={prices}
      dataKey={{
        x: 'day',
        open: 'open',
        high: 'high',
        low: 'low',
        close: 'close',
        volume: 'vol',
      }}
      height={280}
    />
  );
}
```

### Heatmap

A grid of cells colored by value, a column per x category and a row per y category, on a
sequential scale or a diverging one, such as correlations from -1 to 1. Recharts has no heatmap,
so the chart draws its own cells. [View full documentation.](../../../api/charts/heatmap.md)

```tsx live
function example() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  const hours = ['8:00', '10:00', '12:00', '14:00', '16:00', '18:00'];
  // Made-up deploys: most of them late morning and early afternoon.
  const deploys = days.flatMap((day, d) =>
    hours.map((hour, h) => ({
      day,
      hour,
      deploys: ((d * 3 + h * 5) % 4) + (h >= 1 && h <= 3 ? 5 : 0),
    }))
  );

  return (
    <Heatmap
      label="Deploys by hour"
      data={deploys}
      dataKey={{ x: 'hour', y: 'day', value: 'deploys' }}
      valueLabel="Deploys"
      showLabels
      height={260}
    />
  );
}
```

### Gauge

One reading against a scale, such as a pressure or a tank's level, with its normal range shaded,
its limits marked and its status in words. Recharts has no gauge, so this one draws its own, round
or straight. [View full documentation.](../../../api/charts/gauge.md)

```tsx live
<Gauge
  label="Line pressure"
  value={7.6}
  max={10}
  unit=" bar"
  normalRange={[4, 7]}
  limits={[{ value: 8.5, label: 'High limit' }]}
  previousValue={5.6}
  previousLabel="An hour ago"
/>
```

### ChoroplethChart

A map whose regions are colored by value, on the same sequential or diverging scale as `Heatmap`.
Your app passes in the map's shapes as GeoJSON, and the package ships no geography. These are
Natural Earth's state outlines, which are in the public domain and which this site serves for its
examples. The signups are made up. [View full documentation.](../../../api/charts/choroplethchart.md)

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples.
  const [states, setStates] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/us-states.json')
      .then(response => response.json())
      .then(setStates);
  }, []);
  const codes =
    'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN ' +
    'MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA ' +
    'WV WI WY';
  const signups = codes
    .split(' ')
    .map((state, i) => ({ state, signups: ((i * 37) % 90) + 5 }));

  return (
    <ChoroplethChart
      label="Signups by state"
      shapes={states}
      shapeKey={{ name: 'properties.name' }}
      projection="albersUsa"
      data={signups}
      dataKey={{ region: 'state', value: 'signups' }}
      valueLabel="Signups"
      unit="k"
      height={320}
    />
  );
}
```
