---
title: Science and Lab
sidebar_label: Science and Lab
sidebar_position: 21
description: A titration, a standard curve through replicates, a chromatogram, a dose response with its spread, growth curves on a log axis, a plate of wells and a pond survey.
---

# Science and Lab

Charts for a lab notebook, a methods page or an instrument's own software: a curve with the spread
around it, a line fitted through replicates, axes that run in powers of ten, and a plate of wells
laid out the way it sits on the bench. Where an example needs the scatter of a real measurement, a
few lines of seeded random numbers make it.

:::note

The samples, the compounds and every number on this page are made up to show the charts. None of it
is a real result, and none of it is advice on a dose or a method.

:::

---

## Measuring

### A Titration

A base run into an acid a little at a time, with the pH after each addition. The pH barely moves,
then jumps, and the middle of the jump is the answer: the point where the base has used up the acid.
The shaded band is the range an indicator changes color over, and since the jump crosses all of it,
the color change lands on the right volume. Both axes are numbers here. `xAxisProps` sets the x axis'
`type` to `number`, so the points sit at their true volumes, crowded where the curve is steep. The
band is a Recharts `ReferenceArea`, imported from `recharts` and passed as the chart's child.

```tsx live
import { ReferenceArea } from 'recharts';

function example() {
  // 25 mL of a weak acid and the base added to it, both at 0.1 mol/L.
  const acid = 25;
  const strength = 0.1;
  const ka = 10 ** -4.8;

  // It's easier to work backward: for each pH, the volume of base that gets
  // there, from the balance of charges in the flask.
  const points = Array.from({ length: 48 }, (_, i) => {
    const ph = Math.round((3 + i * 0.2) * 10) / 10;
    const h = 10 ** -ph;
    const extra = h - 1e-14 / h;
    const used = (strength * ka) / (ka + h);
    const volume = (acid * (used - extra)) / (strength + extra);
    return { volume: Math.round(volume * 100) / 100, ph };
  });

  return (
    <LineChart
      label="pH against the volume of base added"
      description="The pH jumps at 25 mL, where the base has used up the acid."
      data={points}
      dataKey="volume"
      series={[{ name: 'ph', label: 'pH', color: 'link' }]}
      referenceLines={[
        { x: 25, label: '25 mL', labelPosition: 'insideBottomLeft' },
      ]}
      xAxisProps={{
        type: 'number',
        domain: [0, 42],
        ticks: [0, 10, 20, 30, 40],
      }}
      yAxisProps={{ domain: [0, 14], ticks: [0, 2, 4, 6, 8, 10, 12, 14] }}
      xAxisLabel="Base added (mL)"
      yAxisLabel="pH"
      hasDots={false}
      height={340}
    >
      <ReferenceArea
        y1={8}
        y2={10}
        fill="var(--bulma-danger)"
        fillOpacity={0.2}
        label={{
          value: 'Color change',
          position: 'insideLeft',
          fill: 'var(--bulma-text)',
          fontSize: 12,
        }}
      />
    </LineChart>
  );
}
```

### A Standard Curve

Six solutions of known strength, each read three times, and the straight line that fits them best.
The point of the line is to run it backward: an unknown sample reads 0.47, and the two reference
lines follow that reading across to the fit and down to a concentration, which the caption gives. Each
run has a shape of its own, so a run that sat high or low all the way along would show. The fit is a
Recharts `ReferenceLine`, imported from `recharts` and drawn as a `segment`.

