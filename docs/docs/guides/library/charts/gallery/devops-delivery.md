---
title: 'Engineering and DevOps: Delivery'
sidebar_label: 'DevOps: Delivery'
sidebar_position: 4.5
description: DORA metrics, CI pipeline time by stage, a build time control chart, a sprint burndown, cumulative flow, pull request cycle time, code hotspots, flaky tests and cloud cost by service.
---

# Engineering and DevOps: Delivery

Charts for an engineering team's dashboard or its retrospective: how work moves through a sprint and
through review, how often the team ships and how long a change takes to get out, where a build
spends its minutes, which code changes most, which tests can't be trusted, and what the cloud bill
pays for. Where an example needs a long series, a few lines of seeded random numbers make it, so
change the seed or the numbers around it and the chart redraws with a new team.
[Reliability](./devops-reliability.md) has the other half of the genre.

:::note

The team, its code and every number on this page are made up to show the charts. They are not advice
for running a team.

:::

---

## Planning and Flow

### Sprint Burndown

A two-week sprint's story points left at the end of each working day, against a dashed line that
falls evenly to zero. Above the line the sprint is behind, and below it ahead. The line here climbs
on day 6, when six points of new work join the sprint, and the sprint ends with five points undone,
which the gap at the end shows.

```tsx live
function example() {
  // The points left at the start, then at the end of each working day.
  const left = [40, 38, 35, 35, 30, 27, 33, 28, 21, 13, 5];

  return (
    <LineChart
      label="Sprint burndown, story points left"
      data={left.map((points, day) => ({
        day: day === 0 ? 'Start' : `Day ${day}`,
        points,
        ideal: 40 - (40 / 10) * day,
      }))}
      dataKey="day"
      series={[
        { name: 'points', label: 'Points left', color: 'link' },
        {
          name: 'ideal',
          label: 'Even pace',
          color: 'grey',
          strokeDasharray: '6 4',
        },
      ]}
      curveType="linear"
      hasLegend
    />
  );
}
```

### Cumulative Flow

