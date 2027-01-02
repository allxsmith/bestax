---
title: Manufacturing and Quality
sidebar_label: Manufacturing
sidebar_position: 16
description: A day's orders on a Gantt chart, where a line loses its time, a line's effectiveness, tool wear against a tolerance, where defects land on a panel and what scrap costs by step.
---

# Manufacturing and Quality

Charts for a shop floor screen, a shift report or a quality review: what each machine is doing,
where the hours go, and where the faults come from. The factory, its orders and its figures are made
up. Statistics has two more charts a quality team uses, a [control
chart](./statistics-estimates.md#control-chart) and a [Pareto
chart](./statistics-estimates.md#pareto-chart) of defects by cause.

---

## The Line

### A Day's Orders

Each order's way through the shop in a day, a bar for every step from when it starts to when it
ends. This is a Gantt chart, and a bar chart draws one when a value is a pair, `[start, end]`, since
the bar then floats between the two in place of starting at zero. `orientation="vertical"` runs the
hours across, and a shared `stackId` keeps an order's steps on one line. Read along a row for an
order, where a gap is an order waiting, and follow a color down for a machine. Every order after the
first waits to be welded, and the welding runs without a break, so that's the step holding the day
up.

```tsx live
function example() {
  // Each order's steps, as the hours of the day they start and end.
  const orders = [
    {
      order: 'Brackets',
      cut: [6, 8],
      bend: [8, 9.5],
      weld: [9.5, 12],
      paint: [12, 14],
    },
    {
      order: 'Frames',
      cut: [8, 9],
      bend: [9.5, 11],
      weld: [12, 15],
      paint: [15, 17],
    },
    {
      order: 'Housings',
      cut: [9, 11.5],
      bend: [11.5, 13],
      weld: [15, 17.5],
      paint: [17.5, 19],
    },
    {
      order: 'Rails',
      cut: [11.5, 13],
      bend: [13, 16],
      weld: [17.5, 19],
      paint: [19, 21],
    },
  ];
  const clock = (hours: number) =>
    `${Math.floor(hours)}:${String(Math.round((hours % 1) * 60)).padStart(2, '0')}`;
  const last = orders[orders.length - 1];

  return (
    <BarChart
      label="The day's orders, by step"
      description={`The first order starts at ${clock(orders[0].cut[0])} and the last leaves paint at ${clock(last.paint[1])}.`}
      orientation="vertical"
      grid="vertical"
      data={orders}
      dataKey="order"
      series={[
        { name: 'cut', label: 'Cut', color: 'link', stackId: 'day' },
        { name: 'bend', label: 'Bend', color: 'info', stackId: 'day' },
        { name: 'weld', label: 'Weld', color: 'warning', stackId: 'day' },
        { name: 'paint', label: 'Paint', color: 'success', stackId: 'day' },
      ]}
      valueFormatter={clock}
      xAxisProps={{ domain: [6, 21], ticks: [6, 9, 12, 15, 18, 21] }}
      yAxisProps={{ width: 80 }}
      xAxisLabel="Time of day"
      yAxisLabel="Order"
      hasLegend
      height={300}
    />
  );
}
```

### Where a Line Loses Time

A line's planned week, and what was left of it once everything that cost time came off. A waterfall
suits a whole worn down in steps: each bar starts where the last one ended, so the losses can be
compared with each other and with the hours still standing. The losses are grouped the way a plant
counts them, the line standing still, then running slow, then making parts it can't sell. Rows
marked `standalone` start from zero, and a row's own `color` sets the hours apart from the losses.
`orientation="vertical"` runs the bars across, which leaves the causes' names room on a phone.

```tsx live
function example() {
  const planned = 80;
  const losses = [
    { item: 'Breakdowns', hours: -6.4 },
    { item: 'Changeovers', hours: -5.6 },
    { item: 'Short stops', hours: -3.1 },
    { item: 'Slow running', hours: -5.1 },
    { item: 'Rejects', hours: -1.8 },
  ];
  const good =
    Math.round(losses.reduce((sum, row) => sum + row.hours, planned) * 10) / 10;
  const worst = losses.reduce((a, b) => (b.hours < a.hours ? b : a));

  return (
    <BarChart
      label="A line's planned week, and the hours it lost"
      description={`Of ${planned} planned hours, ${good} made good parts. ${worst.item} cost the most, ${-worst.hours} hours.`}
      type="waterfall"
      orientation="vertical"
      grid="none"
      data={[
        { item: 'Planned', hours: planned, standalone: true, color: 'link' },
        ...losses,
        { item: 'Good parts', hours: good, standalone: true, color: 'success' },
      ]}
      dataKey="item"
      series={[{ name: 'hours', label: 'Hours', color: 'danger' }]}
      labels={{ total: 'Hours left' }}
      xAxisProps={{ domain: [0, 90], ticks: [0, 20, 40, 60, 80] }}
      yAxisProps={{ width: 100 }}
      xAxisLabel="Hours"
      yAxisLabel="Part of the week"
      showLabels
      height={320}
    />
  );
}
```

### Overall Effectiveness

The same week as the rates a plant multiplies together: how much of the planned time the line ran,
how close to full speed it went while it ran, and how much of what it made was good. Their product
is the line's overall equipment effectiveness. A radial bar chart suits a few shares of the same
whole on a screen read from across a room, and the product is the number people ask for, so
`showLabel` puts it in the caption. The example works all of it out from the hours above.

```tsx live
function example() {
  // The hours from the line's week: planned, running, running at full speed,
  // and spent on good parts.
  const planned = 80;
  const running = planned - 6.4 - 5.6;
  const atSpeed = running - 3.1 - 5.1;
  const good = atSpeed - 1.8;
  const share = (part: number, whole: number) =>
    Math.round((part / whole) * 1000) / 10;
  const overall = share(good, planned);

  return (
    <RadialBarChart
      label={`Overall effectiveness: ${overall}%`}
      showLabel
      description="Quality is close to full. The line loses more by standing still and by running slow."
      data={[
        { name: 'Quality', value: share(good, atSpeed), color: 'success' },
        { name: 'Performance', value: share(atSpeed, running), color: 'info' },
        { name: 'Availability', value: share(running, planned), color: 'link' },
      ]}
      max={100}
      unit="%"
      labels={{ name: 'Rate', value: 'Share' }}
      chartProps={{ innerRadius: '35%' }}
      showLabels
      hasLegend
      height={320}
    />
  );
}
```

---

## Quality

### Tool Wear Against the Tolerance

The width of a turned pin, shift by shift, as the tool that cuts it wears down. A candlestick chart
is made for prices, and it fits any run with a first value, a last one and a range between: here the
first pin of the shift, the last one, and the widest and narrowest. The boxes climb as the tool
wears, which an average would show too, and the thin lines show how near the widest pin came to the
limit, which it wouldn't. A new tool brings the width back down. `labels` gives those values their
own names in the tooltip and the data table, and `upColor` and `downColor` take the good and bad out
of the colors, since up is no better than down here.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // pins on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(8);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // A pin is meant to be 20 mm wide, give or take 0.05. The tool starts a
  // little narrow of that and wears by a few microns every dozen pins, and
  // it's changed after every fourth shift.
  const limit = 0.05;
  const shifts = Array.from({ length: 16 }, (_, shift) => {
    const worn = shift % 4;
    const pins = Array.from(
      { length: 60 },
      (_, pin) => 19.975 + 0.014 * (worn + pin / 60) + normal(0, 0.0035)
    );
    return {
      shift: shift + 1,
      first: pins[0],
      last: pins[59],
      widest: Math.max(...pins),
      narrowest: Math.min(...pins),
    };
  });
  const widest = Math.max(...shifts.map(shift => shift.widest));

  return (
    <CandlestickChart
      label="Pin width by shift"
      description={`The widest pin measures ${widest.toFixed(3)} mm, against a limit of ${(20 + limit).toFixed(2)} mm. The tool is changed after every fourth shift.`}
      data={shifts}
      dataKey={{
        x: 'shift',
        open: 'first',
        close: 'last',
        high: 'widest',
        low: 'narrowest',
      }}
      labels={{
        open: 'First',
        close: 'Last',
        high: 'Widest',
        low: 'Narrowest',
      }}
      upColor="link"
      downColor="grey"
      referenceLines={[
        { y: 20 + limit, label: 'Upper limit', color: 'danger' },
        {
          y: 20 - limit,
          label: 'Lower limit',
          color: 'danger',
          labelPosition: 'insideBottomRight',
        },
      ]}
      valueFormatter={value => value.toFixed(3)}
      unit=" mm"
      yAxisProps={{
        domain: [19.94, 20.06],
        ticks: [19.95, 20, 20.05],
        tickFormatter: (value: number) => value.toFixed(2),
        width: 60,
      }}
      xAxisLabel="Shift"
      yAxisLabel="Width (mm)"
      height={340}
    />
  );
}
```

### Where Defects Land

A month of paint defects on a flat panel, counted by where on it they were found. Counts by cause
say what went wrong, and a map of the panel can say why: most of these are scattered, and the
cluster by the lower right corner sits where a clamp holds the panel. Any surface can be laid out as
a heatmap by cutting it into a grid, with a column and a row for a place. The axes name the grid the
inspectors write down, letters across and numbers down.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // defects on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(14);
  const columns = [...'ABCDEFGHIJKL'];
  const rows = [1, 2, 3, 4, 5, 6, 7, 8];

  // A few defects anywhere, and more the closer a square is to the clamp,
  // at K7.
  const squares = rows.flatMap((row, y) =>
    columns.map((column, x) => {
      const distance = Math.hypot(x - 10, y - 6);
      return {
        row,
        column,
        defects:
          Math.floor(random() * 2.4) +
          Math.round(8 * Math.exp(-(distance ** 2) / 2.5)),
      };
    })
  );
  const total = squares.reduce((sum, square) => sum + square.defects, 0);
  const worst = squares.reduce((a, b) => (b.defects > a.defects ? b : a));

  return (
    <Heatmap
      label="Paint defects by place on the panel"
      description={`Of ${total} defects, ${worst.defects} are in the one square ${worst.column}${worst.row}, by the lower right clamp.`}
      data={squares}
      dataKey={{ x: 'column', y: 'row', value: 'defects' }}
      highColor="danger"
      valueLabel="Defects"
      xAxisLabel="Across"
      yAxisLabel="Down"
      xAxisProps={{ interval: 0 }}
      showLabels
      height={360}
    />
  );
}
```