```tsx live
import { ReferenceLine } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed reads the same samples
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(4);
  const strengths = [0, 2, 4, 6, 8, 10];
  const runs = (
    [
      { name: 'Run 1', shape: 'circle', color: 'link' },
      { name: 'Run 2', shape: 'square', color: 'warning' },
      { name: 'Run 3', shape: 'triangle', color: 'success' },
    ] as const
  ).map(run => ({
    ...run,
    data: strengths.map(strength => ({
      strength,
      reading:
        Math.round((0.06 + 0.078 * strength + (random() - 0.5) * 0.1) * 1000) /
        1000,
    })),
  }));

  // The least-squares line through every reading.
  const points = runs.flatMap(run => run.data);
  const mean = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const x = mean(points.map(point => point.strength));
  const y = mean(points.map(point => point.reading));
  const slope =
    points.reduce((sum, p) => sum + (p.strength - x) * (p.reading - y), 0) /
    points.reduce((sum, p) => sum + (p.strength - x) ** 2, 0);
  const fit = (strength: number) => y + slope * (strength - x);

  const reading = 0.47;
  const unknown = x + (reading - y) / slope;

  return (
    <ScatterChart
      label={`Sample: ${reading}, or ${unknown.toFixed(1)} mg/L`}
      showLabel
      series={runs}
      dataKey={{ x: 'strength', y: 'reading' }}
      referenceLines={[
        { y: reading, label: 'Sample', labelPosition: 'insideBottomLeft' },
        { x: unknown },
      ]}
      xAxisLabel="Concentration (mg/L)"
      yAxisLabel="Absorbance"
      xAxisProps={{ domain: [0, 10], ticks: strengths }}
      yAxisProps={{ domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] }}
      hasLegend
      height={360}
    >
      <ReferenceLine
        segment={[
          { x: 0, y: fit(0) },
          { x: 10, y: fit(10) },
        ]}
        stroke="var(--bulma-text)"
        strokeWidth={2}
      />
    </ScatterChart>
  );
}
```

### A Chromatogram

What a detector saw as a mixture came off a column, one part after another. Each part is a peak: when
it arrives says what it is, and the area under it says how much there is, which is why this is an
area chart. The example works out the area of each peak, and the caption gives its share of the whole. The
two in the middle run into each other a little, which the chart shows plainly and a table of shares
would hide. The labels are Recharts `ReferenceDot`s, imported from `recharts`, with no dot of their
own.

```tsx live
import { ReferenceDot } from 'recharts';

function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  // Each peak's time in minutes, its height and how wide it spreads.
  const peaks = [
    { name: 'A', at: 2.4, height: 42, spread: 0.12 },
    { name: 'B', at: 4.6, height: 88, spread: 0.18 },
    { name: 'C', at: 5.3, height: 35, spread: 0.2 },
    { name: 'D', at: 8.2, height: 61, spread: 0.3 },
  ];
  const area = (peak: (typeof peaks)[number]) => peak.height * peak.spread;
  const total = peaks.reduce((sum, peak) => sum + area(peak), 0);

  const trace = Array.from({ length: 201 }, (_, i) => {
    const time = i / 20;
    const signal = peaks.reduce(
      (sum, { at, height, spread }) =>
        sum + height * Math.exp(-(((time - at) / spread) ** 2) / 2),
      1
    );
    return { time, signal: Math.round(signal * 10) / 10 };
  });

  return (
    <AreaChart
      label={`Shares: ${peaks
        .map(peak => `${peak.name} ${percent.format(area(peak) / total)}`)
        .join(', ')}`}
      showLabel
      data={trace}
      dataKey="time"
      series={[{ name: 'signal', label: 'Signal', color: 'info' }]}
      hasGradient={false}
      fillOpacity={0.3}
      xAxisProps={{
        type: 'number',
        domain: [0, 10],
        ticks: [0, 2, 4, 6, 8, 10],
      }}
      yAxisProps={{ domain: [0, 100] }}
      xAxisLabel="Minutes"
      yAxisLabel="Signal"
      height={320}
    >
      {peaks.map(peak => (
        <ReferenceDot
          key={peak.name}
          x={peak.at}
          y={peak.height}
          r={0}
          label={{
            value: peak.name,
            position: 'top',
            offset: 8,
            fill: 'var(--bulma-text)',
            fontSize: 12,
          }}
        />
      ))}
    </AreaChart>
  );
}
```

---

## Living Things

### Dose Response

