---
title: ChoroplethChart
sidebar_label: ChoroplethChart
description: The `ChoroplethChart` component draws a map whose regions are colored by value, such as population by state, from the GeoJSON shapes your app passes in.
---

# ChoroplethChart

## Overview

<!-- bestax:generated overview -->

The `ChoroplethChart` component draws a map whose regions are colored by value, such as population by state, from the GeoJSON shapes your app passes in.

<!-- /bestax:generated overview -->

It comes from the `@allxsmith/bestax-charts` package, which the
[Charts guide](../../guides/library/charts/index.md) shows how to install. Recharts draws no
maps, so the chart draws its own, with [d3-geo](https://d3js.org/d3-geo) laying the shapes flat.
You give it the map's `shapes` as GeoJSON your app loads, and a row of `data` per region, whose
`dataKey` names the keys that hold its region and its value. It colors the regions on a
sequential or diverging scale mixed from Bulma colors, shows a legend of the scale and a tooltip
in a Bulma box, names each region by its name and its value, lets the arrow keys move from
region to region, and renders a data table screen readers read.

The package ships no geography, since outlines of the world or a country's states are large and
most apps would never use them. The examples here fetch Natural Earth's outlines, which are in
the public domain and which this site serves for them. Their values are made up.

---

## Import

<!-- bestax:generated import -->

```tsx
import { ChoroplethChart } from '@allxsmith/bestax-charts';
```

<!-- /bestax:generated import -->

---

## Usage

### Basic Usage

`shapes` is a GeoJSON `FeatureCollection`, here the states, each with its postal code as its
`id`. Each row of `data` is a region's value, and `dataKey` names the key that holds its region,
matched against each shape's `id`, and the key that holds its value. `shapeKey.name` names the
property that holds each state's name, which the tooltip, the data table and the region's
accessible name use. `projection="albersUsa"` lays the states out with Alaska and Hawaii set in
below. `label` names the chart; it's required, because it's what a screen reader announces.

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples. Until they arrive,
  // the chart draws its legend and data table, and the map comes in with
  // them.
  const [states, setStates] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/us-states.json')
      .then(response => response.json())
      .then(setStates);
  }, []);
  // Made-up signups, in thousands, for each state by its postal code.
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
      height={360}
    />
  );
}
```

### Matching Regions

A shape's region is its `id` unless `shapeKey.region` names another key, such as a property,
written as a path: `properties.name` reads each shape's name. A region is matched by its text, so
a code of `39` in the data finds a shape whose `id` is `'39'`. Here the data names the states, and
the states it leaves out are drawn in the neutral fill and called empty.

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
  // Made-up stores open in each state, by its name.
  const stores = [
    { state: 'California', stores: 42 },
    { state: 'Texas', stores: 35 },
    { state: 'Florida', stores: 28 },
    { state: 'New York', stores: 24 },
    { state: 'Illinois', stores: 15 },
    { state: 'Ohio', stores: 12 },
    { state: 'Georgia', stores: 11 },
    { state: 'Washington', stores: 9 },
    { state: 'Colorado', stores: 7 },
    { state: 'Arizona', stores: 6 },
  ];

  return (
    <ChoroplethChart
      label="Stores by state"
      shapes={states}
      shapeKey={{ region: 'properties.name' }}
      projection="albersUsa"
      data={stores}
      dataKey={{ region: 'state', value: 'stores' }}
      regionLabel="State"
      valueLabel="Stores"
      height={360}
    />
  );
}
```

### Projections

