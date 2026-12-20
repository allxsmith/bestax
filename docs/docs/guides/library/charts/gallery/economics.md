---
title: Economics
sidebar_label: Economics
sidebar_position: 7
description: GDP growth with recessions shaded, what drives inflation, unemployment against inflation, an interest rate path, the yield curve, an exchange rate, unemployment by group and a trade balance, drawn from invented figures.
---

# Economics

Charts for an economics newsletter, a central bank's report or a class on how an economy works:
where interest rates went, how fast the economy grew and when it shrank, what pushed prices up, and
how the country trades with the rest of the world. The country is Country A, its partners are
Countries B onward, and the central bank is just the central bank. Where an example needs a long run
of figures, a few lines of seeded random numbers add the noise and the example's own settings place
the events, such as when a downturn hits, so change a seed or a setting and the chart redraws.

:::note

Every figure on this page is made up to show the charts. None of it is real economic data, a
forecast or advice.

:::

---

## Interest Rates and Currencies

### The Yield Curve

What Country A's government bonds pay, in made-up yields from three months to thirty years, on four
dates. Each line is one date's curve, with the maturities along the bottom, so its shape is the
story: a normal curve rises, because lenders want more to tie money up for longer, and an inverted
one falls, because the market expects rates to come down. A year ago, the short end paid more than
the long end. The maturities sit evenly spaced, as yield curves are usually drawn, which gives the
short end the room it needs. Each curve comes from three numbers, as the Nelson-Siegel model draws
one: where long yields settle, how far short yields sit from them, and a hump in between.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 2,
  });
  const maturities = [
    { label: '3M', years: 0.25 },
    { label: '6M', years: 0.5 },
    { label: '1Y', years: 1 },
    { label: '2Y', years: 2 },
    { label: '3Y', years: 3 },
    { label: '5Y', years: 5 },
    { label: '7Y', years: 7 },
    { label: '10Y', years: 10 },
    { label: '20Y', years: 20 },
    { label: '30Y', years: 30 },
  ];
  // Long-run level, slope (short minus long) and hump, in points.
  const dates = [
    {
      name: 'threeYearsAgo',
      label: 'Three years ago',
      color: 'info',
      level: 3.1,
      slope: -2.8,
      hump: -0.6,
    },
    {
      name: 'twoYearsAgo',
      label: 'Two years ago',
      color: 'success',
      level: 3.6,
      slope: -1.4,
      hump: 0.5,
    },
    {
      name: 'aYearAgo',
      label: 'A year ago',
      color: 'danger',
      level: 4.0,
      slope: 1.4,
      hump: 0.3,
    },
    {
      name: 'today',
      label: 'Today',
      color: 'link',
      level: 4.3,
      slope: -0.5,
      hump: -0.4,
    },
  ];
  const yieldAt = (
    years: number,
    { level, slope, hump }: (typeof dates)[number]
  ) => {
    const scaled = years / 2;
    const fade = (1 - Math.exp(-scaled)) / scaled;
    return level + slope * fade + hump * (fade - Math.exp(-scaled));
  };

  const curves = maturities.map(maturity => {
    const row: Record<string, string | number> = { maturity: maturity.label };
    for (const date of dates) {
      row[date.name] = yieldAt(maturity.years, date) / 100;
    }
    return row;
  });

  return (
    <LineChart
      label="Government bond yields by maturity, on four dates"
      data={curves}
      dataKey="maturity"
      series={dates.map(({ name, label, color }) => ({ name, label, color }))}
      xAxisLabel="Maturity"
      valueFormatter={value => percent.format(value)}
      hasLegend
    />
  );
}
```

### Interest Rate Path

Eight years of a made-up central bank's policy rate, beside the inflation it's set against. The
rate is drawn as a step, `curveType: 'stepAfter'` on its series, because it holds flat from one
decision to the next and then jumps, and a smooth line would show it drifting between meetings
when it never did. Inflation is a smooth line, dashed, since it moves every month. The bank meets
every other month and follows a simple rule: aim for 2.5% while inflation is at its 2% target, a
point and a half more for each point inflation runs over it, and move toward that by half a point
at most. That rule is why the rate climbs in steps behind inflation, comes down slowly after it, and
settles a little above it.

```tsx live
function example() {
  const monthName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 2,
  });

  // Inflation, set at the start of each year and eased between.
  const everyYear = [1.7, 1.9, 2.8, 5.6, 4.4, 2.9, 2.3, 2.1, 2.0];
  const inflationIn = (month: number) => {
    const year = Math.floor(month / 12);
    const along = (1 - Math.cos((Math.PI * (month % 12)) / 12)) / 2;
    return everyYear[year] + (everyYear[year + 1] - everyYear[year]) * along;
  };

  let rate = 2;
  const months = Array.from({ length: 96 }, (_, month) => {
    const inflation = inflationIn(month);
    if (month % 2 === 0) {
      // The rule, in quarter points, half a point a meeting at most.
      const aim = Math.max(0.25, 2.5 + 1.5 * (inflation - 2));
      const move = Math.round((aim - rate) / 0.25) * 0.25;
      rate += Math.max(-0.5, Math.min(0.5, move));
    }
    return {
      month: monthName.format(Date.UTC(2017, month, 1)),
      rate: rate / 100,
      inflation: inflation / 100,
    };
  });

  return (
    <LineChart
      label="The central bank's policy rate and inflation, by month"
      data={months}
      dataKey="month"
      series={[
        {
          name: 'rate',
          label: 'Policy rate',
          color: 'link',
          curveType: 'stepAfter',
        },
        {
          name: 'inflation',
          label: 'Inflation',
          color: 'danger',
          strokeDasharray: '6 4',
        },
      ]}
      valueFormatter={value => percent.format(value)}
      hasDots={false}
      hasLegend
    />
  );
}
```

### Exchange Rate

Three months of a made-up currency pair as daily candles: X/Y, how many of a partner's Y one of
Country A's X buys. A candle
shows a day's open, high, low and close at once, so the quiet days and the wild ones look
different even when they close at the same rate. Currencies trade between banks rather than on one
exchange, with no single count of the volume, so the chart leaves out its volume pane. On the day
the central bank cuts its rate by surprise, X gets cheaper and X/Y drops, and a reference line marks
the day.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same rates
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(5);
  const rateFormat = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  });
  const dayName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // About three months of weekdays.
  const dates: string[] = [];
  for (
    const day = new Date('2025-09-01');
    dates.length < 65;
    day.setUTCDate(day.getUTCDate() + 1)
  ) {
    if (day.getUTCDay() % 6 !== 0) dates.push(dayName.format(day));
  }

  // Each day opens at the last close and moves up to half a percent
  // either way, with a slight upward drift. The surprise sends X/Y down
  // 1.5% in a day.
  const decisionDay = 44;
  let close = 1.0842;
  const days = dates.map((date, i) => {
    const open = close;
    const move = i === decisionDay ? -0.015 : (random() - 0.5) * 0.01 + 0.0003;
    close = open * (1 + move);
    return {
      date,
      open,
      high: Math.max(open, close) * (1 + random() * 0.002),
      low: Math.min(open, close) * (1 - random() * 0.002),
      close,
    };
  });

  return (
    <CandlestickChart
      label="Currency pair X/Y, three months of daily rates"
      data={days}
      dataKey={{
        x: 'date',
        open: 'open',
        high: 'high',
        low: 'low',
        close: 'close',
      }}
      referenceLines={[{ x: dates[decisionDay], label: 'Rate surprise' }]}
      valueFormatter={value => rateFormat.format(value)}
      xAxisProps={{ minTickGap: 24 }}
      height={320}
    />
  );
}
```