How strongly cells respond to two compounds as the dose goes up. Each step is about three times the
last, so the doses go on a log axis, where they sit evenly apart and the curves take their usual S
shape. Each dot is the mean of four wells, and the `bands` run one standard deviation either side of
it. The two curves are the same shape, and compound B needs about ten times the dose to get to half:
that gap, read along the half line, is the result.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same wells
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(2019);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Four wells at each dose, and the mean and the spread of them. `half` is
  // the dose that gets half the full response.
  const wells = (dose: number, half: number) => {
    const reads = Array.from({ length: 4 }, () =>
      normal(4 + 92 / (1 + (half / dose) ** 1.2), 5)
    );
    const mean = reads.reduce((sum, read) => sum + read, 0) / 4;
    const sd = Math.sqrt(
      reads.reduce((sum, read) => sum + (read - mean) ** 2, 0) / 3
    );
    return [mean, mean - sd, mean + sd].map(value => Math.round(value));
  };
  const rows = [0.01, 0.03, 0.1, 0.3, 1, 3, 10, 30, 100].map(dose => {
    const [a, aLow, aHigh] = wells(dose, 0.5);
    const [b, bLow, bHigh] = wells(dose, 5);
    return { dose, a, aLow, aHigh, b, bLow, bHigh };
  });

  return (
    <LineChart
      label="Response of cells to two compounds, by dose"
      data={rows}
      dataKey="dose"
      series={[
        { name: 'a', label: 'Compound A', color: 'link' },
        {
          name: 'b',
          label: 'Compound B (dashed)',
          color: 'warning',
          strokeDasharray: '6 4',
        },
      ]}
      bands={[
        { series: 'a', lower: 'aLow', upper: 'aHigh', label: 'A, one SD' },
        { series: 'b', lower: 'bLow', upper: 'bHigh', label: 'B, one SD' },
      ]}
      referenceLines={[
        { y: 50, label: 'Half', labelPosition: 'insideBottomLeft' },
      ]}
      unit="%"
      xAxisProps={{
        type: 'number',
        scale: 'log',
        domain: [0.01, 100],
        ticks: [0.01, 0.1, 1, 10, 100],
      }}
      yAxisProps={{ domain: [-5, 100], ticks: [0, 25, 50, 75, 100] }}
      xAxisLabel="Dose (µmol/L)"
      yAxisLabel="Response"
      hasLegend
      height={360}
    />
  );
}
```

### Growth on a Log Axis

The same bacteria grown at three temperatures. Cells that keep doubling make a curve that shoots off
the top of a plain axis. On a log axis every doubling is the same step up, so steady growth is a
straight line and its slope is the speed. The parts of the story separate: a flat start while the
cells settle in, a straight climb, and a level top when the food runs out. They all end up at the
same place, and the warmth only changes how soon. `scale: 'log'` in `yAxisProps` does it, with a
`domain` that starts above zero, since a log axis has no zero.

```tsx live
function example() {
  const count = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumSignificantDigits: 2,
  });
  // The minutes a doubling takes at each temperature, and the hours before
  // the first one.
  const cultures = [
    { name: 'warm', label: '37 °C', doubling: 25, lag: 1, color: 'danger' },
    { name: 'mild', label: '30 °C', doubling: 45, lag: 2, color: 'warning' },
    { name: 'cool', label: '20 °C', doubling: 90, lag: 4, color: 'info' },
  ] as const;
  const start = 1e4;
  const most = 2e9;

  const rows = Array.from({ length: 73 }, (_, i) => {
    const hour = i / 2;
    return {
      hour,
      ...Object.fromEntries(
        cultures.map(({ name, doubling, lag }) => {
          const doublings = (Math.max(0, hour - lag) * 60) / doubling;
          // It doubles freely at first, and levels off as it nears the most
          // the flask can feed.
          const cells = start * 2 ** doublings;
          return [name, Math.round(cells / (1 + cells / most))];
        })
      ),
    };
  });

  return (
    <LineChart
      label="Cells per milliliter at three temperatures"
      data={rows}
      dataKey="hour"
      series={cultures.map(({ name, label, doubling, color }) => ({
        name,
        label: `${label}, doubles in ${doubling} min`,
        color,
      }))}
      valueFormatter={value => count.format(value)}
      xAxisProps={{
        type: 'number',
        domain: [0, 36],
        ticks: [0, 6, 12, 18, 24, 30, 36],
      }}
      yAxisProps={{
        scale: 'log',
        domain: [1e3, 1e10],
        ticks: [1e4, 1e5, 1e6, 1e7, 1e8, 1e9, 1e10],
        width: 55,
      }}
      xAxisLabel="Hours"
      yAxisLabel="Cells per mL"
      hasDots={false}
      hasLegend
      height={380}
    />
  );
}
```

### A Plate of Wells

A plate as the reader sees it, every cell a well, with its rows lettered and its columns numbered
across the top the way they're printed on the plastic. Each row holds one sample, diluted a little
further in each column than in the one before, and the last column is blank. Laid out like this, a
mistake has an address: one well in row D reads far higher than the ones around it, so it's that
well to check and not the whole sample. `orientation: 'top'` in `xAxisProps` moves the numbers up,
and `label: undefined` leaves out the axis' title, which the numbers don't need.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed fills the same plate
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(6);
  const samples = [1.9, 1.5, 2.1, 1.2, 1.7, 0.9, 2, 1.4];

  const wells = samples.flatMap((strength, row) =>
    Array.from({ length: 12 }, (_, i) => {
      const blank = i === 11;
      const slip = row === 3 && i === 7;
      const signal = blank ? 0 : slip ? 1.1 : strength / 1.6 ** i;
      return {
        row: 'ABCDEFGH'[row],
        column: i + 1,
        reading:
          Math.round((0.05 + signal * (0.92 + random() * 0.16)) * 100) / 100,
      };
    })
  );

  return (
    <Heatmap
      label="Absorbance of each well on the plate"
      description="Well D8 reads far higher than its neighbors."
      data={wells}
      dataKey={{ x: 'column', y: 'row', value: 'reading' }}
      xAxisLabel="Column"
      yAxisLabel="Row"
      valueLabel="Absorbance"
      highColor="warning"
      domain={[0, 2.2]}
      xAxisProps={{
        orientation: 'top',
        interval: 0,
        height: 30,
        label: undefined,
      }}
      yAxisProps={{ interval: 0 }}
      height={400}
    />
  );
}
```