`projection` says how the round earth is laid flat. Without one it's `equalEarth`, which keeps
each region's area true, as a map colored by value wants, so a large region doesn't look like
more than it is. `naturalEarth` and `equirectangular` are other world maps, and `mercator` keeps
shapes true at the cost of area, which grows toward the poles. These four center on the middle
of the shapes' longitudes, so a map of one country faces it. `albersUsa` draws the United States,
and `identity` draws shapes that are already flat. Whichever it is, the map is fitted to the
chart and keeps its proportions.

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples.
  const [world, setWorld] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/world.json')
      .then(response => response.json())
      .then(setWorld);
  }, []);
  // Made-up visitors from each country, in thousands, by its ISO code.
  const visitors = [
    { country: 'USA', visitors: 182 },
    { country: 'IND', visitors: 96 },
    { country: 'BRA', visitors: 64 },
    { country: 'GBR', visitors: 58 },
    { country: 'DEU', visitors: 51 },
    { country: 'CAN', visitors: 44 },
    { country: 'FRA', visitors: 39 },
    { country: 'JPN', visitors: 33 },
    { country: 'AUS', visitors: 27 },
    { country: 'MEX', visitors: 22 },
    { country: 'NGA', visitors: 18 },
    { country: 'IDN', visitors: 15 },
    { country: 'ZAF', visitors: 9 },
    { country: 'ARG', visitors: 7 },
  ];

  return (
    <ChoroplethChart
      label="Visitors by country"
      shapes={world}
      shapeKey={{ name: 'properties.name' }}
      data={visitors}
      dataKey={{ region: 'country', value: 'visitors' }}
      regionLabel="Country"
      valueLabel="Visitors"
      unit="k"
      height={340}
    />
  );
}
```

### Diverging Scale

`colorScale="diverging"` runs from `lowColor` at the scale's low end, through the page's
background at its middle, to `highColor` at its high end: `danger` and `info` unless you give
others. Here, a made-up change in signups from last year runs from a fall to a rise, centered on
no change.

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
  // Made-up change in signups from last year, in percent.
  const codes =
    'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN ' +
    'MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA ' +
    'WV WI WY';
  const change = codes
    .split(' ')
    .map((state, i) => ({ state, change: ((i * 29) % 61) - 30 }));

  return (
    <ChoroplethChart
      label="Change in signups from last year"
      shapes={states}
      shapeKey={{ name: 'properties.name' }}
      projection="albersUsa"
      data={change}
      dataKey={{ region: 'state', value: 'change' }}
      colorScale="diverging"
      valueLabel="Change"
      unit="%"
      height={360}
    />
  );
}
```

### The Scale's Domain

Without a `domain`, a sequential scale spans the lowest value the map draws to the highest, and a
diverging one is centered on zero and reaches the value farthest from it. A row whose region
isn't on the map, such as a total beside its parts, doesn't stretch the scale. `domain` sets the
ends instead, as `[low, high]`, and a diverging scale takes `[low, middle, high]` for a middle
that isn't halfway between. A value past an end takes that end's color. Here a share runs from
0% to 100%, whatever the data's own spread.

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples.
  const [world, setWorld] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/world.json')
      .then(response => response.json())
      .then(setWorld);
  }, []);
  // Made-up share of people in each country who've used the app.
  const reach = [
    { country: 'CAN', reach: 64 },
    { country: 'USA', reach: 58 },
    { country: 'MEX', reach: 31 },
    { country: 'BRA', reach: 27 },
    { country: 'ARG', reach: 22 },
    { country: 'COL', reach: 18 },
    { country: 'PER', reach: 12 },
    { country: 'CHL', reach: 35 },
  ];

  return (
    <ChoroplethChart
      label="Reach by country"
      shapes={world}
      shapeKey={{ name: 'properties.name' }}
      data={reach}
      dataKey={{ region: 'country', value: 'reach' }}
      domain={[0, 100]}
      valueLabel="Reach"
      unit="%"
      height={340}
    />
  );
}
```

### Regions with No Data

A region no row names, or one whose value isn't a number, is drawn in a neutral fill, and its
accessible name, the tooltip and the data table say it has no data. The legend shows the fill
while a region has no value. `labels.empty` translates what they say.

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
  // Made-up survey replies from the states that have sent theirs in.
  const replies = [
    { state: 'WA', replies: 420 },
    { state: 'OR', replies: 260 },
    { state: 'CA', replies: 910 },
    { state: 'NV', replies: 140 },
    { state: 'ID', replies: 95 },
    { state: 'UT', replies: null },
    { state: 'AZ', replies: 310 },
  ];

  return (
    <ChoroplethChart
      label="Survey replies in the West"
      shapes={states}
      shapeKey={{ name: 'properties.name' }}
      projection="albersUsa"
      data={replies}
      dataKey={{ region: 'state', value: 'replies' }}
      valueLabel="Replies"
      labels={{ empty: 'Not in yet' }}
      height={360}
    />
  );
}
```

