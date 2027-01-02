# @allxsmith/bestax-charts

[![npm version](https://img.shields.io/npm/v/@allxsmith/bestax-charts.svg)](https://www.npmjs.com/package/@allxsmith/bestax-charts)
[![npm downloads](https://img.shields.io/npm/dm/@allxsmith/bestax-charts.svg)](https://www.npmjs.com/package/@allxsmith/bestax-charts)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Socket Badge](https://badge.socket.dev/npm/package/@allxsmith/bestax-charts/latest)](https://socket.dev/npm/package/@allxsmith/bestax-charts/overview)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/allxsmith/bestax/badge)](https://scorecard.dev/viewer/?uri=github.com/allxsmith/bestax)
[![OpenSSF Best Practices](https://www.bestpractices.dev/projects/14361/badge)](https://www.bestpractices.dev/projects/14361)
[![npm provenance](https://img.shields.io/badge/npm-provenance-3fb950.svg)](https://www.npmjs.com/package/@allxsmith/bestax-charts#provenance)
[![Security policy](https://img.shields.io/badge/security-policy-blue.svg)](https://github.com/allxsmith/bestax/blob/main/SECURITY.md)

Charts for [bestax-bulma](https://bestax.io): the charts of [Recharts](https://recharts.github.io)
drawn with Bulma's colors, with a legend that hides and shows series, a tooltip in a Bulma box,
and a data table that screen readers read.

```bash
npm install @allxsmith/bestax-charts recharts react-is
```

It needs `@allxsmith/bestax-bulma` and its stylesheet, as any bestax app has. Install `react-is`
at the same major as your `react`. It depends on [d3-geo](https://d3js.org/d3-geo), which ships
only as an ES module, so Jest needs one line of config to load the package, and `require()` needs
Node 20.19 or 22.12 or later; the
[Charts guide](https://bestax.io/docs/guides/library/charts#jest-and-commonjs) gives both.

```tsx
import { BarChart } from '@allxsmith/bestax-charts';

const sales = [
  { month: 'Jan', online: 1200, retail: 900 },
  { month: 'Feb', online: 1900, retail: 1200 },
];

export function Sales() {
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

## Charts

`AreaChart`, `BarChart`, `ComposedChart`, `FunnelChart`, `LineChart`, `PieChart`, `RadarChart`, `RadialBarChart`, `Sankey`, `ScatterChart`, `SunburstChart` and `Treemap`, each named after the
Recharts chart it wraps, plus `CandlestickChart`, which Recharts has no chart for, built on its
`BarChart`, `Heatmap`, which draws its own cells since Recharts has no heatmap, `Gauge`, which
draws one reading against a scale with its normal range and limits, and `ChoroplethChart`, a map colored by region, which draws the GeoJSON shapes your app passes in with
[d3-geo](https://d3js.org/d3-geo), since Recharts draws no maps.

## What it adds to Recharts

- **One data shape per kind of chart.** Rows of `data`, the `dataKey` that holds each row's
  category, and the `series` to draw, rather than a Recharts element per series.
- **Bulma colors and dark mode.** A color is a Bulma name (`primary`, `grey-dark`), a palette
  shade (`primary-60`) or any CSS color. Bulma names draw with Bulma's CSS variables, so charts
  follow `Theme` and dark mode. No stylesheet to import.
- **Accessible by default.** Each chart is a `<figure>` named by its required `label`, with a data
  table of every value beside the drawing, visually hidden unless `showTable`. Recharts' keyboard
  layer stays on (`Heatmap`'s own moves through its cells in two directions, and
  `ChoroplethChart`'s from region to region, each named by its name and value), and the legend's
  entries are toggle buttons.
- **Numbers in your locale.** Values follow bestax-bulma's `LocaleProvider`, or your
  `valueFormatter`.
- **Recharts underneath.** Each part's props pass through (`xAxisProps`, `tooltipProps`,
  `barProps`...), and `children` draws more Recharts elements inside the chart.

## Documentation

- [Charts guide](https://bestax.io/docs/guides/library/charts)
- [API reference](https://bestax.io/docs/category/charts)
- [Storybook](https://bestax.io/storybook/?path=/docs/charts-barchart--docs)

## License

MIT
