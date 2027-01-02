---
title: Retail
sidebar_label: Retail
sidebar_position: 19
description: A season's sell-through, weeks of stock left, where returns end up, sales by category, what people buy together, visitors and sales by the hour, and a shop floor as a map.
---

# Retail

Charts for a buyer's stock review, a head office report or a store manager's morning: what's about
to run out and what comes back, what sells and what it sells with, and when people come in and what
they walk past. The shops here sell things for the home, and they're made up, along with every
number on the page.

---

## The Stockroom

### A Season's Sell-Through

The share of the summer range sold by the end of each week, against the plan it was bought on. What
matters is the last week, since whatever's left then goes out at a loss, so the question all season
is whether the line will get there. By week 8 it was well behind, and the two markdowns are what
caught it up. `referenceLines` marks the week each one started.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const plan = [4, 10, 17, 25, 33, 41, 49, 57, 64, 71, 77, 82, 86, 90, 93, 95];
  const sold = [3, 7, 12, 17, 22, 27, 31, 35, 44, 52, 58, 63, 73, 82, 89, 94];

  return (
    <LineChart
      label="Share of the summer range sold, by week"
      data={plan.map((share, i) => ({
        week: i + 1,
        plan: share / 100,
        sold: sold[i] / 100,
      }))}
      dataKey="week"
      series={[
        { name: 'sold', label: 'Sold', color: 'link' },
        {
          name: 'plan',
          label: 'Plan (dashed)',
          color: 'grey',
          strokeDasharray: '6 4',
        },
      ]}
      referenceLines={[
        { x: 9, label: '20% off', labelPosition: 'insideBottomRight' },
        { x: 13, label: '40% off', labelPosition: 'insideBottomRight' },
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{
        type: 'number',
        domain: [1, 16],
        ticks: [1, 5, 9, 13, 16],
      }}
      yAxisProps={{ domain: [0, 1], width: 45 }}
      xAxisLabel="Week"
      hasDots={false}
      hasLegend
    />
  );
}
```

### Weeks of Stock Left

How long each line would last if it kept selling at last month's rate. The shaded band is where the
buyers want every line to be, from four weeks to eight, so the chart sorts itself into work to do:
the lines under it need an order placed today, and the ones past it are money sitting on a shelf.
Each bar is one of three series with the other two left out of its row, so the color says which side
of the band a line is on and the legend can show one group at a time. The band is a Recharts
`ReferenceArea`, imported from `recharts` and passed as the chart's child.

```tsx live
import { ReferenceArea } from 'recharts';

