---
title: Product Analytics
sidebar_label: Product Analytics
sidebar_position: 9
description: A signup funnel, signup sources, daily, weekly and monthly actives, stickiness, feature usage, session length, retention cohorts and plan mix, drawn from a made-up app.
---

# Product Analytics

Charts for a product team's dashboard, a growth review or a board update: how many visitors sign up
and get going, where they come from, how often they come back, what they use and for how long, and
how the mix of plans shifts toward the paying ones. The app and its numbers are made up. Where an
example needs a year of activity or a pile of sessions, a few lines of seeded random numbers
simulate it, so change a seed or a rate and the chart redraws from a new year.

---

## Signups

### Signup Funnel

Last month's visitors to a made-up app's signup page, narrowed stage by stage: signed up, verified
their email, created a first project, and invited a teammate. A funnel shows where people drop out,
and the widest step down is the place to look first. Here most visitors leave without signing up,
and about half of the people who sign up never get as far as a first project. The values sit beside
the stages, the tooltip and the data table give each stage's share of the visits, and the
`description` gives a screen reader the step from each stage to the next.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const stages = [
    { name: 'Visited the signup page', value: 14800 },
    { name: 'Signed up', value: 5920 },
    { name: 'Verified their email', value: 4970 },
    { name: 'Created a first project', value: 2890 },
    { name: 'Invited a teammate', value: 905 },
  ];
  // The share of each stage that made it to the next.
  const steps = stages
    .slice(1)
    .map(
      (stage, i) =>
        `${percent.format(stage.value / stages[i].value)} ${stage.name.toLowerCase()}`
    );

  return (
    <FunnelChart
      label="Signup funnel, last month"
      description={`Of each stage, the share that went on: ${steps.join(', ')}.`}
      data={stages}
      labelsPosition="right"
      labels={{ share: 'Of visits' }}
      hasLegend
    />
  );
}
```

### Where Signups Come From

The same month's signups by where each one came from, as a donut with the total in the middle. A
donut suits a handful of parts of one whole, and its share labels say at a glance that organic
search brings in over a third of them, and teammate invites, people already using the app bringing
in others, about a sixth. The slices run from the largest, clockwise from the top. The center text
is drawn only, so the `description` gives a screen reader the total.

```tsx live
function example() {
  const number = new Intl.NumberFormat('en-US');
  const sources = [
    { name: 'Organic search', value: 2190 },
    { name: 'Direct', value: 1240 },
    { name: 'Teammate invites', value: 1010 },
    { name: 'Paid search', value: 640 },
    { name: 'Social', value: 520 },
    { name: 'Email', value: 320 },
  ];
  const total = sources.reduce((sum, source) => sum + source.value, 0);

  return (
    <PieChart
      label="Signups by source, last month"
      description={`${number.format(total)} signups in all.`}
      data={sources}
      isDonut
      centerLabel={number.format(total)}
      showLabels
      labelsType="percent"
      hasLegend
      height={320}
    />
  );
}
```

---

## Engagement

### Daily, Weekly and Monthly Actives

A year of a made-up app, simulated person by person: people sign up through the year, each comes in
on a given day with a chance of their own, less often at weekends, and now and then someone stops
coming back for good. Counting who came in that day, in the last 7 days and in the last 30 gives the
daily, weekly and monthly actives, drawn on one axis. The daily count saws up and down with the
weekends while the other two run smooth, since every week and month holds a weekend, and the daily
count steps up on July 1, when the app ships reminders and people come back more often, with the
weekly count following over the week after. A reference line marks the day. The simulation starts a
month before the year, so the first day's monthly count has a month behind it, and `xAxisProps` puts
a tick on the first of each month.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed simulates the same
  // year on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(8);
  const dayOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // Each person's chance of coming in on a weekday, and the last day they
  // did. Most come now and then, and a few nearly every day.
  const people: { chance: number; last: number }[] = [];
  const signUp = () =>
    people.push({ chance: 0.05 + random() ** 2 * 0.55, last: -Infinity });
  for (let i = 0; i < 1000; i++) signUp();

  // Day 0 is January 1, and reminders ship on day 181, July 1.
  const days = Array.from({ length: 395 }, (_, i) => {
    const day = i - 30;
    const date = Date.UTC(2025, 0, 1 + day);
    const weekend = new Date(date).getUTCDay() % 6 === 0;
    const pull = (weekend ? 0.35 : 1) * (day >= 181 ? 1.4 : 1);
    // A few more signups a day as the year goes on.
    for (let n = 0; n < 8 + day / 60; n++) signUp();
    let daily = 0;
    let weekly = 0;
    let monthly = 0;
    for (const person of people) {
      if (random() < 0.002) person.chance = 0; // stops coming back
      if (random() < person.chance * pull) {
        person.last = day;
        daily++;
      }
      if (person.last > day - 7) weekly++;
      if (person.last > day - 30) monthly++;
    }
    return { date: dayOf.format(date), daily, weekly, monthly };
  }).slice(30);
  // A tick on the first of each month.
  const ticks = days.map(row => row.date).filter(date => date.endsWith(' 1'));

  return (
    <LineChart
      label="Daily, weekly and monthly active users, 2025"
      data={days}
      dataKey="date"
      series={[
        { name: 'monthly', label: 'Monthly actives', color: 'primary' },
        { name: 'weekly', label: 'Weekly actives', color: 'link' },
        { name: 'daily', label: 'Daily actives', color: 'warning' },
      ]}
      referenceLines={[{ x: 'Jul 1', label: 'Reminders' }]}
      xAxisProps={{ ticks }}
      hasDots={false}
      hasLegend
      height={340}
    />
  );
}
```