---

## Growth and Prices

### GDP Growth with Recessions

Thirty years of a made-up economy's growth, a bar a quarter, at an annual rate. Bars suit growth
because each quarter is its own measurement and the bars below zero, the quarters the economy
shrank, stand out at once. The grey bands are recessions, each a Recharts `ReferenceArea` imported
from `recharts` and passed as the chart's child. They aren't written in by hand: the example finds
every run of two or more quarters of shrinking output in the data, a common rule of thumb for a
recession, and shades it, and the `description` names them for a screen reader.

```tsx live
import { ReferenceArea } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed grows the same economy
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(42);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // Growth wanders around 2.5% a year. A shock takes points off it for
  // three quarters, and the economy bounces back the quarter after.
  const shocks = [10, 62, 87];
  const hit = [-4, -5.5, -3.5, 1.5];
  const quarters = Array.from({ length: 120 }, (_, i) => {
    const shock = shocks.find(start => i >= start && i < start + hit.length);
    const growth =
      2.5 + (random() - 0.5) * 2.4 + (shock === undefined ? 0 : hit[i - shock]);
    return {
      quarter: `${1996 + Math.floor(i / 4)} Q${(i % 4) + 1}`,
      growth: growth / 100,
    };
  });

  // A recession: two quarters of shrinking output in a row, or more.
  const shrank = quarters.map(({ growth }) => growth < 0);
  const recessions = shrank.flatMap((fell, i) => {
    if (!fell || shrank[i - 1]) return [];
    let end = i;
    while (shrank[end + 1]) end += 1;
    return end > i
      ? [{ from: quarters[i].quarter, to: quarters[end].quarter }]
      : [];
  });

  return (
    <BarChart
      label="Country A, quarterly GDP growth at an annual rate, with recessions shaded"
      description={
        recessions.length > 0
          ? `Recessions: ${recessions
              .map(({ from, to }) => `${from} to ${to}`)
              .join(', ')}.`
          : 'No recessions.'
      }
      data={quarters}
      dataKey="quarter"
      series={[{ name: 'growth', label: 'GDP growth', color: 'link' }]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{
        ticks: quarters
          .map(({ quarter }) => quarter)
          .filter(
            quarter => quarter.endsWith('0 Q1') || quarter.endsWith('5 Q1')
          ),
        tickFormatter: (quarter: string) => quarter.slice(0, 4),
      }}
    >
      {recessions.map(({ from, to }) => (
        <ReferenceArea
          key={from}
          x1={from}
          x2={to}
          fill="var(--bulma-text)"
          fillOpacity={0.12}
        />
      ))}
    </BarChart>
  );
}
```

