---
title: 'Engineering and DevOps: Reliability'
sidebar_label: 'DevOps: Reliability'
sidebar_position: 4
description: Latency percentiles against an SLO, a latency heatmap, traffic against errors, an error budget burn-down, request flow through services, autoscaling, consumer lag, load test saturation, alert noise and on-call pages by hour.
---

# Engineering and DevOps: Reliability

Charts for a service's dashboard, an on-call handover or an incident review: how fast a service
answers and how often it fails, how much of its error budget is left, where its requests go, how it
copes with a spike, and when the pager goes off. Where an example needs a long series, a few lines
of seeded random numbers make it, so change the seed or the numbers around it and the chart redraws
with a new day. [Delivery](./devops-delivery.md) has the other half of the genre.

:::note

The services and every number on this page are made up to show the charts. They are not advice for
running a service.

:::

---

## Errors and Latency

### SLO Error Budget Burn-Down

A 99.9% availability objective over 30 days leaves 0.1% of the month to fail in, about 43 minutes of
full outage: the error budget. A line of the budget left each day, against a dashed line of an even
burn, shows whether the month is on course. Stray errors spend a little every day, and two incidents
spend much of it, each shaded with a Recharts `ReferenceArea`, imported from `recharts` and passed
as the chart's child. The bands and the `description`, which names the incidents for a screen
reader, are drawn from the `incidents` list, so an incident moved to another day takes its band with
it.

```tsx live
import { ReferenceArea } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // errors on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(999);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  // The budget in minutes of full outage, and the day of the month each
  // incident happened and the minutes it spent.
  const budget = 30 * 24 * 60 * (1 - 0.999);
  const incidents = [
    { day: 9, minutes: 14, name: 'Failover' },
    { day: 21, minutes: 11, name: 'Config push' },
  ];
  let spent = 0;
  const days = Array.from({ length: 30 }, (_, i) => {
    const incident = incidents.find(({ day }) => day === i + 1);
    spent += 0.2 + random() * 0.5 + (incident?.minutes ?? 0);
    return {
      day: `Nov ${i + 1}`,
      left: 1 - spent / budget,
      even: 1 - (i + 1) / 30,
    };
  });

  return (
    <LineChart
      label="Checkout API error budget left, November, at 99.9%"
      description={`Incidents spent much of the budget: ${incidents
        .map(({ day, name }) => `${name} on November ${day}`)
        .join(', ')}.`}
      data={days}
      dataKey="day"
      series={[
        { name: 'left', label: 'Budget left', color: 'link' },
        {
          name: 'even',
          label: 'Even burn',
          color: 'grey',
          strokeDasharray: '6 4',
        },
      ]}
      valueFormatter={value => percent.format(value)}
      yAxisProps={{ domain: [0, 1] }}
      curveType="linear"
      hasDots={false}
      hasLegend
    >
      {incidents.map(({ day, name }) => (
        // From the day before to the day itself, where the line drops.
        <ReferenceArea
          key={day}
          x1={`Nov ${Math.max(1, day - 1)}`}
          x2={`Nov ${day}`}
          fill="var(--bulma-danger)"
          fillOpacity={0.15}
          label={{
            value: name,
            position: 'insideTop',
            fill: 'var(--bulma-text)',
            fontSize: 12,
          }}
        />
      ))}
    </LineChart>
  );
}
```

### Traffic Against Error Rate