### Colors

`highColor` and `lowColor` take a Bulma color name, a shade of one of Bulma's six palette
colors (`primary-30`, `info-dark`), or any CSS color. The colors between the ends are mixed by the
browser with CSS `color-mix()`, so a Bulma color follows `Theme` and dark mode, and the scale's
background end is the page's own. A sequential scale given a `lowColor` runs from it to
`highColor`, rather than from the background.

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
  // Made-up days a year over 90°F.
  const codes =
    'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN ' +
    'MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA ' +
    'WV WI WY';
  const hotDays = codes
    .split(' ')
    .map((state, i) => ({ state, days: (i * 13) % 60 }));

  return (
    <ChoroplethChart
      label="Hot days by state"
      shapes={states}
      shapeKey={{ name: 'properties.name' }}
      projection="albersUsa"
      data={hotDays}
      dataKey={{ region: 'state', value: 'days' }}
      lowColor="warning"
      highColor="danger"
      valueLabel="Days over 90°F"
      height={360}
    />
  );
}
```

### Legend

The legend is a strip of the scale's colors with the values at its ends, and its middle on a
diverging scale, and a swatch of the neutral fill while a region has no value. `valueLabel`
titles it and heads the value in the tooltip. It sits below the map; `legendPosition="top"` moves
it above, and `hasLegend={false}` leaves it off.

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples.
  const [world, setWorld] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/world.json')
      .then(response => response.json())
      .then(setWorld);
  }, []);
  // Made-up orders shipped to each country.
  const orders = [
    { country: 'FRA', orders: 1200 },
    { country: 'DEU', orders: 1850 },
    { country: 'ESP', orders: 640 },
    { country: 'ITA', orders: 910 },
    { country: 'POL', orders: 380 },
    { country: 'SWE', orders: 290 },
    { country: 'NOR', orders: 160 },
    { country: 'GBR', orders: 1410 },
  ];

  return (
    <ChoroplethChart
      label="Orders by country"
      shapes={world}
      shapeKey={{ name: 'properties.name' }}
      data={orders}
      dataKey={{ region: 'country', value: 'orders' }}
      valueLabel="Orders"
      legendPosition="top"
      height={340}
    />
  );
}
```

### Flat Shapes

`projection="identity"` draws coordinates that are already flat, with y running up, as projected
map data has them. It also draws regions you lay out yourself, such as a town's made-up districts
here, which need no file to fetch.

```tsx live
function example() {
  // Each district is a box, from its corner at x, y, w wide and h tall.
  const district = (
    name: string,
    x: number,
    y: number,
    w: number,
    h: number
  ) => ({
    type: 'Feature',
    id: name,
    geometry: {
      type: 'Polygon',
      coordinates: [
        [
          [x, y],
          [x, y + h],
          [x + w, y + h],
          [x + w, y],
          [x, y],
        ],
      ],
    },
  });
  const town = {
    type: 'FeatureCollection',
    features: [
      district('Harbor', 0, 0, 3, 2),
      district('Old Town', 3, 0, 2, 2),
      district('Hillside', 0, 2, 2, 2),
      district('Market', 2, 2, 3, 1),
      district('Parkview', 2, 3, 3, 1),
    ],
  };
  // Made-up calls to the town's help line this month.
  const calls = [
    { district: 'Harbor', calls: 42 },
    { district: 'Old Town', calls: 87 },
    { district: 'Hillside', calls: 15 },
    { district: 'Market', calls: 64 },
    { district: 'Parkview', calls: 29 },
  ];

  return (
    <ChoroplethChart
      label="Help line calls by district"
      shapes={town}
      projection="identity"
      data={calls}
      dataKey={{ region: 'district', value: 'calls' }}
      regionLabel="District"
      valueLabel="Calls"
      showTable
      height={260}
    />
  );
}
```

### Formatting Values

Values are written as [`useNumberFormat`](../helpers/localeprovider.md) writes a number, in the
`LocaleProvider`'s locale. `valueFormatter` writes them your way instead, in the tooltip, the
legend, the data table and the regions' accessible names, and `unit` is written after each one.
Names are written as the shapes and the data have them.