### Stickiness

Daily over monthly actives, the share of the month's users who come in on a given day, from the
same simulated year: how much of a habit the app is. The daily share swings with the weekends, so
each point averages it over the last 7 days. It sits around 20% through the first half, under the
team's goal of 25%, and jumps past the goal when reminders ship. Then it eases back a little, since
reminders bring back people who had drifted off too and the monthly count catches up, but it holds
above. Reference lines mark the goal and the day reminders shipped.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed simulates the same
  // year on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(8);
  const dayOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // The year the previous example simulates: each person's chance of
  // coming in on a weekday, and the last day they did.
  const people: { chance: number; last: number }[] = [];
  const signUp = () =>
    people.push({ chance: 0.05 + random() ** 2 * 0.55, last: -Infinity });
  for (let i = 0; i < 1000; i++) signUp();
  const days = Array.from({ length: 395 }, (_, i) => {
    const day = i - 30;
    const date = Date.UTC(2025, 0, 1 + day);
    const weekend = new Date(date).getUTCDay() % 6 === 0;
    const pull = (weekend ? 0.35 : 1) * (day >= 181 ? 1.4 : 1);
    for (let n = 0; n < 8 + day / 60; n++) signUp();
    let daily = 0;
    let monthly = 0;
    for (const person of people) {
      if (random() < 0.002) person.chance = 0;
      if (random() < person.chance * pull) {
        person.last = day;
        daily++;
      }
      if (person.last > day - 30) monthly++;
    }
    return { date: dayOf.format(date), share: daily / monthly };
  });

  // Each day of the year, the average share over its last 7 days.
  const stickiness = days.slice(30).map((row, i) => ({
    date: row.date,
    stickiness:
      days.slice(i + 24, i + 31).reduce((sum, day) => sum + day.share, 0) / 7,
  }));

  return (
    <LineChart
      label="Stickiness, daily over monthly actives, 7-day average, 2025"
      data={stickiness}
      dataKey="date"
      series={[{ name: 'stickiness', label: 'Stickiness', color: 'link' }]}
      referenceLines={[
        { y: 0.25, label: 'Goal: 25%', color: 'success' },
        { x: 'Jul 1', label: 'Reminders' },
      ]}
      valueFormatter={value => percent.format(value)}
      yAxisProps={{ domain: [0, 0.3], tickCount: 4 }}
      xAxisProps={{
        ticks: stickiness
          .map(row => row.date)
          .filter(date => date.endsWith(' 1')),
      }}
      hasDots={false}
    />
  );
}
```

### Feature Usage

The share of last month's active users who used each feature, as bars sorted from the most used
down. Sorted bars read as a ranking, and running them across with `orientation="vertical"` leaves
room for the features' names down the side, where `yAxisProps` widens the axis to fit them. Nearly
everyone uses tasks, and the short bars at the bottom are the features to ask about: hard to find,
or not needed? `showLabels` writes each share at the end of its bar, and a right margin in
`chartProps` leaves the longest bar's label room on a narrow screen.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const features = [
    { feature: 'Automations', users: 0.07 },
    { feature: 'Calendar', users: 0.37 },
    { feature: 'Comments', users: 0.71 },
    { feature: 'File uploads', users: 0.44 },
    { feature: 'Integrations', users: 0.12 },
    { feature: 'Reminders', users: 0.48 },
    { feature: 'Reports', users: 0.19 },
    { feature: 'Search', users: 0.62 },
    { feature: 'Tasks', users: 0.94 },
    { feature: 'Templates', users: 0.26 },
  ].sort((a, b) => b.users - a.users);

  return (
    <BarChart
      label="Share of last month's active users who used each feature"
      orientation="vertical"
      grid="vertical"
      data={features}
      dataKey="feature"
      series={[{ name: 'users', label: 'Used it', color: 'link' }]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{ domain: [0, 1] }}
      yAxisProps={{ width: 100 }}
      chartProps={{ margin: { top: 5, right: 40, bottom: 5, left: 5 } }}
      showLabels
      height={400}
    />
  );
}
```