A day of requests by the hour, as bars, and the share of them that failed with a 5xx error, as a
line on its own axis on the right. An error rate means little without the traffic behind it: the
same 2% fails far more requests in the busiest hour than in the quietest. The two share one
`valueFormatter`, so the error rate's unit goes in its label.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // traffic on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(5);
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  // Quiet overnight and busiest in the afternoon. Most hours fail about
  // 0.2% of requests; the 16:00 deploy sends that up until it's rolled back.
  const afterDeploy: Record<number, number> = { 16: 2.4, 17: 0.9 };
  const hours = Array.from({ length: 24 }, (_, hour) => {
    const busy = (1 - Math.cos(((hour - 3) / 24) * 2 * Math.PI)) / 2;
    return {
      hour: `${String(hour).padStart(2, '0')}:00`,
      requests: Math.round((40_000 + 180_000 * busy) * (0.9 + random() * 0.2)),
      errors: afterDeploy[hour] ?? Math.round((0.1 + random() * 0.2) * 10) / 10,
    };
  });

  return (
    <ComposedChart
      label="Checkout API requests and 5xx error rate, by hour"
      data={hours}
      dataKey="hour"
      series={[
        { name: 'requests', label: 'Requests', color: 'link', type: 'bar' },
        {
          name: 'errors',
          label: '5xx rate (%)',
          color: 'danger',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      yAxisLabel="Requests"
      rightYAxisLabel="5xx rate (%)"
      valueFormatter={value => compact.format(value)}
      hasLegend
    />
  );
}
```

### Latency Percentiles with an SLO Line

A day of a checkout API's response times in 5-minute buckets, as three percentiles: the p50 is the
time half the requests beat, and the p99 the time all but one in a hundred beat. Lines suit a long
series like this one, and a reference line marks the service level objective, a p99 under 300 ms, so
the half hour a slow database query pushed the p99 over it stands out. The `description` gives the
objective to a screen reader, since the data table lists the percentiles alone.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // latencies on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(300);
  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  // Latency rises with the day's traffic, which peaks mid-afternoon, and a
  // slow database query stalls the slowest requests for half an hour from
  // 14:00.
  const buckets = Array.from({ length: 288 }, (_, i) => {
    const hour = i / 12;
    const busy = (1 - Math.cos(((hour - 3) / 24) * 2 * Math.PI)) / 2;
    const stall = hour >= 14 && hour < 14.5 ? 1.6 : 1;
    const p50 = 50 + 25 * busy + random() * 6;
    const p95 = p50 * (1.9 + random() * 0.2);
    const p99 = p95 * (1.3 + random() * 0.15) * stall;
    return { time: clock(i * 5), p50, p95, p99 };
  });

  return (
    <LineChart
      label="Checkout API latency percentiles, last 24 hours"
      description="The objective is a p99 under 300 ms."
      data={buckets}
      dataKey="time"
      series={[
        { name: 'p50', label: 'p50', color: 'primary' },
        { name: 'p95', label: 'p95', color: 'link' },
        { name: 'p99', label: 'p99', color: 'danger' },
      ]}
      referenceLines={[{ y: 300, label: 'SLO: p99 under 300 ms' }]}
      valueFormatter={value => `${Math.round(value)} ms`}
      yAxisProps={{ domain: [0, 400] }}
      hasDots={false}
      strokeWidth={1.5}
      xAxisProps={{
        // A tick every 4 hours, which the axis thins out on a narrow screen.
        ticks: buckets.filter((_, i) => i % 48 === 0).map(row => row.time),
      }}
      hasLegend
    />
  );
}
```

### Latency Heatmap

Six hours of a checkout API's requests, each column ten minutes of them counted by how long they
took. Percentile lines boil each column down to a few numbers; a heatmap keeps the whole spread, so
a second hump of slow requests shows as its own band rather than as a nudge in the p99. Here a slow
dependency moves a share of the requests up the scale for forty minutes from 14:00. `yCategories`
puts the slowest bucket at the top.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // requests on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(64);
  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  const buckets = [
    'Under 50 ms',
    '50–100 ms',
    '100–200 ms',
    '200–400 ms',
    '400–800 ms',
    '800 ms or more',
  ];
  // The share of requests in each bucket, fastest first: as usual, and
  // while the dependency is slow.
  const usual = [0.3, 0.42, 0.18, 0.07, 0.02, 0.01];
  const slow = [0.12, 0.25, 0.15, 0.25, 0.17, 0.06];

  const cells = Array.from({ length: 36 }, (_, column) => {
    const time = clock(10 * 60 + column * 10);
    const shares = column >= 24 && column < 28 ? slow : usual;
    const requests = 3000 * (0.9 + random() * 0.2);
    return buckets.map((bucket, b) => ({
      time,
      bucket,
      requests: Math.round(requests * shares[b] * (0.85 + random() * 0.3)),
    }));
  }).flat();

  return (
    <Heatmap
      label="Checkout API requests by latency, every 10 minutes"
      data={cells}
      dataKey={{ x: 'time', y: 'bucket', value: 'requests' }}
      yCategories={[...buckets].reverse()}
      highColor="link"
      valueLabel="Requests"
      xAxisLabel="Time"
      yAxisLabel="Latency"
      yAxisProps={{ width: 110 }}
      height={320}
    />
  );
}
```

---

## Capacity and Flow

### Request Flow Through Services

A minute of a shop's traffic, from the gateway to the service that handles each request, and on to
where the answer came from: Redis's cache, a Postgres query, or an error. A Sankey diagram draws
each flow as wide as the requests in it, so how much the cache keeps off the database, and which
service sends the most errors, show without a sum. Each flow takes the color of the node it leaves.

```tsx live
function example() {
  const nodes = [
    { name: 'Gateway', color: 'link' },
    { name: 'Auth', color: 'primary' },
    { name: 'Catalog', color: 'info' },
    { name: 'Cart', color: 'success' },
    { name: 'Redis', color: 'grey' },
    { name: 'Postgres', color: 'grey' },
    { name: 'Errors', color: 'danger' },
  ];
  const flow = (from: string, to: string, value: number) => ({
    source: nodes.findIndex(node => node.name === from),
    target: nodes.findIndex(node => node.name === to),
    value,
  });

  return (
    <Sankey
      label="Requests per minute through the shop's services"
      data={{
        nodes,
        links: [
          flow('Gateway', 'Auth', 4200),
          flow('Gateway', 'Catalog', 9800),
          flow('Gateway', 'Cart', 2600),
          flow('Auth', 'Redis', 3700),
          flow('Auth', 'Postgres', 460),
          flow('Auth', 'Errors', 40),
          flow('Catalog', 'Redis', 8300),
          flow('Catalog', 'Postgres', 1420),
          flow('Catalog', 'Errors', 80),
          flow('Cart', 'Redis', 900),
          flow('Cart', 'Postgres', 1610),
          flow('Cart', 'Errors', 90),
        ],
      }}
      unit=" a minute"
      chartProps={{ sort: false }}
      height={360}
    />
  );
}
```

### Autoscaling

Two hours of a service through a traffic spike. The autoscaler aims to hold CPU at 60% by adding and
removing replicas, and the chart draws both: CPU as an area on the left axis, and the replicas as a
step line on the right, since a replica count changes in whole steps and holds between them. It adds
what the load needs at once and removes one replica at a time, so CPU runs hot while the spike
climbs and well under its target as it ebbs. The reference line marks the target.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // traffic on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(42);
  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  const target = 60; // the CPU percentage the autoscaler aims for
  const perReplica = 120; // the requests a second that fill one replica's CPU
  let replicas = 3;
  const minutes = Array.from({ length: 121 }, (_, minute) => {
    // A spike from 10:30 that peaks at 11:00 and is gone by 11:30.
    const spike =
      minute >= 30 && minute <= 90
        ? Math.sin(((minute - 30) / 60) * Math.PI)
        : 0;
    const traffic = 180 + 1000 * spike + random() * 30;
    // Every 3 minutes, the autoscaler works out the replicas that would
    // bring CPU back to its target, and never goes below 3.
    if (minute % 3 === 0) {
      const wanted = Math.max(
        3,
        Math.ceil((traffic / perReplica / target) * 100)
      );
      replicas = wanted > replicas ? wanted : Math.max(wanted, replicas - 1);
    }
    return {
      time: clock(10 * 60 + minute),
      cpu: Math.min(100, Math.round((traffic / (replicas * perReplica)) * 100)),
      replicas,
    };
  });

  return (
    <ComposedChart
      label="Checkout API CPU and replicas through a traffic spike"
      description={`The autoscaler aims to hold CPU at ${target}%.`}
      data={minutes}
      dataKey="time"
      series={[
        { name: 'cpu', label: 'CPU (%)', color: 'warning', type: 'area' },
        {
          name: 'replicas',
          label: 'Replicas',
          color: 'link',
          yAxisId: 'right',
          curveType: 'stepAfter',
        },
      ]}
      hasRightYAxis
      yAxisLabel="CPU (%)"
      rightYAxisLabel="Replicas"
      yAxisProps={{ domain: [0, 100] }}
      rightYAxisProps={{ allowDecimals: false }}
      referenceLines={[{ y: target, label: 'Target' }]}
      hasDots={false}
      xAxisProps={{
        // A tick every half hour, which the axis thins out on a narrow screen.
        ticks: minutes.filter((_, i) => i % 30 === 0).map(row => row.time),
      }}
      hasLegend
    />
  );
}
```

### Queue Depth and Consumer Lag

Two hours of an order queue, a minute at a time: the messages waiting, which is how far the
consumers lag behind the producers. The consumers keep up until a deploy stops them for six minutes
while new ones start, and the backlog then takes a quarter of an hour to drain. An area gives the
backlog its weight, fading toward the axis, and a reference line marks the deploy.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // messages on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(7);
  const clock = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

  // The producers add about 1,000 messages a minute. The consumers can take
  // 1,400, but leave a few in flight, and none while the deploy restarts
  // them.
  const deploy = 40;
  let waiting = 120;
  const minutes = Array.from({ length: 121 }, (_, minute) => {
    const produced = 900 + random() * 200;
    const restarting = minute >= deploy && minute < deploy + 6;
    const consumed = Math.min(
      waiting + produced - 80 - random() * 80,
      restarting ? 0 : 1400
    );
    waiting += produced - consumed;
    return { time: clock(10 * 60 + minute), waiting: Math.round(waiting) };
  });

  return (
    <AreaChart
      label="Order queue, messages waiting across a deploy"
      description={`A deploy at ${clock(10 * 60 + deploy)} stops the consumers for six minutes.`}
      data={minutes}
      dataKey="time"
      series={[{ name: 'waiting', label: 'Messages waiting', color: 'link' }]}
      referenceLines={[{ x: clock(10 * 60 + deploy), label: 'Deploy' }]}
      xAxisProps={{
        // A tick every half hour, which the axis thins out on a narrow screen.
        ticks: minutes.filter((_, i) => i % 30 === 0).map(row => row.time),
      }}
    />
  );
}
```

### Load Test Saturation

Two load tests of the same service, each raising the virtual users from 10 to 2,000 and taking the
p99 at each step. A scatter puts every step at its load and its latency, so the knee where the
service saturates and requests start to queue shows as the point the cloud turns upward. The second
run, with a larger database connection pool, holds out to a higher load before it bends, and a
reference line at the 300 ms objective shows how many users each one can take within it.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // latencies on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(2000);
  const steps = [10, ...Array.from({ length: 40 }, (_, i) => (i + 1) * 50)];
  // The p99 stays near 120 ms while the service has room, and climbs
  // ever faster once the load passes its knee.
  const run = (knee: number) =>
    steps.map(users => ({
      step: `${users} users`,
      users,
      p99: Math.round(
        120 * (1 + (users / knee) ** 3) * (0.92 + random() * 0.16)
      ),
    }));

  return (
    <ScatterChart
      label="Checkout API p99 latency by virtual users, two load tests"
      description="The objective is a p99 under 300 ms."
      dataKey={{ x: 'users', y: 'p99' }}
      nameKey="step"
      series={[
        {
          name: 'small',
          label: 'Pool of 20 connections',
          color: 'danger',
          data: run(900),
        },
        {
          name: 'large',
          label: 'Pool of 60 connections',
          color: 'link',
          shape: 'triangle',
          data: run(1500),
        },
      ]}
      referenceLines={[{ y: 300, label: 'SLO: 300 ms' }]}
      xAxisLabel="Virtual users"
      yAxisLabel="p99 latency"
      unit=" ms"
      hasLegend
      height={340}
    />
  );
}
```