### What Drives Inflation

Three years of a made-up country's inflation, split into the parts of the basket that caused it.
Each month's bar stacks how many points of the headline rate came from energy, food, goods, housing
and services, and the line is the headline rate itself, the sum of the parts. A part that pulled
prices down, such as energy once its spike unwinds, stacks below zero. Recharts' own
`stackOffset="sign"`, passed through `chartProps`, is what stacks the negative parts down from zero
rather than onto the positive ones. `referenceLines` marks the central bank's 2% target. Each
part's contribution is set every six months and eased between, with a little seeded noise on top,
so each array reads like the story of that part of the basket.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same months
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(3);
  const monthName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // Each part's contribution in points of the headline rate, every six
  // months from the first month to the last.
  const parts = [
    {
      name: 'energy',
      label: 'Energy',
      color: 'warning',
      every6: [0.3, 2.1, 1.4, 0.1, -0.8, -0.5, -0.2],
    },
    {
      name: 'food',
      label: 'Food',
      color: 'success',
      every6: [0.3, 0.7, 1.2, 0.9, 0.5, 0.3, 0.3],
    },
    {
      name: 'goods',
      label: 'Goods',
      color: 'info',
      every6: [0.4, 1.0, 1.1, 0.5, 0, -0.3, -0.2],
    },
    {
      name: 'housing',
      label: 'Housing',
      color: 'link',
      every6: [0.6, 0.8, 1.1, 1.4, 1.5, 1.3, 1.2],
    },
    {
      name: 'services',
      label: 'Services',
      color: 'primary',
      every6: [0.6, 0.8, 1.1, 1.5, 1.6, 1.4, 1.2],
    },
  ];
  // A cosine ease from one setting to the next, so the parts turn smoothly.
  const at = (every6: number[], month: number) => {
    const step = Math.min(Math.floor(month / 6), every6.length - 2);
    const along = (1 - Math.cos((Math.PI * (month - step * 6)) / 6)) / 2;
    return every6[step] + (every6[step + 1] - every6[step]) * along;
  };

  const months = Array.from({ length: 37 }, (_, month) => {
    const row: Record<string, string | number> = {
      month: monthName.format(Date.UTC(2023, month, 1)),
    };
    let headline = 0;
    for (const part of parts) {
      const points = at(part.every6, month) + (random() - 0.5) * 0.16;
      row[part.name] = points / 100;
      headline += points;
    }
    row.headline = headline / 100;
    return row;
  });

  return (
    <ComposedChart
      label="Country A, annual inflation and what drove it, by month"
      data={months}
      dataKey="month"
      series={[
        ...parts.map(({ name, label, color }) => ({
          name,
          label,
          color,
          type: 'bar' as const,
          stackId: 'parts',
        })),
        { name: 'headline', label: 'Headline inflation', color: 'danger' },
      ]}
      chartProps={{ stackOffset: 'sign' }}
      referenceLines={[{ y: 0.02, label: 'Target' }]}
      valueFormatter={value => percent.format(value)}
      hasDots={false}
      hasLegend
      height={360}
    />
  );
}
```

### Unemployment Against Inflation

Twenty years of a made-up economy, each year a point placed by its unemployment rate across and its
inflation up, with a line joining the years in order. When jobs are scarce, prices tend to rise more
slowly, so the points lean from top left to bottom right, but the line shows the economy doesn't
slide along one curve: it loops, as each downturn throws people out of work and inflation takes a
year or so to follow. A scatter chart suits it because both values are measurements and neither
causes the other on its own. Recharts' own `line` prop on the `Scatter`, passed through
`scatterProps`, draws the line, and two Recharts `ReferenceDot`s, imported from `recharts` and
passed as the chart's children, label the first year and the last. `nameKey` names each point by
its year, in the tooltip and in the data table.

```tsx live
import { ReferenceDot } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same years
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(23);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // Unemployment eases from 5.6% to settle at 4.4%. A downturn puts
  // people out of work fast and they find it again slowly. Inflation runs
  // above 2% when last year's unemployment was below 5%, and under it
  // when it was above.
  const downturns = [
    { year: 4, jump: 3.8 },
    { year: 16, jump: 2.4 },
  ];
  const unemployment = Array.from({ length: 20 }, (_, i) => {
    const out = downturns.reduce(
      (sum, { year, jump }) =>
        i < year ? sum : sum + jump * Math.exp(-(i - year) / 3),
      0
    );
    const settled = Math.max(4.4, 5.6 - 0.6 * i);
    return settled + out + (random() - 0.5) * 0.4;
  });
  const years = unemployment.map((rate, i) => {
    const lastYear = unemployment[i - 1] ?? rate;
    const inflation = 2 - 0.55 * (lastYear - 5) + (random() - 0.5) * 0.6;
    return {
      year: String(2006 + i),
      unemployment: rate / 100,
      inflation: inflation / 100,
    };
  });
  const first = years[0];
  const last = years[years.length - 1];
  const yearLabel = (value: string) => ({
    value,
    position: 'top' as const,
    fill: 'var(--bulma-text)',
    fontSize: 12,
  });

  return (
    <ScatterChart
      label="Country A, unemployment against inflation, by year"
      series={[{ name: 'years', label: 'Year', data: years, color: 'link' }]}
      dataKey={{ x: 'unemployment', y: 'inflation' }}
      nameKey="year"
      xAxisLabel="Unemployment"
      yAxisLabel="Inflation"
      xValueFormatter={value => percent.format(value)}
      valueFormatter={value => percent.format(value)}
      // A tick at each whole percent. An axis still widens to fit a point
      // past its domain, so a new seed can't push one off the chart.
      xAxisProps={{
        domain: [0.04, 0.09],
        ticks: [0.04, 0.05, 0.06, 0.07, 0.08, 0.09],
      }}
      yAxisProps={{ domain: [0, 0.03], ticks: [0, 0.01, 0.02, 0.03] }}
      scatterProps={{
        line: { stroke: 'var(--bulma-link)', strokeWidth: 1.5 },
      }}
      height={360}
    >
      <ReferenceDot
        x={first.unemployment}
        y={first.inflation}
        r={0}
        label={yearLabel(first.year)}
      />
      <ReferenceDot
        x={last.unemployment}
        y={last.inflation}
        r={0}
        label={yearLabel(last.year)}
      />
    </ScatterChart>
  );
}
```

---

## Jobs and Trade

### Unemployment by Group

Ten years of a made-up country's unemployment rate for four groups, by how far each went in
school, through one downturn. One line a group, sharing an axis, shows both how far apart the
groups sit and that they move together: every rate climbs when the downturn hits, but the least
schooled climb furthest and the gap between the groups widens before it closes again.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same months
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(23);
  const monthName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // Each group's usual rate, and how many points the downturn adds at its
  // worst.
  const groups = [
    {
      name: 'noDiploma',
      label: 'No high school diploma',
      color: 'danger',
      usual: 7.4,
      worst: 6.8,
    },
    {
      name: 'highSchool',
      label: 'High school',
      color: 'warning',
      usual: 4.9,
      worst: 4.6,
    },
    {
      name: 'someCollege',
      label: 'Some college',
      color: 'success',
      usual: 4.1,
      worst: 3.7,
    },
    {
      name: 'degree',
      label: "Bachelor's degree or more",
      color: 'link',
      usual: 2.4,
      worst: 2.1,
    },
  ];
  // The downturn hits in month 40, takes six months to reach its worst,
  // then fades over the next few years.
  const downturn = (month: number) => {
    const since = month - 40;
    if (since < 0) return 0;
    return since < 6 ? since / 6 : Math.exp(-(since - 6) / 20);
  };

  const months = Array.from({ length: 120 }, (_, month) => {
    const row: Record<string, string | number> = {
      month: monthName.format(Date.UTC(2015, month, 1)),
    };
    for (const group of groups) {
      const rate =
        group.usual + group.worst * downturn(month) + (random() - 0.5) * 0.3;
      row[group.name] = rate / 100;
    }
    return row;
  });

  return (
    <LineChart
      label="Country A, unemployment rate by education, by month"
      data={months}
      dataKey="month"
      series={groups.map(({ name, label, color }) => ({ name, label, color }))}
      valueFormatter={value => percent.format(value)}
      hasDots={false}
      hasLegend
      height={360}
    />
  );
}
```

