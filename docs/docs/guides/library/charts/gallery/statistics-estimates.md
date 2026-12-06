---
title: 'Statistics: Estimates and Quality'
sidebar_label: 'Statistics: Estimates'
sidebar_position: 5.5
description: Confidence intervals, A/B test posteriors, survival curves, a Pareto chart and a control chart.
---

# Statistics: Estimates and Quality

Charts for a survey report, an experiment's readout, a clinical study or a factory floor: how sure
an estimate is, how two groups compare, and whether a process is behaving. The data is made up. Each
example works out its statistics itself, the intervals, the posterior densities, the survival
estimate or the control limits, in a few lines you can follow, and where it needs a sample it draws
one from seeded random numbers. Change a seed or a parameter and the chart redraws from the new
sample. [Distributions and Relationships](./statistics-distributions.md) has the other half of the
genre.

---

## Estimates and Uncertainty

### Confidence Intervals

A made-up monthly survey's estimate of the share of riders satisfied with a city's buses, with a
band for its 95% confidence interval. Each month asks a different number of riders, and the interval
is the estimate give or take 1.96 standard errors, where the standard error is √(p(1 − p) / n), so
the band narrows in the months that asked more riders and widens in the ones that asked fewer. The
band is how far an estimate could be from the true share, so a move from one month to the next that
the bands could hold is no sign that riders changed their minds. Here the true share holds still for
a year and then climbs a point a month: the estimates wander through the first year and trend up
through the second. A line chart's `bands` draw it from two keys of each row, and the tooltip and
the data table give its bounds.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // survey on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(5);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const monthOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // The share of all riders who are satisfied holds at 52% for a year, then
  // climbs a point a month. Each month the survey asks between 200 and 600
  // riders, each satisfied with that month's chance.
  const months = Array.from({ length: 24 }, (_, month) => {
    const share = 0.52 + Math.max(0, month - 11) * 0.01;
    const asked = 200 + Math.floor(random() * 401);
    let satisfied = 0;
    for (let rider = 0; rider < asked; rider += 1) {
      if (random() < share) satisfied += 1;
    }
    // The estimate, and 1.96 standard errors either side of it.
    const estimate = satisfied / asked;
    const margin = 1.96 * Math.sqrt((estimate * (1 - estimate)) / asked);
    return {
      month: monthOf.format(Date.UTC(2025, month, 1)),
      estimate,
      lower: estimate - margin,
      upper: estimate + margin,
    };
  });

  return (
    <LineChart
      label="Riders satisfied with the buses, by month, with 95% confidence intervals"
      data={months}
      dataKey="month"
      series={[{ name: 'estimate', label: 'Satisfied', color: 'link' }]}
      bands={[
        {
          series: 'estimate',
          lower: 'lower',
          upper: 'upper',
          label: '95% interval',
          lowerLabel: 'Lower bound',
          upperLabel: 'Upper bound',
        },
      ]}
      valueFormatter={value => percent.format(value)}
      yAxisProps={{ domain: [0.3, 0.8], tickCount: 6 }}
      curveType="linear"
      height={320}
    />
  );
}
```

### A/B Test Posteriors

Two versions of a made-up signup page, each shown to 4,000 visitors, and B signed up more of them
than A. Each curve is what that version's true signup rate could be, given its count: the posterior
from a flat prior, a beta distribution, whose density the example works out on a grid of rates. Two
areas on one axis show both at once, and where they overlap, the data can't yet tell the versions
apart. The chance that B converts better is the chance that a rate drawn from B's curve beats one
drawn from A's, which the example adds up over the grid and writes in the chart's caption, shown
with `showLabel`.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 2,
  });
  const wholePercent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const visitors = 4000;
  const signups = { a: 168, b: 204 };

  // Rates from 2.5% to 7%, a twentieth of a point apart.
  const step = 0.0005;
  const rates = Array.from({ length: 91 }, (_, i) => 0.025 + i * step);

  // A version's posterior density at each rate. From a flat prior it's a
  // beta distribution, in proportion to rate^signups × (1 - rate)^others.
  // That's worked in logs, since the powers are too small for a number to
  // hold, then scaled so that the area under it is 1.
  const posterior = (count: number) => {
    const logs = rates.map(
      rate => count * Math.log(rate) + (visitors - count) * Math.log(1 - rate)
    );
    const top = Math.max(...logs);
    const heights = logs.map(log => Math.exp(log - top));
    const area = heights.reduce((sum, height) => sum + height, 0) * step;
    return heights.map(height => height / area);
  };
  const a = posterior(signups.a);
  const b = posterior(signups.b);

  // The chance B's rate is the higher: for each rate B might have, the
  // chance it has that rate times the chance A's is lower, added up. Where
  // both fall in the same step of the grid, each is as likely to be the
  // higher, so that step counts half.
  let belowA = 0;
  let chance = 0;
  rates.forEach((_, i) => {
    chance += b[i] * step * (belowA + (a[i] * step) / 2);
    belowA += a[i] * step;
  });

  return (
    <AreaChart
      label={`Signup rates of two versions: B is better with a ${wholePercent.format(chance)} chance`}
      showLabel
      data={rates.map((rate, i) => ({
        rate: percent.format(rate),
        a: a[i],
        b: b[i],
      }))}
      dataKey="rate"
      series={[
        { name: 'a', label: 'Version A', color: 'grey' },
        { name: 'b', label: 'Version B', color: 'link' },
      ]}
      valueFormatter={value => value.toFixed(0)}
      xAxisLabel="Signup rate"
      yAxisLabel="Density"
      hasDots={false}
      hasGradient={false}
      fillOpacity={0.3}
      hasLegend
    />
  );
}
```

