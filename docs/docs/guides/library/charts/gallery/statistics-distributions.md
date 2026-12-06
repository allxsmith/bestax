---
title: 'Statistics: Distributions and Relationships'
sidebar_label: 'Statistics: Distributions'
sidebar_position: 5
description: A histogram, a normal curve's tails, a Q-Q plot, a regression and its residuals, a bubble scatter and a correlation matrix.
---

# Statistics: Distributions and Relationships

Charts for a statistics course, a lab report or an analytics notebook: how a sample is spread, how
close it comes to a normal distribution, and how one measure follows another. The data is made up.
Each example works out its statistics itself, the bins, the quantiles, the fitted line or the
correlations, in a few lines you can follow, and where it needs a sample it draws one from seeded
random numbers. Change a seed or a parameter and the chart redraws from the new sample. [Estimates
and Quality](./statistics-estimates.md) has the other half of the genre.

---

## Distributions

### Histogram

A thousand made-up adult heights, counted in 5 cm bins. A histogram is a bar chart of counts whose
bars touch, since its bins follow on from one another along a measured scale rather than standing
apart as categories do: `barCategoryGap: 0` in `chartProps` closes the gaps, and a stroke in the
page's background color keeps neighboring bars apart. The heights pile up around the middle and thin
out evenly to both sides, the bell shape the next example draws exactly.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // sample on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(42);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Heights in centimeters, around 170 give or take 9.
  const heights = Array.from({ length: 1000 }, () => normal(170, 9));

  // Count them in 5 cm bins, from the one that holds the shortest height to
  // the one that holds the tallest. A bin holds its lower bound, and its
  // upper bound starts the next bin.
  const width = 5;
  const first = Math.floor(Math.min(...heights) / width);
  const last = Math.floor(Math.max(...heights) / width);
  const bins = Array.from({ length: last - first + 1 }, (_, i) => ({
    height: `${(first + i) * width}–${(first + i + 1) * width}`,
    adults: 0,
  }));
  for (const height of heights) {
    bins[Math.floor(height / width) - first].adults += 1;
  }

  return (
    <BarChart
      label="Heights of 1,000 adults"
      data={bins}
      dataKey="height"
      series={[{ name: 'adults', label: 'Adults', color: 'link' }]}
      xAxisLabel="Height (cm)"
      yAxisLabel="Adults"
      chartProps={{ barCategoryGap: 0 }}
      barProps={{ stroke: 'var(--bulma-scheme-main)' }}
    />
  );
}
```

### Normal Curve with a Shaded Tail

The standard normal curve, with both of its tails beyond z = ±1.96 shaded. Together they hold 5% of
the area under it, which is why 1.96 is the cutoff of a two-sided test at the 5% level and the
multiplier in a 95% confidence interval. An area chart fills under the curve, and the tails are a
second series with values only beyond the cutoffs, so its fill covers them and nothing else, with
`connectNulls={false}` leaving the middle empty. The x axis is a number axis, through `xAxisProps`,
so each z sits at its value and the ticks fall on whole numbers.

```tsx live
function example() {
  // The standard normal density at z.
  const density = (z: number) =>
    Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI);
  const cutoff = 1.96;

  // z from -4.2 to 4.2 in steps of 0.07, so that ±1.96 each fall on a step.
  const points = Array.from({ length: 121 }, (_, i) => {
    const z = ((i - 60) * 7) / 100;
    return {
      z,
      density: density(z),
      tail: Math.abs(z) >= cutoff ? density(z) : null,
    };
  });
  const decimals = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 3,
  });

  return (
    <AreaChart
      label="The standard normal curve, with its tails beyond ±1.96 shaded"
      description="Each shaded tail holds 2.5% of the area under the curve, 5% in all."
      data={points}
      dataKey="z"
      series={[
        { name: 'density', label: 'Density', color: 'link' },
        { name: 'tail', label: 'Beyond ±1.96', color: 'danger' },
      ]}
      referenceLines={[
        { x: -cutoff, label: '-1.96' },
        { x: cutoff, label: '1.96' },
      ]}
      xAxisProps={{
        type: 'number',
        domain: [-4.2, 4.2],
        ticks: [-4, -3, -2, -1, 0, 1, 2, 3, 4],
      }}
      valueFormatter={value => decimals.format(value)}
      xAxisLabel="z"
      connectNulls={false}
      hasGradient={false}
      fillOpacity={0.3}
      hasLegend
    />
  );
}
```

### Q-Q Plot

Two hundred made-up reaction times, sorted, each set against the value a normal distribution would
have at the same rank. A sample that is normal lies along the diagonal, the line through the
sample's mean that climbs by its standard deviation for each step of z. These points sag below it in
the middle and rise above it at both ends, the mark of a long right tail: the fastest times stop
short of where a normal sample's would, since no reaction takes less than no time at all, and the
slowest run further out. The diagonal is a Recharts `ReferenceLine` passed as a child, drawn as a
`segment` between two points, since the chart's own `referenceLines` only run straight across or
straight up.

```tsx live
import { ReferenceLine } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // sample on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(7);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Reaction times in milliseconds, skewed right as reaction times are: the
  // exponential of a normal draw, sorted from fastest to slowest.
  const times = Array.from({ length: 200 }, () =>
    Math.round(Math.exp(normal(5.6, 0.35)))
  ).sort((a, b) => a - b);
  const n = times.length;
  const mean = times.reduce((sum, time) => sum + time, 0) / n;
  const sd = Math.sqrt(
    times.reduce((sum, time) => sum + (time - mean) ** 2, 0) / (n - 1)
  );

  // The normal quantile at p, the z below which a share p of the curve lies:
  // a curve from Tukey's lambda family scaled to fit, off by a few
  // hundredths at most this far into the tails.
  const quantile = (p: number) => 4.91 * (p ** 0.14 - (1 - p) ** 0.14);
  // Each time against the normal quantile at its rank.
  const points = times.map((time, i) => ({
    z: Math.round(quantile((i + 0.5) / n) * 100) / 100,
    time,
  }));

  return (
    <ScatterChart
      label="Reaction times against normal quantiles"
      description="The points sag below the diagonal in the middle and rise above it at both ends, as a sample with a long right tail does."
      series={[
        { name: 'times', label: 'Reaction time', color: 'link', data: points },
      ]}
      dataKey={{ x: 'z', y: 'time' }}
      xAxisLabel="Normal quantile"
      yAxisLabel="Reaction time"
      unit=" ms"
      xAxisProps={{ domain: [-3, 3], ticks: [-3, -2, -1, 0, 1, 2, 3] }}
      height={340}
    >
      <ReferenceLine
        segment={[
          { x: -3, y: mean - 3 * sd },
          { x: 3, y: mean + 3 * sd },
        ]}
        stroke="var(--bulma-danger-50)"
        strokeDasharray="6 4"
        ifOverflow="hidden"
      />
    </ScatterChart>
  );
}
```

---

## Relationships

### Regression with a Fitted Line

Sixty made-up students, each a point placed by the hours they studied for an exam and the score they
got, with the least-squares line through them: the line that keeps the squared vertical distances
from the points to it as small as they can be. The example works out the line's slope and intercept
from the sums in the textbook formula, and r², the share of the spread in scores the line accounts
for, which labels the line. The line is a Recharts `ReferenceLine` passed as a child, drawn as a
`segment` from the fewest hours studied to the most.

```tsx live
import { ReferenceLine } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // students on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(7);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Each student's hours and score. Each hour helps a little less than the
  // one before, and the scores scatter around that by about 4 points.
  const students = Array.from({ length: 60 }, () => {
    const hours = Math.round(random() * 120) / 10;
    const score = 35 + 10 * hours - 0.45 * hours ** 2 + normal(0, 4);
    return { hours, score: Math.min(100, Math.round(score)) };
  });

  // The least-squares line: its slope is the sum of (x - mean x) times
  // (y - mean y) over the sum of (x - mean x) squared, and it passes through
  // the two means.
  const n = students.length;
  const meanHours = students.reduce((sum, s) => sum + s.hours, 0) / n;
  const meanScore = students.reduce((sum, s) => sum + s.score, 0) / n;
  const slope =
    students.reduce(
      (sum, s) => sum + (s.hours - meanHours) * (s.score - meanScore),
      0
    ) / students.reduce((sum, s) => sum + (s.hours - meanHours) ** 2, 0);
  const intercept = meanScore - slope * meanHours;
  const fit = (hours: number) => intercept + slope * hours;

  // r²: one less the share of the spread around the mean that is still
  // there around the line, each spread a sum of squared differences.
  const spread = (predict: (hours: number) => number) =>
    students.reduce((sum, s) => sum + (s.score - predict(s.hours)) ** 2, 0);
  const r2 = 1 - spread(fit) / spread(() => meanScore);
  const hours = students.map(s => s.hours);
  const fewest = Math.min(...hours);
  const most = Math.max(...hours);

  return (
    <ScatterChart
      label="Exam scores against hours of study"
      description={`The fitted line is score = ${intercept.toFixed(1)} + ${slope.toFixed(2)} × hours, with an r² of ${r2.toFixed(2)}.`}
      series={[
        { name: 'students', label: 'Students', color: 'link', data: students },
      ]}
      dataKey={{ x: 'hours', y: 'score' }}
      xAxisLabel="Hours of study"
      yAxisLabel="Score"
      yAxisProps={{ domain: [0, 100] }}
      height={340}
    >
      <ReferenceLine
        segment={[
          { x: fewest, y: fit(fewest) },
          { x: most, y: fit(most) },
        ]}
        stroke="var(--bulma-danger)"
        strokeWidth={2}
        ifOverflow="hidden"
        label={{
          value: `Least squares, r² = ${r2.toFixed(2)}`,
          position: 'insideTopLeft',
          fill: 'var(--bulma-text)',
          fontSize: 12,
        }}
      />
    </ScatterChart>
  );
}
```

### Residuals

The same students from the same seed, each now placed by how far their score sits above or below the
fitted line, its residual. Plotted against hours, the residuals of a line that suits the data
scatter evenly about zero, the reference line, with no shape to them. These arch instead: below zero
at the fewest and the most hours and above it in between, since each hour adds a little less than
the one before and a straight line can't bend to follow. The arch is hard to see in the scatter
above and plain here, which is what a residual plot is for.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // students on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(7);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // The students and the least-squares line of the example above.
  const students = Array.from({ length: 60 }, () => {
    const hours = Math.round(random() * 120) / 10;
    const score = 35 + 10 * hours - 0.45 * hours ** 2 + normal(0, 4);
    return { hours, score: Math.min(100, Math.round(score)) };
  });
  const n = students.length;
  const meanHours = students.reduce((sum, s) => sum + s.hours, 0) / n;
  const meanScore = students.reduce((sum, s) => sum + s.score, 0) / n;
  const slope =
    students.reduce(
      (sum, s) => sum + (s.hours - meanHours) * (s.score - meanScore),
      0
    ) / students.reduce((sum, s) => sum + (s.hours - meanHours) ** 2, 0);
  const intercept = meanScore - slope * meanHours;

  // Each residual: the score less the score the line predicts.
  const residuals = students.map(s => ({
    hours: s.hours,
    residual: Math.round((s.score - (intercept + slope * s.hours)) * 10) / 10,
  }));

  return (
    <ScatterChart
      label="Residuals of the fitted line against hours of study"
      description="The residuals sit below zero at the fewest and the most hours and above it in between, an arch the straight line can't follow."
      series={[
        {
          name: 'residuals',
          label: 'Residual',
          color: 'link',
          data: residuals,
        },
      ]}
      dataKey={{ x: 'hours', y: 'residual' }}
      referenceLines={[{ y: 0 }]}
      xAxisLabel="Hours of study"
      yAxisLabel="Residual"
      yAxisProps={{ domain: ['auto', 'auto'] }}
      height={340}
    />
  );
}
```