### What Lives in the Pond

One afternoon's net from a made-up pond, sorted under a hand lens and counted. The inner ring is the
kind of animal and the outer ring what each turned out to be, so a sunburst keeps both the sorting
and the counts. The tags above it name the kinds with their totals, for a screen too narrow for the
names to fit on the rings. Water fleas and midge larvae are more than half the catch between them,
which a list in alphabetical order would bury.

```tsx live
function example() {
  const kinds = [
    {
      name: 'Insects',
      color: 'link' as const,
      children: [
        { name: 'Midges', value: 84 },
        { name: 'Mayflies', value: 38 },
        { name: 'Beetles', value: 18 },
      ],
    },
    {
      name: 'Crustaceans',
      color: 'primary' as const,
      children: [
        { name: 'Water fleas', value: 102 },
        { name: 'Shrimp', value: 29 },
      ],
    },
    {
      name: 'Snails',
      color: 'warning' as const,
      children: [
        { name: 'Ramshorns', value: 30 },
        { name: 'Limpets', value: 23 },
      ],
    },
    { name: 'Worms', color: 'danger' as const, value: 40 },
  ];
  const count = (kind: (typeof kinds)[number]) =>
    kind.children?.reduce((sum, { value }) => sum + value, 0) ?? kind.value;

  return (
    <>
      <Tags>
        {kinds.map(kind => (
          <Tag key={kind.name} color={kind.color}>
            {kind.name}, {count(kind)}
          </Tag>
        ))}
      </Tags>
      <SunburstChart
        label="Animals in one net from the pond"
        data={kinds}
        labels={{ name: 'Animal', value: 'Counted', share: 'Of the catch' }}
        innerRadius={40}
        height={400}
      />
    </>
  );
}
```