### Session Length

5,000 made-up sessions, counted by how many minutes each lasted, in one-minute bins up to 20 and
one more for the longer ones. Session lengths are skewed: most last a few minutes, and a long tail
runs out past 20. The caption, shown with `showLabel`, gives the median and the mean, and the gap
between them is the skew at work: the long sessions pull the mean up, so the median says more about
a typical session. As in a histogram, the bars touch, with `barCategoryGap: 0` in `chartProps`, and
a stroke in the page's background color keeps them apart.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // sessions on every render.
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

  // Session lengths in minutes, whose logarithms are normal: a peak at a
  // couple of minutes and a long tail.
  const sessions = Array.from({ length: 5000 }, () =>
    Math.exp(normal(Math.log(4), 0.8))
  );
  // The median is halfway between the middle two, and the mean is the sum
  // over the count.
  const sorted = [...sessions].sort((a, b) => a - b);
  const half = sorted.length / 2;
  const median = (sorted[half - 1] + sorted[half]) / 2;
  const mean =
    sessions.reduce((sum, length) => sum + length, 0) / sessions.length;

  // One-minute bins up to 20 minutes, and one for everything longer.
  const bins = Array.from({ length: 21 }, (_, i) => ({
    minutes: i < 20 ? `${i}–${i + 1}` : '20+',
    sessions: 0,
  }));
  for (const length of sessions) {
    bins[Math.min(20, Math.floor(length))].sessions += 1;
  }

  return (
    <BarChart
      label={`Session length, 5,000 sessions: median ${median.toFixed(1)} min, mean ${mean.toFixed(1)} min`}
      showLabel
      data={bins}
      dataKey="minutes"
      series={[{ name: 'sessions', label: 'Sessions', color: 'link' }]}
      xAxisLabel="Minutes"
      yAxisLabel="Sessions"
      chartProps={{ barCategoryGap: 0 }}
      barProps={{ stroke: 'var(--bulma-scheme-main)' }}
    />
  );
}
```

---

## Retention and Plans

### Retention Cohorts

Each week's signups as a cohort, a row each, with the share of the cohort that came back in each
week since it signed up. A heatmap of cohort against week reads both ways: along a row, a cohort
fades and then levels off, and down a column, newer cohorts can be compared with older ones at the
same age. Here the cohorts from October 20 on, after a guided setup shipped, hold on to more of
their people: about half come back in their first week, against about 40% before, and more of them
stay. Each cell writes its share, as the [correlation
matrix](./statistics-distributions.md#correlation-matrix) on Statistics: Distributions and
Relationships writes its values, since a share is hard to read from a shade alone. On a narrow
screen a cell writes its share only where it fits, and the tooltip and the data table give every
cell's. The newer cohorts haven't lived through every week yet, so `labels` names their empty cells
"Not yet" in the tooltip, the legend and the data table.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // cohorts on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(12);
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const dayOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // A cohort for each week's signups from September 1, each seen for the
  // weeks it has had so far. The chance a person comes back falls week by
  // week toward a floor, and the guided setup, from the eighth cohort on,
  // raises both where it starts and the floor.
  const cells = Array.from({ length: 12 }, (_, cohort) => {
    const guided = cohort >= 7;
    const first = guided ? 0.5 : 0.4;
    const floor = guided ? 0.26 : 0.18;
    const size = 300 + Math.floor(random() * 200);
    return Array.from({ length: 12 - cohort }, (_, i) => {
      const chance = floor + (first - floor) * 0.6 ** i;
      let back = 0;
      for (let person = 0; person < size; person++) {
        if (random() < chance) back++;
      }
      return {
        cohort: dayOf.format(Date.UTC(2025, 8, 1 + cohort * 7)),
        week: i + 1,
        retained: back / size,
      };
    });
  }).flat();

  return (
    <Heatmap
      label="Weekly retention by signup cohort, fall 2025"
      data={cells}
      dataKey={{ x: 'week', y: 'cohort', value: 'retained' }}
      xAxisLabel="Weeks since signup"
      yAxisLabel="Cohort"
      valueLabel="Came back"
      valueFormatter={value => percent.format(value)}
      labels={{ empty: 'Not yet' }}
      showLabels
      height={420}
    />
  );
}
```