### Survival Curves

Two made-up groups of 80 patients, one on a standard treatment and one on a new one, followed for
two to four years, with the share of each group still free of relapse month by month: the
Kaplan-Meier estimate. Each month the share falls by the relapses that month over the patients still
being followed, so a patient whose follow-up ends counts for as long as they were followed and then
leaves the count without pulling the curve down. The estimate only changes in a month with a
relapse, so the lines are steps (`curveType="stepAfter"`), and a reference line at 50% marks where
each group's median time to relapse falls. Its label stands on the line's start with
`labelPosition`, where both curves are still far above it, rather than at its end, where the new
treatment's curve runs through it.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // patients on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(9);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  // Each patient's months to relapse, from an exponential distribution
  // with the group's median, and their months of follow-up, 24 to 48. A
  // patient who hasn't relapsed when follow-up ends is counted to then.
  const group = (median: number) =>
    Array.from({ length: 80 }, () => {
      const relapse = (-Math.log(1 - random()) * median) / Math.LN2;
      const followed = 24 + random() * 24;
      return {
        months: Math.ceil(Math.min(relapse, followed)),
        relapsed: relapse <= followed,
      };
    });

  // The Kaplan-Meier estimate at each month: the month before's, times the
  // share of the patients still followed who didn't relapse this month.
  type Patient = { months: number; relapsed: boolean };
  const kaplanMeier = (patients: Patient[]) => {
    let share = 1;
    return Array.from({ length: 37 }, (_, month) => {
      const followed = patients.filter(p => p.months >= month).length;
      const relapses = patients.filter(
        p => p.months === month && p.relapsed
      ).length;
      if (followed > 0) share *= 1 - relapses / followed;
      return share;
    });
  };
  const standard = kaplanMeier(group(14));
  const treated = kaplanMeier(group(26));

  return (
    <LineChart
      label="Patients free of relapse, standard treatment against the new one"
      data={standard.map((share, month) => ({
        month,
        standard: share,
        treated: treated[month],
      }))}
      dataKey="month"
      series={[
        { name: 'standard', label: 'Standard treatment', color: 'grey' },
        { name: 'treated', label: 'New treatment', color: 'link' },
      ]}
      referenceLines={[
        { y: 0.5, label: 'Median', labelPosition: 'insideBottomLeft' },
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisLabel="Months"
      yAxisProps={{ domain: [0, 1] }}
      curveType="stepAfter"
      hasDots={false}
      hasLegend
    />
  );
}
```

---

## Process Quality

### Pareto Chart

A made-up month of defects from a circuit board line, by cause, as bars from the most common down,
with a line that climbs through the share of all the defects the causes so far account for. The bars
rank the causes, and the line shows how few of them make up most of the problem, the ones a team
fixes first. Bars and a line on two axes is a composed chart's job, the counts on the left and the
share on the right. The chart writes every value with one `valueFormatter`, so the share is kept as
a whole number of percent, as its label says, and the right axis adds the sign to its ticks. The 80%
mark is a Recharts `ReferenceLine` passed as a child, with `yAxisId="right"` to set it against the
share's axis, since the chart's own `referenceLines` are drawn against the left one.

```tsx live
import { ReferenceLine } from 'recharts';

function example() {
  // A month's defects by cause.
  const defects = [
    { cause: 'Missing', count: 96 },
    { cause: 'Cold joint', count: 38 },
    { cause: 'Bridging', count: 142 },
    { cause: 'Scratched', count: 21 },
    { cause: 'Misaligned', count: 61 },
    { cause: 'Wrong part', count: 14 },
    { cause: 'Other', count: 11 },
  ];

  // From the most common cause down, each with the share of all defects it
  // and the causes before it account for, in percent.
  const total = defects.reduce((sum, defect) => sum + defect.count, 0);
  let sofar = 0;
  const causes = [...defects]
    .sort((a, b) => b.count - a.count)
    .map(defect => {
      sofar += defect.count;
      return { ...defect, share: Math.round((sofar / total) * 100) };
    });

  return (
    <ComposedChart
      label="Defects by cause, with the cumulative share of all defects"
      data={causes}
      dataKey="cause"
      series={[
        { name: 'count', label: 'Defects', color: 'danger', type: 'bar' },
        {
          name: 'share',
          label: 'Cumulative %',
          color: 'link',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      yAxisLabel="Defects"
      rightYAxisLabel="Cumulative share"
      rightYAxisProps={{
        domain: [0, 100],
        tickFormatter: (value: number) => `${value}%`,
      }}
      hasLegend
      height={340}
    >
      <ReferenceLine
        yAxisId="right"
        y={80}
        stroke="var(--bulma-text)"
        strokeDasharray="4 4"
        label={{
          value: '80%',
          position: 'insideTopRight',
          fill: 'var(--bulma-text)',
          fontSize: 12,
        }}
      />
    </ComposedChart>
  );
}
```

### Control Chart

Forty days of a made-up filling machine's average fill weight, with lines at the process mean and at
the control limits three standard deviations either side of it: an individuals chart, from
statistical process control. The mean and limits come from the first 25 days, while the machine ran
as it should, with the standard deviation estimated from the average change from one day to the
next, the moving range. A point inside the limits is the process varying as it always does, and a
point outside them says something has changed. Here the machine starts to drift late in the run, and
each day past a limit is ringed with a Recharts `ReferenceDot` passed as a child. The upper limit's
label stands on the line's start with `labelPosition`, clear of the drift that crosses its end.

```tsx live
import { ReferenceDot } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // weights on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(3);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // Each day's average fill in grams: 500 give or take 1, until the
  // machine starts to drift up after day 28.
  const days = Array.from({ length: 40 }, (_, i) => ({
    day: i + 1,
    weight:
      Math.round((500 + Math.max(0, i - 27) * 0.5 + normal(0, 1)) * 10) / 10,
  }));

  // The mean and the limits, from the first 25 days. The standard deviation
  // is the average moving range over 1.128, what an average range of two
  // draws from a normal distribution comes to, in standard deviations.
  const baseline = days.slice(0, 25).map(d => d.weight);
  const mean = baseline.reduce((sum, w) => sum + w, 0) / baseline.length;
  const movingRange =
    baseline
      .slice(1)
      .reduce((sum, w, i) => sum + Math.abs(w - baseline[i]), 0) /
    (baseline.length - 1);
  const sigma = movingRange / 1.128;
  const upper = mean + 3 * sigma;
  const lower = mean - 3 * sigma;
  const outside = days.filter(d => d.weight > upper || d.weight < lower);

  return (
    <LineChart
      label="Average fill weight by day, with control limits"
      description={`${outside.length} of the ${days.length} days fall outside the control limits.`}
      data={days}
      dataKey="day"
      series={[{ name: 'weight', label: 'Average fill', color: 'link' }]}
      referenceLines={[
        {
          y: upper,
          label: 'Upper limit',
          color: 'danger-50',
          labelPosition: 'insideBottomLeft',
        },
        { y: mean, label: 'Mean' },
        { y: lower, label: 'Lower limit', color: 'danger-50' },
      ]}
      valueFormatter={value => value.toFixed(1)}
      unit=" g"
      xAxisLabel="Day"
      yAxisProps={{ domain: [494, 508], tickCount: 8 }}
      curveType="linear"
      height={320}
    >
      {outside.map(d => (
        <ReferenceDot
          key={d.day}
          x={d.day}
          y={d.weight}
          r={7}
          fill="none"
          stroke="var(--bulma-danger)"
          strokeWidth={2}
        />
      ))}
    </LineChart>
  );
}
```
