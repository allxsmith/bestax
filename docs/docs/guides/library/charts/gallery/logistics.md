---
title: Logistics
sidebar_label: Logistics
sidebar_position: 15
description: Deliveries early, on time and late, late deliveries on a zone map, where the time goes in a delivery, volume by lane, van loads by weight and room, and stock against the reorder point.
---

# Logistics

Charts for a depot's morning meeting, a carrier's report or a warehouse screen: whether deliveries
turn up when they were promised, where the time and the space go, and when to order more. They
follow one made-up delivery company, its depots and its warehouse, and every place and number is
invented.

---

## Deliveries

### Early, On Time and Late

Last month's deliveries from each depot against the hour the customer was promised. Being early is
also a miss, since nobody may be home, so the bars run both ways from the middle.
`type="diverging-percent"` takes the series in order, centers the middle one on zero and stacks the
others out from it, so the bars lean the way a depot misses: Graymarch runs late, and Fennick gets
there before people expect it. The depots are sorted with the most on time at the top.

```tsx live
function example() {
  const depots = [
    { depot: 'Corvale', early: 410, onTime: 7960, late: 890 },
    { depot: 'Eastholm', early: 330, onTime: 5120, late: 760 },
    { depot: 'Aldmere', early: 240, onTime: 3980, late: 310 },
    { depot: 'Graymarch', early: 90, onTime: 2310, late: 940 },
    { depot: 'Fennick', early: 620, onTime: 1890, late: 130 },
  ];
  const onTime = (row: (typeof depots)[number]) =>
    row.onTime / (row.early + row.onTime + row.late);

  return (
    <BarChart
      label="Deliveries early, on time and late by depot, last month"
      type="diverging-percent"
      orientation="vertical"
      grid="vertical"
      data={[...depots].sort((a, b) => onTime(b) - onTime(a))}
      dataKey="depot"
      series={[
        { name: 'early', label: 'Early', color: 'info' },
        { name: 'onTime', label: 'On time', color: 'grey-light' },
        { name: 'late', label: 'Late', color: 'danger' },
      ]}
      yAxisProps={{ width: 90 }}
      hasLegend
      height={320}
    />
  );
}
```

### Late Deliveries by Zone