Six weeks of a team's board, each working day's items stacked by where they stood: done at the
bottom, then in review, in progress and to do. The top edge is every item the board has taken in,
and the thickness of each band is the work in that state, so a band that swells is a stage where
work piles up. In the fourth week the team's reviewers are away: the done band goes flat and the
review band swells until they return. The areas are filled flat, since a fade would blur where one
band ends and the next begins.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same board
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
  const dateOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // Each day the reviewers pass up to three items, the team readies one to
  // three for review, starts new work while fewer than six items are in
  // progress, and takes up to three new items onto the board.
  let todo = 24;
  let doing = 0;
  let review = 0;
  let done = 0;
  const days = Array.from({ length: 30 }, (_, day) => {
    const passed = Math.min(review, day >= 15 && day < 20 ? 0 : 3);
    review -= passed;
    done += passed;
    const readied = Math.min(doing, 1 + Math.floor(random() * 3));
    doing -= readied;
    review += readied;
    const started = Math.min(todo, 6 - doing);
    todo -= started;
    doing += started;
    todo += Math.floor(random() * 4);
    // Monday to Friday, from Monday, October 5.
    const date = Date.UTC(2026, 9, 5 + Math.floor(day / 5) * 7 + (day % 5));
    return { date: dateOf.format(date), done, review, doing, todo };
  });

  return (
    <AreaChart
      label="Cumulative flow of the team's board, last six weeks"
      type="stacked"
      data={days}
      dataKey="date"
      series={[
        { name: 'done', label: 'Done', color: 'success' },
        { name: 'review', label: 'In review', color: 'warning' },
        { name: 'doing', label: 'In progress', color: 'link' },
        { name: 'todo', label: 'To do', color: 'grey-light' },
      ]}
      hasGradient={false}
      fillOpacity={0.6}
      xAxisProps={{ minTickGap: 24 }}
      hasLegend
    />
  );
}
```

### Pull Request Cycle Time

A team's recent pull requests, each a bar of the hours it spent waiting for a reviewer, in review,
and merging once approved. Stacked bars split each one's time into its stages, and run across with
`orientation="vertical"` so the numbers fit down the side. A review takes a few hours, so the long
bars are the long waits: #2207 waited for a reviewer over a long weekend.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same pull
  // requests on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(15);
  const tenths = (value: number) => Math.round(value * 10) / 10;

  // Most wait a few hours for a reviewer, a few wait most of a day, and
  // multiplying two random numbers makes the short waits the common ones.
  const pulls = Array.from({ length: 15 }, (_, i) => {
    const number = 2196 + i;
    return {
      pull: `#${number}`,
      waiting: tenths(number === 2207 ? 62 : random() * random() * 24),
      review: tenths(0.5 + random() * 6),
      merging: tenths(0.2 + random() * 1.5),
    };
  });

  return (
    <BarChart
      label="Hours to merge, last 15 pull requests"
      orientation="vertical"
      type="stacked"
      grid="vertical"
      data={pulls}
      dataKey="pull"
      series={[
        { name: 'waiting', label: 'Waiting for review', color: 'grey' },
        { name: 'review', label: 'In review', color: 'link' },
        { name: 'merging', label: 'Merging', color: 'success' },
      ]}
      valueFormatter={value => `${value} h`}
      hasLegend
      height={420}
    />
  );
}
```

---

## Shipping

### DORA Metrics

The measures DORA's research ties to how well a team delivers, over twelve weeks: how often it
deploys, how long a change takes from commit to production, what share of its deploys fail, and how
long service takes to come back when one does. Each gets the chart that suits it, side by side in
Bulma [`Columns`](../../../../api/columns/columns.md): bars for a count each week, a line for a time
that trends, a half-ring gauge for one share over the whole span, and bars again for the restore
times, which leave a gap in a week with nothing to restore. `showLabel` puts each chart's name above
it, and the gauge's name carries its figure, which a thin slice of ring is hard to read. Recharts'
`cy` and `innerRadius`, passed through `chartProps`, center the half ring in its box and narrow it
to a band.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same weeks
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
  const hours = (value: number) => `${value} h`;

  // 6 to 14 deploys a week, about one in twelve of which fails, and
  // changes that reach production faster as the team splits up its big
  // pull requests.
  const weeks = Array.from({ length: 12 }, (_, i) => {
    const deploys = 6 + Math.floor(random() * 9);
    let failures = 0;
    for (let deploy = 0; deploy < deploys; deploy++) {
      if (random() < 0.08) failures++;
    }
    return {
      week: `Week ${i + 1}`,
      deploys,
      failures,
      leadTime: Math.round((40 - i * 2 + random() * 8) * 10) / 10,
      restore: failures ? Math.round((0.5 + random() * 3) * 10) / 10 : null,
    };
  });
  const total = (key: 'deploys' | 'failures') =>
    weeks.reduce((sum, week) => sum + week[key], 0);
  const failureRate = Math.round((total('failures') / total('deploys')) * 100);

  return (
    <Columns isMultiline>
      <Column size="half">
        <BarChart
          label="Deployment frequency, deploys a week"
          showLabel
          data={weeks}
          dataKey="week"
          series={[{ name: 'deploys', label: 'Deploys', color: 'link' }]}
          height={200}
        />
      </Column>
      <Column size="half">
        <LineChart
          label="Lead time for changes, median hours"
          showLabel
          data={weeks}
          dataKey="week"
          series={[{ name: 'leadTime', label: 'Lead time', color: 'primary' }]}
          valueFormatter={hours}
          height={200}
        />
      </Column>
      <Column size="half">
        <RadialBarChart
          label={`Change failure rate, ${failureRate}% of deploys`}
          showLabel
          data={[
            {
              name: 'Deploys that failed',
              value: failureRate,
              color: 'danger',
            },
          ]}
          max={100}
          unit="%"
          startAngle={180}
          endAngle={0}
          chartProps={{ cy: '75%', innerRadius: '60%' }}
          height={200}
        />
      </Column>
      <Column size="half">
        <BarChart
          label="Time to restore service, hours"
          showLabel
          data={weeks}
          dataKey="week"
          series={[
            { name: 'restore', label: 'Time to restore', color: 'warning' },
          ]}
          valueFormatter={hours}
          yAxisProps={{ allowDecimals: false }}
          height={200}
        />
      </Column>
    </Columns>
  );
}
```

### CI Pipeline Time by Stage