function example() {
  const stock: [string, number][] = [
    ['Frames', 13.5],
    ['Mirrors', 11],
    ['Rugs', 9.5],
    ['Lamps', 7.5],
    ['Bedding', 6.5],
    ['Cookware', 5.5],
    ['Tableware', 5],
    ['Towels', 4.5],
    ['Gadgets', 2.5],
    ['Candles', 1.5],
  ];

  return (
    <BarChart
      label="Weeks of stock left at last month's rate of sale"
      orientation="vertical"
      grid="vertical"
      type="stacked"
      data={stock.map(([line, weeks]) => ({
        line,
        [weeks < 4 ? 'short' : weeks > 8 ? 'over' : 'right']: weeks,
      }))}
      dataKey="line"
      series={[
        { name: 'short', label: 'Order now', color: 'danger' },
        { name: 'right', label: 'About right', color: 'success' },
        { name: 'over', label: 'Too much', color: 'warning' },
      ]}
      unit=" wk"
      xAxisProps={{ domain: [0, 16], ticks: [0, 4, 8, 12, 16] }}
      yAxisProps={{ width: 80 }}
      showLabels
      hasLegend
      height={400}
    >
      <ReferenceArea
        x1={4}
        x2={8}
        fill="var(--bulma-text)"
        fillOpacity={0.12}
      />
    </BarChart>
  );
}
```

### Where Returns End Up

A thousand returns from last quarter, from the reason the customer gave to what the shop did with
the item. A Sankey shows both splits at once and, in the widths between them, which reason leads
where. Most returns go straight back on the shelf. Nearly everything written off got broken on the
way to the customer, so better packing would save more than a stricter returns policy.

```tsx live
function example() {
  const nodes = [
    { name: 'Changed my mind', color: 'link' as const },
    { name: 'Wrong size', color: 'info' as const },
    { name: 'Arrived broken', color: 'danger' as const },
    { name: 'Not as pictured', color: 'warning' as const },
    { name: 'Back on the shelf', color: 'success' as const },
    { name: 'Sold as seconds', color: 'grey' as const },
    { name: 'Written off', color: 'grey-dark' as const },
  ];
  const at = (name: string) => nodes.findIndex(node => node.name === name);
  const flows: [string, string, number][] = [
    ['Changed my mind', 'Back on the shelf', 370],
    ['Changed my mind', 'Sold as seconds', 50],
    ['Wrong size', 'Back on the shelf', 225],
    ['Wrong size', 'Sold as seconds', 35],
    ['Arrived broken', 'Sold as seconds', 40],
    ['Arrived broken', 'Written off', 150],
    ['Not as pictured', 'Back on the shelf', 85],
    ['Not as pictured', 'Sold as seconds', 30],
    ['Not as pictured', 'Written off', 15],
  ];

  return (
    <Sankey
      label="A thousand returns, by reason and by what became of them"
      data={{
        nodes,
        links: flows.map(([from, to, value]) => ({
          source: at(from),
          target: at(to),
          value,
        })),
      }}
      labels={{ source: 'Reason', target: 'What happened', value: 'Returns' }}
      nodePadding={24}
      height={360}
    />
  );
}
```

---

## What Sells

### Sales by Category

Last quarter's sales in every shop, each line a tile as big as what it sold. A treemap holds a long
list of lines in the room a pie would give to a few, and the eye goes to the big ones: cookware and
bedding sit in different departments and bring in about the same. A line takes its department's
color, and the tags above the chart name the departments with their totals, since a tile only has
room for its own.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  });
  const departments = [
    {
      name: 'Kitchen',
      color: 'link' as const,
      children: [
        { name: 'Cookware', value: 412000 },
        { name: 'Tableware', value: 356000 },
        { name: 'Gadgets', value: 168000 },
        { name: 'Storage', value: 121000 },
      ],
    },
    {
      name: 'Bedroom and bath',
      color: 'primary' as const,
      children: [
        { name: 'Bedding', value: 388000 },
        { name: 'Towels', value: 174000 },
        { name: 'Mirrors', value: 126000 },
      ],
    },
    {
      name: 'Living room',
      color: 'warning' as const,
      children: [
        { name: 'Cushions', value: 214000 },
        { name: 'Rugs', value: 204000 },
        { name: 'Lamps', value: 187000 },
        { name: 'Candles', value: 143000 },
        { name: 'Frames', value: 118000 },
      ],
    },
    {
      name: 'Garden',
      color: 'success' as const,
      children: [
        { name: 'Chairs', value: 146000 },
        { name: 'Pots', value: 132000 },
        { name: 'Tools', value: 61000 },
      ],
    },
  ];
  const total = (lines: { value: number }[]) =>
    lines.reduce((sum, line) => sum + line.value, 0);

  return (
    <>
      <Tags>
        {departments.map(({ name, color, children }) => (
          <Tag key={name} color={color}>
            {name}, {dollars.format(total(children))}
          </Tag>
        ))}
      </Tags>
      <Treemap
        label="Sales by department and line, last quarter"
        data={departments}
        valueFormatter={value => dollars.format(value)}
        labels={{ name: 'Line', value: 'Sales', share: 'Of all sales' }}
        height={340}
      />
    </>
  );
}
```

### Bought Together