### Trade Balance

A made-up country's trade with its largest partners over a year: what it sold to each, drawn up
from zero, and what it bought from each, drawn down. Beside each pair, a bar of its own gives the
balance, exports less imports, so a surplus stands up and a deficit hangs down. The imports are
negative in the data, since they count against the balance, and Recharts' own `stackOffset="sign"`,
passed through `chartProps`, stacks them down from zero beneath the exports. The partners are
sorted by their balance, surplus first.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  });
  // Billions of dollars over the year, the imports as negatives.
  const trade = [
    { partner: 'Country B', exports: 182, imports: -141 },
    { partner: 'Country C', exports: 96, imports: -158 },
    { partner: 'Country D', exports: 121, imports: -87 },
    { partner: 'Country E', exports: 64, imports: -71 },
    { partner: 'Country F', exports: 58, imports: -22 },
    { partner: 'Country G', exports: 33, imports: -67 },
    { partner: 'Country H', exports: 41, imports: -38 },
    { partner: 'Country I', exports: 19, imports: -45 },
  ]
    .map(row => ({ ...row, balance: row.exports + row.imports }))
    .sort((a, b) => b.balance - a.balance);

  return (
    <BarChart
      label="Country A, trade by partner over the year"
      data={trade}
      dataKey="partner"
      series={[
        { name: 'exports', label: 'Exports', color: 'link', stackId: 'trade' },
        { name: 'imports', label: 'Imports', color: 'info', stackId: 'trade' },
        { name: 'balance', label: 'Balance', color: 'grey' },
      ]}
      chartProps={{ stackOffset: 'sign' }}
      valueFormatter={value => dollars.format(value * 1e9)}
      hasLegend
      height={360}
    />
  );
}
```