The share of last month's deliveries that came late in each of a depot's zones, on a map. A table
can say zone D4 is bad, and the map shows it isn't alone: the late zones sit together in the east,
so the thing to look at is that side of the map and not one zone's driver. The depot is in the
middle, in C3. The zones are hexagons the code lays out in a few lines, on a flat grid that
[`projection="identity"`](../../../../api/charts/choroplethchart.md#flat-shapes) draws as it is. For
real zones, pass your own GeoJSON outlines. Hover a zone, or tab to the map and use the arrow keys,
for its share.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  // Five rows of hexagons, from north to south, held in state so they're
  // built once, since the chart lays the map out again when its shapes change.
  const [zones] = useState(() => ({
    type: 'FeatureCollection',
    features: [3, 4, 5, 4, 3].flatMap((count, row) =>
      Array.from({ length: count }, (_, i) => {
        const x = (i - (count - 1) / 2) * Math.sqrt(3);
        const y = (2 - row) * 1.5;
        // Clockwise from the top. The outline ends on its first corner again,
        // which closes it.
        const corners = Array.from({ length: 6 }, (_, corner) => {
          const angle = Math.PI / 2 - (corner * Math.PI) / 3;
          return [x + Math.cos(angle), y + Math.sin(angle)];
        });
        return {
          type: 'Feature',
          id: `${'ABCDE'[row]}${i + 1}`,
          geometry: {
            type: 'Polygon',
            coordinates: [[...corners, corners[0]]],
          },
        };
      })
    ),
  }));
  // The share that came late in each zone, row by row, west to east.
  const late = [
    [0.07, 0.09, 0.14],
    [0.06, 0.05, 0.08, 0.19],
    [0.08, 0.04, 0.03, 0.11, 0.24],
    [0.07, 0.05, 0.13, 0.26],
    [0.09, 0.12, 0.22],
  ];

  return (
    <ChoroplethChart
      label="Share of deliveries late by zone, last month"
      description="The late zones sit together in the east, away from the depot in C3."
      shapes={zones}
      projection="identity"
      data={late.flatMap((shares, row) =>
        shares.map((share, i) => ({ zone: `${'ABCDE'[row]}${i + 1}`, share }))
      )}
      dataKey={{ region: 'zone', value: 'share' }}
      highColor="danger"
      domain={[0, 0.3]}
      valueFormatter={value => percent.format(value)}
      regionLabel="Zone"
      valueLabel="Late"
      height={360}
    />
  );
}
```

### Where the Time Goes in a Delivery

A next-day order, from the moment it's placed to the knock on the door, with the average hours each
step takes. A waterfall starts each step where the last one ended, so it reads as a timeline and the
total builds up along it. The two long bars are the ones where nobody's touching the parcel: it
waits for a picker, then sits overnight for the truck. Those two waits are more
than half of it, so they're the place to look before asking anyone to drive faster.

```tsx live
function example() {
  const steps = [
    { step: 'Waiting to be picked', hours: 5.5 },
    { step: 'Picking', hours: 0.4 },
    { step: 'Packing', hours: 0.6 },
    { step: 'Waiting for the truck', hours: 6.5 },
    { step: 'Truck to the depot', hours: 3.2 },
    { step: 'Sorting', hours: 1.3 },
    { step: 'Out on the van', hours: 3.8 },
  ];
  const total = steps.reduce((sum, { hours }) => sum + hours, 0);

  return (
    <BarChart
      label={`From order to door, ${total.toFixed(1)} hours on average`}
      showLabel
      type="waterfall"
      orientation="vertical"
      grid="none"
      data={steps}
      dataKey="step"
      series={[{ name: 'hours', label: 'Hours', color: 'link' }]}
      labels={{ total: 'Hours so far' }}
      unit=" h"
      yAxisProps={{ width: 150 }}
      chartProps={{ margin: { top: 5, right: 40, bottom: 5, left: 5 } }}
      showLabels
      height={340}
    />
  );
}
```

---

## Freight

### Volume by Lane

Pallets a week between each pair of depots, one row for where they start and one column for where
they end. A grid holds every lane at once, and what it shows best is which ones don't balance:
Corvale sends out far more than it gets back, so trucks come home empty. Compare a cell with the one
across the diagonal from it. The diagonal is blank because a depot doesn't ship to itself, and
`labels` gives those cells a name.

```tsx live
function example() {
  const depots = ['Corvale', 'Eastholm', 'Aldmere', 'Graymarch', 'Fennick'];
  // Pallets a week, a row per depot they leave, in the order above.
  const pallets = [
    [null, 420, 310, 265, 140],
    [180, null, 95, 40, 25],
    [150, 110, null, 70, 60],
    [90, 35, 65, null, 85],
    [45, 20, 55, 80, null],
  ];

  return (
    <Heatmap
      label="Pallets a week by lane"
      data={depots.flatMap((from, row) =>
        depots.map((to, column) => ({
          from,
          to,
          pallets: pallets[row][column],
        }))
      )}
      dataKey={{ x: 'to', y: 'from', value: 'pallets' }}
      yCategories={depots}
      xAxisLabel="To"
      yAxisLabel="From"
      valueLabel="Pallets a week"
      labels={{ empty: 'Same depot' }}
      xAxisProps={{ interval: 0, angle: -35, textAnchor: 'end', height: 80 }}
      yAxisProps={{ interval: 0, width: 100 }}
      showLabels
      height={360}
    />
  );
}
```

### Weight or Room

Each van that left the depot last week, placed by how much of its room and how much of its weight
limit the load used. A van is full when it reaches either one, so the points press up against two
walls rather than one. Drinks hit the weight limit with room to spare, and furniture fills the van
while it's still light. The points near the bottom left are the vans that went out half empty both
ways. Mixing the two kinds of load is how you get to the top right corner.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed loads the same vans
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(9);
  // How full a van's room is, and how much weight comes with each part of it.
  const kinds = [
    { name: 'Drinks', color: 'link', shape: 'circle', heavy: 1.9 },
    { name: 'Parcels', color: 'success', shape: 'square', heavy: 0.8 },
    { name: 'Furniture', color: 'warning', shape: 'triangle', heavy: 0.4 },
  ] as const;

  return (
    <ScatterChart
      label="Van loads by room and weight, last week"
      dataKey={{ x: 'room', y: 'weight' }}
      nameKey="van"
      series={kinds.map(({ name, color, shape, heavy }) => ({
        name,
        color,
        shape,
        data: Array.from({ length: 24 }, (_, i) => {
          const perRoom = heavy * (0.85 + random() * 0.3);
          // Most vans leave close to whichever limit they meet first.
          const filled = 1 - random() ** 2 * 0.6;
          const room = filled * Math.min(1, 1 / perRoom);
          return {
            van: `${name} run ${i + 1}`,
            room: Math.round(room * 100),
            weight: Math.round(room * perRoom * 100),
          };
        }),
      }))}
      referenceLines={[
        { x: 100, label: 'No room', labelPosition: 'insideBottomRight' },
        { y: 100, label: 'Weight limit', labelPosition: 'insideBottomLeft' },
      ]}
      xAxisLabel="Room used"
      yAxisLabel="Weight used"
      xUnit="%"
      unit="%"
      xAxisProps={{ domain: [0, 110], ticks: [0, 25, 50, 75, 100] }}
      yAxisProps={{ domain: [0, 110], ticks: [0, 25, 50, 75, 100], width: 70 }}
      scatterProps={{ fillOpacity: 0.7 }}
      hasLegend
      height={400}
    />
  );
}
```