```tsx live
function example() {
  // Your app serves its own shapes. This site serves these, Natural
  // Earth's public-domain outlines, for its examples.
  const [world, setWorld] = useState({ features: [] });
  useEffect(() => {
    fetch('/geo/world.json')
      .then(response => response.json())
      .then(setWorld);
  }, []);

  return (
    <LocaleProvider locale="de-DE">
      <ChoroplethChart
        label="Umsatz nach Land"
        shapes={world}
        data={[
          { land: 'DEU', umsatz: 1250.5 },
          { land: 'AUT', umsatz: 480.25 },
          { land: 'CHE', umsatz: 620.75 },
          { land: 'FRA', umsatz: 310 },
        ]}
        dataKey={{ region: 'land', value: 'umsatz' }}
        regionLabel="Land"
        valueLabel="Umsatz"
        unit=" €"
        labels={{ empty: 'Keine Daten' }}
        height={300}
      />
    </LocaleProvider>
  );
}
```

### Size

The chart fills its container's width, and the map is as tall as its shape needs at that
width, so the legend sits right under it. `height` is the most it's allowed to be, 300 pixels
unless you set it, and a map that would be taller narrows to keep its proportions, centered.
That makes `height` a cap here, where the other charts take it as their fixed size, since a
map's height follows its width. `width` takes pixels or a percentage of the container. The map
is drawn on the server as well as in the browser, so the HTML holds it from the start.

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

  return (
    <ChoroplethChart
      label="Three states"
      shapes={states}
      projection="albersUsa"
      data={[
        { state: 'OH', value: 3 },
        { state: 'IA', value: 1 },
        { state: 'TX', value: 2 },
      ]}
      dataKey={{ region: 'state', value: 'value' }}
      width={320}
      height={200}
    />
  );
}
```

---

## Shapes and GeoJSON

- **Where shapes come from.** Any GeoJSON `FeatureCollection` of polygons works, in longitude and
  latitude: outlines from a government's mapping agency, [Natural Earth](https://www.naturalearthdata.com)
  (public domain, at several levels of detail), or your own. A smaller file draws faster and
  costs readers less to load, so simplify a large one first, for example with
  [mapshaper](https://mapshaper.org).
- **Part of a map.** The map is fitted to the shapes you pass, so to show one part of the world,
  such as a continent, pass only its shapes.
- **TopoJSON.** A TopoJSON file, such as `us-atlas` or `world-atlas`, becomes GeoJSON with
  `topojson-client`'s `feature(topology, topology.objects.states)`. Convert it once, when it
  loads, rather than in each render: the chart lays the map out again when its shapes change.
- **Winding.** GeoJSON files wind their outlines one of two ways: RFC 7946's, or the one d3-geo
  reads. The chart takes either, by turning round any outline that comes out bigger than half
  the earth, which no region of a map colored by value is.
- **Ids and names.** A shape's region is its `id` unless `shapeKey.region` names another key, and
  its name is its region unless `shapeKey.name` names one. Shapes that share a region are drawn
  as one region, such as a state's islands drawn as shapes of their own. A shape with no region
  is drawn as part of the map in the neutral fill, and isn't one of its regions.
- **Types.** `GeoFeatureCollection`, `GeoFeature` and `GeoGeometry` are the package's own, and
  loose on purpose, so a fetched file, a JSON import and the `geojson` package's types all fit
  `shapes` with nothing more to install.

---

## Theming

The regions are parted by `--bulma-chart-stroke-color`, a region with no value is filled with
`--bulma-chart-grid-color`, and the ring around the region under the pointer or the keyboard is
drawn in `--bulma-chart-label-color` with a line of `--bulma-chart-stroke-color` inside it. The
scale fades to `--bulma-scheme-main`, the page's own background. The
[BarChart's Theming section](./barchart.md#theming) lists the other variables the charts draw
with.

```css
:root {
  --bulma-chart-stroke-color: var(--bulma-scheme-main); /* between regions */
  --bulma-chart-grid-color: var(--bulma-border); /* regions with no value */
  --bulma-chart-label-color: var(--bulma-text-strong); /* the ring */
}
```

---

## Accessibility

- The chart is a `<figure>` named by `label`, which also captions the data table. The map's
  `<svg>` is a group with the same name and `description`, through `aria-labelledby` and
  `aria-describedby`.
- Each region is an image named by its name and its value, such as "Ohio: 12", or "Utah: No
  data" for a region with no value, so a screen reader reads each region as it reaches it.
- A data table of the regions renders beside the drawing, visually hidden with Bulma's
  `is-sr-only`, so a screen reader can read every value at once
  ([WAI: complex images](https://www.w3.org/WAI/tutorials/images/complex/)). It lists the regions
  in the order the data names them, then the ones on the map it leaves out, and a row whose region
  isn't on the map as well. `showTable` puts it on screen, in Bulma's `table-container`, which
  scrolls a table wider than the chart sideways inside itself.
- The map is one tab stop: its first region the first time Tab reaches it, and the region the
  keyboard was last on after that. The arrow keys move focus to the next region or the one
  before, in the data table's order, and stop at its ends; Home and End go to the first and the
  last. The focused region is ringed, in two colors, dark and light in either color mode, so the
  ring shows on any fill, and the tooltip, beside the middle of its largest shape, shows its name
  and value. Escape hides the tooltip, wherever focus is, until the pointer or the keyboard
  reaches another region. An Escape with no tooltip to hide goes on to what's around the chart,
  such as a `Modal`, and one a control on the page has already used leaves the tooltip be. A
  click that focuses a region leaves the ring off until a key moves it. The pointer rings the
  region under it too, and the focused region keeps its ring, so the focus stays in sight. The
  tooltip follows the pointer while it's on a region, the arrow keys then go on from that region,
  and the tooltip goes back to the focused region when the pointer leaves the map.
- The legend is a key to the colors, so it's `aria-hidden`; a screen reader reads each value
  from the regions' names and the data table instead.
- Values are told by color alone in the drawing, so the tooltip, the regions' names and the data
  table give each one. A region with no value has a fill of its own, not a color on the scale,
  so it isn't mistaken for a low value.
- Browsers leave an `<svg>` in its own colors in forced colors mode, so the regions keep the
  scale's colors there too, and the tooltip and the data table read as they do elsewhere.

---

## Related Components

- [`Heatmap`](./heatmap.md): A grid of cells colored by value, on the same color scale.
- [`Table`](../elements/table.md): The Bulma table the chart's data table is drawn with.
- [`LocaleProvider`](../helpers/localeprovider.md): The locale the chart writes its numbers in.
- [Helper Props](../helpers/usebulmaclasses.md): Bulma helper props for spacing, color, etc.

---

## Additional Resources

- [Charts guide](../../guides/library/charts/index.md)
- In the gallery, Census and Demographics: [Share over 65 by Region](../../guides/library/charts/gallery/census-demographics.md#share-over-65-by-region)
- In the gallery, Health: [Vaccine Uptake by District](../../guides/library/charts/gallery/health.md#vaccine-uptake-by-district)
- In the gallery, Logistics: [Late Deliveries by Zone](../../guides/library/charts/gallery/logistics.md#late-deliveries-by-zone)
- In the gallery, Retail: [Sales Across the Shop Floor](../../guides/library/charts/gallery/retail.md#sales-across-the-shop-floor)
- [d3-geo](https://d3js.org/d3-geo), which lays the map flat
- [Natural Earth](https://www.naturalearthdata.com), the public-domain outlines the examples use
- [Storybook: ChoroplethChart Stories](https://bestax.io/storybook/?path=/docs/charts-choroplethchart--docs)

---

## Props

<!-- bestax:generated props -->

| Prop             | Type                                                                                                       | Default                                                      | Description                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `shapes`         | `{ type?: string; features: readonly GeoFeature[] }`                                                       | —                                                            | **Required.** The map's shapes, as a GeoJSON `FeatureCollection` your app loads itself, such as a file of state or country outlines: the package ships no geography. Each feature's `geometry` is its outline, in longitude and latitude unless `projection` is `identity`, and `shapeKey` names the keys that hold its region and its name. A TopoJSON file becomes one with `topojson-client`'s `feature()`. The chart lays the map out again when the `features` array changes, so keep the same one from render to render, in state or memoized, rather than building it in the render.                                                            |
| `data`           | `readonly ChartRow[]`                                                                                      | —                                                            | **Required.** The values to color the regions by: a row per region, with the keys `dataKey` names for its region and its value. A region no row names, or whose row's value isn't a number, is drawn in a neutral fill and called empty in the tooltip and the data table. When two rows name the same region, the first is used, and a row whose region no shape has is still listed in the data table.                                                                                                                                                                                                                                               |
| `dataKey`        | `{ region: string; value: string }`                                                                        | —                                                            | **Required.** The keys of each row that hold its region and its value. A key with dots or brackets, such as `stats.people`, reads a nested value, as Recharts does, unless a row has that key itself.                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `shapeKey`       | `{ region?: string; name?: string }`                                                                       | —                                                            | The keys of each shape that hold its region, matched against the rows of `data`, and its name. Without one, a shape's region is its `id`, and it's named by it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `projection`     | `'equalEarth'` \| `'naturalEarth'` \| `'mercator'` \| `'equirectangular'` \| `'albersUsa'` \| `'identity'` | `'equalEarth'`                                               | How the round earth is laid flat. `equalEarth` keeps each region's area true, which a map colored by value wants, and `naturalEarth` and `equirectangular` are other world maps. `mercator` keeps shapes true at the cost of area, which grows toward the poles. These four are centered on the middle of the shapes' longitudes. `albersUsa` is the United States, with Alaska and Hawaii set in below, and draws nothing outside them. `identity` draws coordinates that are already flat, such as projected map data or regions you lay out yourself, with y running up. Whichever it is, the map is fitted to the chart and keeps its proportions. |
| `colorScale`     | `'sequential'` \| `'diverging'`                                                                            | `'sequential'`                                               | How the colors run. `sequential` runs from a faint tint of `highColor` at the scale's low end to `highColor` at its high end, for values that run one way, such as populations. `diverging` runs from `lowColor` at the low end, through the page's background at its middle, to `highColor` at the high end, for values on either side of a middle, such as a change from last year.                                                                                                                                                                                                                                                                  |
| `highColor`      | `ChartColor`                                                                                               | `'primary' on a sequential scale, 'info' on a diverging one` | The color of the scale's high end: a Bulma name, which follows `Theme` and dark mode, or a CSS color. The colors between are mixed from it by the browser with `color-mix()`, which takes a color and not a `url()` pattern.                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `lowColor`       | `ChartColor`                                                                                               | `'danger' on a diverging scale`                              | The color of the scale's low end, a Bulma name or a CSS color, as `highColor` takes. A sequential scale runs from this color, rather than from a tint of `highColor`, when it's given.                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `domain`         | `[number, number]` \| `[number, number, number]`                                                           | —                                                            | The values at the scale's ends: `[low, high]`, or `[low, middle, high]` on a diverging scale, whose middle is otherwise halfway between. A value past an end takes that end's color. Without one, a sequential scale spans the lowest value the map draws to the highest, and a diverging one is centered on zero and reaches the value farthest from it. A row whose region isn't on the map, such as a country's total beside its states, doesn't stretch the scale.                                                                                                                                                                                 |
| `hasLegend`      | `boolean`                                                                                                  | `true`                                                       | Shows a legend of the color scale: a strip of its colors with the values at its ends (and its middle, on a diverging scale), and a swatch of the neutral fill when a region has no value. A map with no values and no `domain` has no strip, since it has no span to show. The legend is a key to the colors, so screen readers skip it and read each value from the data table.                                                                                                                                                                                                                                                                       |
| `legendPosition` | `'top'` \| `'bottom'`                                                                                      | `'bottom'`                                                   | Where the legend sits.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `regionLabel`    | `string`                                                                                                   | —                                                            | What the regions are, such as "State". It heads the data table's first column, which uses `dataKey.region` without one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `valueLabel`     | `string`                                                                                                   | —                                                            | What the values are, such as "Population". It titles the legend, and heads the value in the tooltip and the data table, which use `dataKey.value` without one.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `labels`         | `{ empty?: string }`                                                                                       | —                                                            | The text the chart writes itself, in the tooltip, the table, the legend and the regions' names, to translate.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `valueFormatter` | `ChartValueFormatter`                                                                                      | —                                                            | Writes each value in the tooltip, the legend, the data table and the regions' accessible names. Without one, values are written as `useNumberFormat` writes a number, in the `LocaleProvider`'s locale.                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `hasTooltip`     | `boolean`                                                                                                  | `true`                                                       | Shows a tooltip with the region's name and value under the pointer, or on the region the keyboard is on. It stays inside the map, and wraps its lines on a narrow one, but a map shorter than the tooltip, such as a strip a few pixels tall, has it start at the map's top and run past its bottom.                                                                                                                                                                                                                                                                                                                                                   |
| `width`          | `ChartSize`                                                                                                | `'100%'`                                                     | The chart's width, in pixels or as a percentage of its container. The map is as wide as this, and as tall as its shape needs at that width, up to `height`. It's drawn on the server as well as in the browser.                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `height`         | `number`                                                                                                   | `300`                                                        | The most the map is tall, in pixels. Unlike the other charts' `height`, which is the chart's fixed size, this is a cap: the map is as tall as its shape needs at the chart's width, so the legend sits right under it, and past this height it narrows to keep its proportions, centered. Since a map's height follows its width, it takes no percentage.                                                                                                                                                                                                                                                                                              |
| `className`      | `string`                                                                                                   | —                                                            | Additional CSS classes to apply.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `label`          | `string`                                                                                                   | —                                                            | **Required.** What the chart shows, such as "Monthly sales". It names the chart for assistive tech, and captions its data table. Shown above the chart with `showLabel`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `description`    | `string`                                                                                                   | —                                                            | A sentence or two on what the chart says, such as the trend it shows. A screen reader reads it with the chart's name. Not shown on screen.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `showLabel`      | `boolean`                                                                                                  | `false`                                                      | Shows `label` above the chart as its caption.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `showTable`      | `boolean`                                                                                                  | `false`                                                      | Shows the chart's data table below it. The table is always there for screen readers, which read the numbers from it; this puts it on screen as well, in Bulma's `table-container`, which scrolls a table wider than the chart sideways inside itself. In a flex layout, such as a Bulma `Column`, the flex item around the chart needs `min-width: 0` for that, or it grows to the table's width.                                                                                                                                                                                                                                                      |
| `unit`           | `string`                                                                                                   | —                                                            | Written after every value, such as `%` or ` kg`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `ref`            | `React.Ref<HTMLElement>`                                                                                   | —                                                            | Ref forwarded to the root `<figure>`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `...`            | All standard HTML attributes and Bulma helper props                                                        | —                                                            | See [Helper Props](../helpers/usebulmaclasses.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |

**Types:**

- `ChartColor`: [Bulma color](../helpers/valid-values.md) | `` `${(typeof paletteColors)[number]}-${(typeof validColorShades)[number]}` `` | `(string & {})` — A color for a series, a slice or a mark. A Bulma color name such as `primary` or `grey-light`, a shade of one of Bulma's six palette colors such as `primary-60` or `info-dark`, or any CSS color, such as `#3e8ed0`, `var(--brand)` or `url(#stripes)` for a pattern the chart's children define. A Bulma name draws with Bulma's own CSS variable, so it follows `Theme` and dark mode.
- `ChartRow`: `Record<string, any>` — One row of a chart's `data`: an object whose keys the chart's `dataKey` and series name.
- `ChartSize`: `number` | `` `${number}%` `` — A chart's width or height: pixels, or a percentage of its container.
- `ChartValueFormatter`: `(value: number) => string` — Writes a value for the axes, the tooltip, the labels and the data table.
- `GeoFeature`: A GeoJSON feature: one shape on a map, with its outline and its properties. Its fields:
  - `type`: `string` — `Feature`, as GeoJSON has it.
  - `id`: `string` | `number` — The shape's id, which a map chart matches against its data by default.
  - `properties`: `Record<string, any>` | `null` — What the shape carries besides its outline, such as its name or a code.
  - `geometry`: `{ type: string; coordinates?: unknown; geometries?: unknown }` | `null` — **Required.** The shape's outline, or `null` for a shape with none.

<!-- /bestax:generated props -->