### Bubble Scatter

Made-up countries placed by income per person and life expectancy, each a bubble sized by its
population, the third value `dataKey.z` adds. Life expectancy climbs quickly as income rises from
little and then levels off, so the x axis is a log scale, through `xAxisProps`, which puts $1,000 to
$10,000 as far apart as $10,000 to $100,000 and straightens the curve. Each made-up region has its
own shape as well as its own color, and the bubbles are drawn partly transparent, so the ones that
overlap still show.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // countries on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(4);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  });
  const people = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  // Each region's countries earn from its `income` to six times that.
  const regions = [
    {
      name: 'Corvenna Coast',
      color: 'link',
      shape: 'circle',
      income: 1000,
      countries: [
        'Valdoria',
        'Kestrel Isles',
        'Marunia',
        'Ostravel',
        'Rennick',
      ],
    },
    {
      name: 'Dravik Highlands',
      color: 'success',
      shape: 'square',
      income: 3500,
      countries: ['Pellucia', 'Quorvia', 'Sarnland', 'Thistlemark', 'Ulmara'],
    },
    {
      name: 'Elmsong Plains',
      color: 'danger',
      shape: 'triangle',
      income: 15000,
      countries: ['Vescovy', 'Wendmark', 'Yarrowfell', 'Zephyria', 'Halvenor'],
    },
  ] as const;

  return (
    <ScatterChart
      label="Life expectancy against income, sized by population"
      series={regions.map(region => ({
        name: region.name,
        color: region.color,
        shape: region.shape,
        data: region.countries.map(country => {
          const income =
            Math.round((region.income * 6 ** random()) / 100) * 100;
          // About 10 more years for each tenfold rise in income, give or
          // take 2.
          const life =
            60 + 10 * Math.log10(income / 1000) + (random() - 0.5) * 4;
          // From 1 to 151 million people, most of them near the low end.
          const population = (1 + 150 * random() ** 3) * 1e6;
          return {
            country,
            income,
            life: Math.round(life * 10) / 10,
            population: Math.round(population),
          };
        }),
      }))}
      dataKey={{ x: 'income', y: 'life', z: 'population' }}
      nameKey="country"
      xAxisLabel="Income per person"
      yAxisLabel="Life expectancy"
      zAxisLabel="Population"
      xValueFormatter={value => dollars.format(value)}
      unit=" years"
      zValueFormatter={value => people.format(value)}
      xAxisProps={{
        scale: 'log',
        domain: [1000, 100000],
        ticks: [1000, 3000, 10000, 30000, 100000],
      }}
      yAxisProps={{ domain: ['auto', 'auto'] }}
      pointSizeRange={[80, 1600]}
      scatterProps={{ fillOpacity: 0.7 }}
      hasLegend
      height={380}
    />
  );
}
```

### Correlation Matrix

Six measures from a made-up wellbeing survey of 300 people, with the correlation of every pair
worked out from the answers, from 1, always rising together, to -1, always running opposite. A
heatmap lays each pair out as a cell on a diverging scale, pale at zero and deeper in each
direction, so the two groups stand out: sleep, exercise and mood go up together, and so do stress,
screen time and caffeine, while each measure in one group runs against each in the other. Each cell
writes its value too, since a correlation is hard to read from a shade alone. On a narrow screen a
cell writes its value only where it fits, and the tooltip and the data table give every cell's pair
and value.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // answers on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(6);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // How far each measure follows two hidden traits of a person, being
  // rested and being busy. The rest of each answer is the person's own.
  const measures = [
    { name: 'Sleep', rested: 0.7, busy: -0.3 },
    { name: 'Exercise', rested: 0.6, busy: -0.2 },
    { name: 'Mood', rested: 0.7, busy: -0.3 },
    { name: 'Stress', rested: -0.4, busy: 0.7 },
    { name: 'Screen time', rested: -0.2, busy: 0.6 },
    { name: 'Caffeine', rested: -0.2, busy: 0.5 },
  ];
  const answers = Array.from({ length: 300 }, () => {
    const rested = normal(0, 1);
    const busy = normal(0, 1);
    return measures.map(
      m => m.rested * rested + m.busy * busy + normal(0, 0.7)
    );
  });

  // Pearson's correlation of two measures: how far they move together, over
  // how far each moves on its own.
  const correlation = (a: number, b: number) => {
    const mean = (j: number) =>
      answers.reduce((sum, row) => sum + row[j], 0) / answers.length;
    const [meanA, meanB] = [mean(a), mean(b)];
    const sum = (f: (row: number[]) => number) =>
      answers.reduce((total, row) => total + f(row), 0);
    return (
      sum(row => (row[a] - meanA) * (row[b] - meanB)) /
      Math.sqrt(
        sum(row => (row[a] - meanA) ** 2) * sum(row => (row[b] - meanB) ** 2)
      )
    );
  };
  const cells = measures.flatMap((row, r) =>
    measures.map((column, c) => ({
      row: row.name,
      column: column.name,
      r: correlation(r, c),
    }))
  );

  return (
    <Heatmap
      label="Correlations between six measures of a made-up survey"
      data={cells}
      dataKey={{ x: 'column', y: 'row', value: 'r' }}
      colorScale="diverging"
      domain={[-1, 1]}
      valueLabel="Correlation"
      valueFormatter={value => value.toFixed(2)}
      showLabels
      height={380}
    />
  );
}
```