---

## The Warehouse

### Stock Against the Reorder Point

A season of one item on the shelf, day by day, with the deliveries that fill it back up. Stock holds
between one count and the next, so its edge is drawn in steps rather than as a slope, and the
deliveries are bars on the same axis, since both are counted in boxes. Two broken lines are the
levels to watch. When the stock falls to the dashed one, the reorder point, the warehouse orders
more, which takes a week to arrive. The dotted one is the safety stock, which it hopes never to dip
into. It does once, when a delivery comes in days late.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed sells the same boxes
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(14);
  const dateOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const reorderAt = 240;
  const safety = 80;

  let stock = 560;
  let arrives = -1; // the day the order on its way turns up
  let orders = 0;
  const days = Array.from({ length: 91 }, (_, day) => {
    const received = day === arrives ? 480 : 0;
    if (received) arrives = -1;
    stock = Math.max(0, stock + received - Math.round(12 + random() * 16));
    if (stock <= reorderAt && arrives < day) {
      orders += 1;
      // The second order comes in four days late.
      arrives = day + (orders === 2 ? 11 : 7);
    }
    return {
      date: dateOf.format(Date.UTC(2025, 8, 1 + day)),
      stock,
      received: received || null,
      reorderAt,
      safety,
    };
  });

  return (
    <ComposedChart
      label="Boxes in stock and received, September to November"
      data={days}
      dataKey="date"
      series={[
        {
          name: 'stock',
          label: 'In stock',
          type: 'area',
          curveType: 'stepAfter',
          color: 'link',
        },
        { name: 'received', label: 'Received', type: 'bar', color: 'success' },
        {
          name: 'reorderAt',
          label: 'Reorder point',
          color: 'warning',
          strokeDasharray: '6 4',
        },
        {
          name: 'safety',
          label: 'Safety stock',
          color: 'danger',
          strokeDasharray: '2 4',
        },
      ]}
      hasDots={false}
      unit=" boxes"
      yAxisProps={{ width: 90 }}
      barProps={{ barSize: 6 }}
      hasLegend
      height={340}
    />
  );
}
```