---

## On Call

### Alert Noise

A month of the alerts that paged a team, narrowed stage by stage: fired, acknowledged by the person
on call, actionable, meaning someone had to do something, and the ones that turned out to be
incidents. A funnel shows how much each stage filters out, and a wide top over a thin bottom says
most pages were noise, the case for tuning or deleting the alerts behind them. The values sit beside
the stages, where the narrow ones leave them room, and the data table gives each stage's share of
the alerts fired.

```tsx live
function example() {
  const alerts = [
    { name: 'Fired', value: 1240, color: 'grey' },
    { name: 'Acknowledged', value: 1015, color: 'info' },
    { name: 'Actionable', value: 236, color: 'warning' },
    { name: 'Incidents', value: 14, color: 'danger' },
  ];

  return (
    <FunnelChart
      label="Payments team alerts, last month"
      data={alerts}
      labelsPosition="right"
      labels={{ share: 'Of alerts fired' }}
      hasLegend
      height={280}
    />
  );
}
```

### On-Call Pages by Hour

Three months of a team's pages, counted by the weekday and the hour they came in. A heatmap of day
against hour shows the pattern a list of pages hides: most arrive in working hours on weekdays, when
changes ship, and a nightly batch job pages someone at 02:00 most nights, the one worth fixing
first. Each cell is a count, so its color runs one way, from a faint tint for the fewest pages to
full red for the most.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same pages
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(13);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // The chance of a page in each hour of each week, over 13 weeks.
  const cells = days.flatMap((day, d) =>
    Array.from({ length: 24 }, (_, hour) => {
      const working = d < 5 && hour >= 9 && hour < 18 ? 0.45 : 0;
      const batch = hour === 2 ? 0.6 : 0;
      let pages = 0;
      for (let week = 0; week < 13; week++) {
        if (random() < 0.04 + working + batch) pages++;
      }
      return { day, hour: `${String(hour).padStart(2, '0')}:00`, pages };
    })
  );

  return (
    <Heatmap
      label="On-call pages by weekday and hour, last three months"
      data={cells}
      dataKey={{ x: 'hour', y: 'day', value: 'pages' }}
      highColor="danger"
      valueLabel="Pages"
      xAxisLabel="Hour"
      yAxisLabel="Day"
      height={280}
    />
  );
}
```