How often two lines turn up in the same basket, against how often they would if people picked at
random. At 1× the two have nothing to do with each other, so the scale splits there: blue pairs go
together and red ones keep apart. Cookware and gadgets are the strongest pair, which is a reason to
shelve them side by side, and bedding goes with cushions but hardly ever with anything from the
kitchen. Every pair is written once in the data and drawn on both sides of the diagonal, so a line's
whole row can be read across.

```tsx live
function example() {
  const lines = [
    'Cookware',
    'Gadgets',
    'Tableware',
    'Candles',
    'Cushions',
    'Bedding',
  ];
  const pairs: [string, string, number][] = [
    ['Cookware', 'Gadgets', 2.8],
    ['Cookware', 'Tableware', 1.9],
    ['Cookware', 'Candles', 0.7],
    ['Cookware', 'Cushions', 0.5],
    ['Cookware', 'Bedding', 0.4],
    ['Gadgets', 'Tableware', 1.6],
    ['Gadgets', 'Candles', 0.8],
    ['Gadgets', 'Cushions', 0.6],
    ['Gadgets', 'Bedding', 0.5],
    ['Tableware', 'Candles', 2.1],
    ['Tableware', 'Cushions', 0.9],
    ['Tableware', 'Bedding', 0.6],
    ['Candles', 'Cushions', 1.7],
    ['Candles', 'Bedding', 1.1],
    ['Cushions', 'Bedding', 2.4],
  ];

  return (
    <Heatmap
      label="How often two lines are bought together, against chance"
      data={pairs.flatMap(([a, b, lift]) => [
        { a, b, lift },
        { a: b, b: a, lift },
      ])}
      dataKey={{ x: 'a', y: 'b', value: 'lift' }}
      xCategories={lines}
      yCategories={lines}
      colorScale="diverging"
      domain={[0, 1, 3]}
      valueLabel="Against chance"
      valueFormatter={value => `${value.toFixed(1)}×`}
      xAxisLabel="Line"
      yAxisLabel="Bought with"
      labels={{ empty: 'Same line' }}
      showLabels
      height={380}
    />
  );
}
```

---

## The Shop

### Visitors and Sales by Hour