### What Scrap Costs

A month's scrapped parts by what they cost, split by the step that spoiled them and then by what
went wrong there. A sunburst shows both levels in one ring inside another: the inner ring ranks the
steps, and the outer one says which fault to fix first in each. Cost is the better measure to split
than a count of parts, since a part spoiled at the last step takes the work of every step before it
along.

```tsx live
function example() {
  const steps = [
    {
      name: 'Weld',
      color: 'warning',
      children: [
        { name: 'Gaps', value: 5400 },
        { name: 'Warping', value: 3900 },
        { name: 'Spatter', value: 1700 },
      ],
    },
    {
      name: 'Paint',
      color: 'success',
      children: [
        { name: 'Runs', value: 4100 },
        { name: 'Dust', value: 2600 },
      ],
    },
    {
      name: 'Bend',
      color: 'info',
      children: [
        { name: 'Cracks', value: 2300 },
        { name: 'Angle', value: 1500 },
      ],
    },
    {
      name: 'Cut',
      color: 'link',
      children: [
        { name: 'Length', value: 1200 },
        { name: 'Burrs', value: 800 },
      ],
    },
  ];
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const faults = steps.flatMap(step => step.children);
  const total = faults.reduce((sum, fault) => sum + fault.value, 0);

  return (
    <SunburstChart
      label={`A month's scrap: ${dollars.format(total)}`}
      showLabel
      description="Welding costs the most of the four steps, and its gaps are the costliest single fault."
      data={steps}
      valueFormatter={value => dollars.format(value)}
      labels={{ name: 'Step and fault', value: 'Cost' }}
      height={360}
    />
  );
}
```