### Plan Mix over Time

Two years of a made-up app's accounts by plan, free, team and enterprise, as shares of all the
accounts each month. `type="percent"` stacks the areas to the same height, so the chart shows the
mix rather than the growth: the paying plans' share creeps up through the first year as free
accounts upgrade, and climbs faster through the second, after the team plan gets a free trial. The
first series stacks at the bottom, so the paying plans go first and their share reads straight off
the axis. The legend and the tooltip list the plans in the same order, from the bottom of the stack
up. The tooltip and the data table give the accounts behind each share.

```tsx live
function example() {
  const monthOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // Each month, new free accounts sign up, some free accounts upgrade to
  // team and a few teams to enterprise, and each plan loses a few to churn.
  // The team plan's free trial starts in the thirteenth month and doubles
  // its upgrades.
  let free = 5200;
  let team = 620;
  let enterprise = 140;
  const months = Array.from({ length: 24 }, (_, i) => {
    const row = {
      month: monthOf.format(Date.UTC(2024, i, 1)),
      free: Math.round(free),
      team: Math.round(team),
      enterprise: Math.round(enterprise),
    };
    const upgrades = free * (i >= 12 ? 0.025 : 0.012);
    const promotions = team * 0.02;
    free += 450 + i * 15 - upgrades - free * 0.05;
    team += upgrades - promotions - team * 0.02;
    enterprise += promotions - enterprise * 0.005;
    return row;
  });

  return (
    <AreaChart
      label="Accounts by plan, as shares of all accounts, 2024 and 2025"
      type="percent"
      data={months}
      dataKey="month"
      series={[
        { name: 'enterprise', label: 'Enterprise', color: 'primary' },
        { name: 'team', label: 'Team', color: 'link' },
        { name: 'free', label: 'Free', color: 'grey-light' },
      ]}
      hasGradient={false}
      fillOpacity={0.6}
      hasLegend
    />
  );
}
```