The last twenty builds of one pipeline, each a bar stacked from the minutes of its stages, with a
reference line at the 15 minutes the team allows a build. Stacking shows the total and what makes it
up at once: the tests take the longest in a usual build, and the one build over budget missed the
dependency cache and spent its extra minutes installing. The `description` gives the budget to a
screen reader, since the data table lists the stages alone.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same builds
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(12);
  const tenths = (value: number) => Math.round(value * 10) / 10;
  const budget = 15;

  // Each stage's minutes, give or take. Build 1214 missed the dependency
  // cache, so its install ran from scratch.
  const builds = Array.from({ length: 20 }, (_, i) => {
    const id = 1201 + i;
    return {
      build: `#${id}`,
      install: tenths(id === 1214 ? 6.5 : 0.8 + random() * 0.6),
      lint: tenths(1 + random() * 0.4),
      test: tenths(5 + random() * 2),
      package: tenths(1.8 + random() * 0.6),
      deploy: tenths(2 + random()),
    };
  });

  return (
    <BarChart
      label="CI pipeline minutes by stage, last 20 builds"
      description={`The team allows a build ${budget} minutes.`}
      type="stacked"
      data={builds}
      dataKey="build"
      series={[
        { name: 'install', label: 'Install', color: 'grey' },
        { name: 'lint', label: 'Lint', color: 'info' },
        { name: 'test', label: 'Test', color: 'link' },
        { name: 'package', label: 'Package', color: 'primary' },
        { name: 'deploy', label: 'Deploy', color: 'success' },
      ]}
      referenceLines={[{ y: budget, label: `Budget: ${budget} min` }]}
      valueFormatter={value => `${value} min`}
      hasLegend
    />
  );
}
```

### Build Time Control Chart

Fifty builds' times in order, with the reference lines of a control chart: the mean of the first
thirty builds, and three standard deviations either side of it. A build between the limits is the
usual noise, so nobody needs to chase it, and a run of builds above the upper one is a change worth
finding. Here a new test suite lands at build 2438 and every build after it runs about two minutes
longer. `yAxisProps` sets the axis to take in both limits, with a tick on every minute, and the
`description` gives their values.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same builds
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(50);
  const minutes = (value: number) => `${value.toFixed(1)} min`;

  // About 8 minutes a build. The sum of three random numbers clusters
  // around its middle, a rough bell curve, for the noise.
  const builds = Array.from({ length: 50 }, (_, i) => {
    const noise = random() + random() + random() - 1.5;
    const time = 8 + noise * 0.8 + (i >= 37 ? 2 : 0);
    return { build: `#${2401 + i}`, minutes: Math.round(time * 10) / 10 };
  });

  // The limits come from the builds before the change.
  const baseline = builds.slice(0, 30).map(build => build.minutes);
  const mean = baseline.reduce((sum, time) => sum + time, 0) / baseline.length;
  const sigma = Math.sqrt(
    baseline.reduce((sum, time) => sum + (time - mean) ** 2, 0) /
      (baseline.length - 1)
  );
  const upper = mean + 3 * sigma;
  const lower = mean - 3 * sigma;
  const slowest = Math.max(...builds.map(build => build.minutes));
  // A whole minute at each end, with a tick on every minute between.
  const low = Math.floor(lower - sigma);
  const high = Math.ceil(Math.max(upper, slowest));

  return (
    <LineChart
      label="Build minutes, last 50 builds, with control limits"
      description={`The mean is ${minutes(mean)}, and the control limits are ${minutes(lower)} and ${minutes(upper)}.`}
      data={builds}
      dataKey="build"
      series={[{ name: 'minutes', label: 'Build time', color: 'link' }]}
      referenceLines={[
        { y: upper, label: 'Upper limit', color: 'danger' },
        { y: mean, label: 'Mean' },
        { y: lower, label: 'Lower limit', color: 'danger' },
      ]}
      valueFormatter={minutes}
      yAxisProps={{ domain: [low, high], tickCount: high - low + 1, width: 70 }}
      curveType="linear"
      xAxisProps={{ minTickGap: 24 }}
    />
  );
}
```

---

## Code and Costs

### Code Hotspots

The files of a made-up shop's code, each a bubble placed by how often it changed in the last 90 days
and how complex it is, and sized by its lines. Code that is both complex and often changed is where
bugs tend to gather, so the files past both reference lines are the hotspots, the first place to
spend a refactor, colored and shaped apart from the rest. The tooltip names each file.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same files
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(44);
  const folders = ['billing', 'auth', 'search', 'cart', 'shipping'];
  const names = [
    'index',
    'api',
    'models',
    'rules',
    'handlers',
    'validate',
    'store',
    'jobs',
  ];

  // Longer files tend to be more complex, and some complex ones change
  // often: past 20 commits and a complexity of 30, a file is a hotspot.
  const files = folders.flatMap(folder =>
    names.map(name => {
      const lines = Math.round(80 + random() ** 2 * 1400);
      const complexity = Math.round(lines / 40 + random() * 15);
      const busy = complexity > 30 && random() < 0.5;
      return {
        path: `src/${folder}/${name}.ts`,
        commits: Math.round(
          random() ** 2 * 25 + (busy ? 15 + random() * 25 : 0)
        ),
        complexity,
        lines,
      };
    })
  );
  const isHotspot = (file: (typeof files)[number]) =>
    file.commits > 20 && file.complexity > 30;

  return (
    <ScatterChart
      label="Files by commits and complexity, sized by lines"
      description="A file past 20 commits and a complexity of 30 is a hotspot."
      dataKey={{ x: 'commits', y: 'complexity', z: 'lines' }}
      nameKey="path"
      // The hotspots come last, so they draw over the other files.
      series={[
        {
          name: 'others',
          label: 'Other files',
          color: 'link',
          data: files.filter(file => !isHotspot(file)),
        },
        {
          name: 'hotspots',
          label: 'Hotspots',
          color: 'danger',
          shape: 'diamond',
          data: files.filter(isHotspot),
        },
      ]}
      referenceLines={[{ x: 20 }, { y: 30 }]}
      xAxisLabel="Commits, last 90 days"
      yAxisLabel="Complexity"
      zAxisLabel="Lines"
      pointSizeRange={[30, 500]}
      scatterProps={{ fillOpacity: 0.7 }}
      labels={{ name: 'File' }}
      hasLegend
      height={360}
    />
  );
}
```