One Saturday in one shop, with the people who came in on top and the share of them who bought
something below. The shop is busiest at one, and that's when the smallest share buys: twice as many
people come in as at eleven, and almost the same number reach the till. A queue at lunch is a good
guess. The two measures don't belong on one axis, so each gets a chart of its own, and the two share
a `syncId`, which Recharts takes through `chartProps`. Point at an hour in one and the other shows
the same hour.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const hours = [
    { hour: '9 am', visitors: 42, bought: 13 },
    { hour: '10 am', visitors: 68, bought: 22 },
    { hour: '11 am', visitors: 95, bought: 31 },
    { hour: '12 pm', visitors: 164, bought: 34 },
    { hour: '1 pm', visitors: 188, bought: 32 },
    { hour: '2 pm', visitors: 121, bought: 30 },
    { hour: '3 pm', visitors: 104, bought: 30 },
    { hour: '4 pm', visitors: 118, bought: 35 },
    { hour: '5 pm', visitors: 150, bought: 36 },
    { hour: '6 pm', visitors: 131, bought: 34 },
    { hour: '7 pm', visitors: 72, bought: 21 },
  ].map(row => ({ ...row, share: row.bought / row.visitors }));

  return (
    <>
      <BarChart
        label="Visitors by hour"
        showLabel
        data={hours}
        dataKey="hour"
        series={[{ name: 'visitors', label: 'Visitors', color: 'link' }]}
        yAxisProps={{ width: 45 }}
        chartProps={{ syncId: 'saturday' }}
        height={200}
      />
      <LineChart
        label="Share of visitors who bought something"
        showLabel
        data={hours}
        dataKey="hour"
        series={[{ name: 'share', label: 'Bought', color: 'success' }]}
        valueFormatter={value => percent.format(value)}
        yAxisProps={{ width: 45, domain: [0, 0.4], ticks: [0, 0.2, 0.4] }}
        chartProps={{ syncId: 'saturday' }}
        height={200}
      />
    </>
  );
}
```

### Sales Across the Shop Floor

Last month's sales per square meter on each fixture, drawn on a plan of the shop. A list of fixtures
would rank them, and the plan shows why they rank that way: the door is at the bottom, between the
window display and the tills, the first row sells best, the second sells less, and the back wall
sells least of all. That's floor space to use better. The plan is a few rectangles in meters, and
[`projection="identity"`](../../../../api/charts/choroplethchart.md#flat-shapes) draws them as they
are. The tills sell nothing of their own, so they have no row in the data, and `labels` says what
they are. The list under the plan names every fixture, row by row from the back of the shop and left
to right. Hover one on the plan, or tab to it and use the arrow keys, for its sales.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  // Each fixture's corners in meters, from the front left of the shop, and
  // what it sold per square meter.
  const fixtures = [
    { name: 'Window display', box: [0, 0, 12, 2], sales: 410 },
    { name: 'Tills', box: [19, 0, 31, 2] },
    { name: 'Candles', box: [1.25, 3.5, 5.75, 7], sales: 455 },
    { name: 'Tableware', box: [7.25, 3.5, 11.75, 7], sales: 520 },
    { name: 'Gadgets', box: [13.25, 3.5, 17.75, 7], sales: 585 },
    { name: 'Cushions', box: [19.25, 3.5, 23.75, 7], sales: 505 },
    { name: 'Frames', box: [25.25, 3.5, 29.75, 7], sales: 390 },
    { name: 'Storage', box: [1.25, 8.5, 5.75, 12], sales: 165 },
    { name: 'Cookware', box: [7.25, 8.5, 11.75, 12], sales: 310 },
    { name: 'Bedding', box: [13.25, 8.5, 17.75, 12], sales: 335 },
    { name: 'Lamps', box: [19.25, 8.5, 23.75, 12], sales: 240 },
    { name: 'Rugs', box: [25.25, 8.5, 29.75, 12], sales: 150 },
    { name: 'Towels', box: [0, 13.5, 15.25, 15], sales: 120 },
    { name: 'Garden pots', box: [15.75, 13.5, 31, 15], sales: 95 },
  ];
  // Held in state so they're built once, since the chart lays the plan out
  // again when its shapes change.
  const [plan] = useState(() => ({
    type: 'FeatureCollection',
    features: fixtures.map(({ name, box: [left, front, right, back] }) => ({
      type: 'Feature',
      id: name,
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [left, front],
            [left, back],
            [right, back],
            [right, front],
            [left, front],
          ],
        ],
      },
    })),
  }));

  // The plan's rows from the top down, by where each one starts.
  const rows = [
    { label: 'Back wall', front: 13.5 },
    { label: 'Second row', front: 8.5 },
    { label: 'First row', front: 3.5 },
    { label: 'Beside the door', front: 0 },
  ];

  return (
    <>
      <ChoroplethChart
        label="Sales per square meter by fixture, last month"
        description="The door is at the front, in the middle. Sales are highest just inside it and lowest along the back wall."
        shapes={plan}
        projection="identity"
        data={fixtures.filter(fixture => fixture.sales)}
        dataKey={{ region: 'name', value: 'sales' }}
        highColor="success"
        domain={[0, 600]}
        valueFormatter={value => dollars.format(value)}
        regionLabel="Fixture"
        valueLabel="Per square meter"
        labels={{ empty: 'Tills' }}
        height={385}
      />
      <DescriptionList aria-label="Fixtures, left to right" textSize="7" mt="4">
        {rows.map(({ label, front }) => (
          <DescriptionList.Item
            key={label}
            label={label}
            value={fixtures
              .filter(({ box }) => box[1] === front)
              .map(({ name }) => name)
              .join(', ')}
          />
        ))}
      </DescriptionList>
    </>
  );
}
```