### Flaky Tests

A test suite's recent runs, test by test, each cell a pass or a fail. A grid of test against run
tells a flaky test from a broken one: a flaky test fails now and then with nothing changed, a
scatter of red along its row, and a broken one turns red from one run on and stays red. The value is
0 for a pass and 1 for a fail, on a scale from a faint tint up to `danger`, so a fail stands out by
its lightness as well as its color, and `valueFormatter` writes the words. A run that skipped a test
leaves its cell empty, which `labels` calls Skipped, and `yCategories` sorts the tests with the most
failures to the top. On a narrow screen the test names take much of the width and the cells narrow
to slivers, which still show each row's pattern, and the tooltip and the data table give each run's
result.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same runs
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(30);
  const tests = [
    'login: redirects home',
    'login: rejects password',
    'login: locks account',
    'signup: sends email',
    'cart: adds item',
    'cart: removes item',
    'cart: applies coupon',
    'cart: totals tax',
    'checkout: charges card',
    'checkout: handles decline',
    'checkout: sends receipt',
    'search: finds by name',
    'search: paginates',
    'search: suggests',
    'orders: lists history',
    'orders: cancels',
    'orders: refunds',
    'profile: updates email',
    'profile: uploads avatar',
    'admin: exports CSV',
  ];
  // How often each flaky test fails, and the run the refund test broke at.
  const flaky: Record<string, number> = {
    'cart: applies coupon': 0.3,
    'checkout: sends receipt': 0.2,
    'search: suggests': 0.15,
  };
  const brokenFrom = 22;

  const cells = tests.flatMap(test =>
    Array.from({ length: 30 }, (_, i) => {
      const run = i + 1;
      const broken = test === 'orders: refunds' && run >= brokenFrom;
      const failed = broken || random() < (flaky[test] ?? 0);
      // About one run in thirty skips a test.
      return { test, run, result: random() < 0.03 ? null : Number(failed) };
    })
  );
  const failures = (test: string) =>
    cells.filter(cell => cell.test === test && cell.result === 1).length;

  return (
    <Heatmap
      label="Test results, last 30 runs"
      data={cells}
      dataKey={{ x: 'run', y: 'test', value: 'result' }}
      yCategories={[...tests].sort((a, b) => failures(b) - failures(a))}
      highColor="danger"
      domain={[0, 1]}
      valueLabel="Result"
      valueFormatter={value => (value === 1 ? 'Fail' : 'Pass')}
      labels={{ empty: 'Skipped' }}
      xAxisLabel="Run"
      yAxisLabel="Test"
      yAxisProps={{ width: 180 }}
      height={560}
    />
  );
}
```

### Cloud Cost by Service

A month's cloud bill, split by account and then by service. A treemap sizes each tile by what it
cost, so the accounts that cost most take the most room. `type="nest"` draws one level at a time:
the accounts first, each marked ›, and choosing one, with the pointer or with Enter once Tab has
reached it, draws its services in its place, with a breadcrumb above to go back. The data table
lists every account and service either way.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const accounts = [
    {
      name: 'Production',
      color: 'link',
      children: [
        { name: 'Compute', value: 48_200 },
        { name: 'Database', value: 31_500 },
        { name: 'Network', value: 12_400 },
        { name: 'Storage', value: 9_800 },
        { name: 'Logs and metrics', value: 7_600 },
      ],
    },
    {
      name: 'Data platform',
      color: 'primary',
      children: [
        { name: 'Warehouse', value: 22_800 },
        { name: 'Batch jobs', value: 14_100 },
        { name: 'Storage', value: 11_200 },
      ],
    },
    {
      name: 'Staging',
      color: 'info',
      children: [
        { name: 'Compute', value: 8_400 },
        { name: 'Database', value: 4_100 },
        { name: 'Storage', value: 1_200 },
      ],
    },
    {
      name: 'Shared',
      color: 'grey',
      children: [
        { name: 'CI runners', value: 6_200 },
        { name: 'Backups', value: 3_400 },
        { name: 'DNS and CDN', value: 2_100 },
        { name: 'Registry', value: 900 },
      ],
    },
  ];

  return (
    <Treemap
      label="Cloud cost by account and service, last month"
      data={accounts}
      type="nest"
      valueFormatter={value => dollars.format(value)}
      height={360}
    />
  );
}
```
