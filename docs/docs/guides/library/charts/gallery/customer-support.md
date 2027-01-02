---
title: Customer Support
sidebar_label: Customer Support
sidebar_position: 17
description: A backlog by age, tickets opened against solved, first replies by day and hour, how a question becomes a ticket, where tickets go, what people ask about and how they rate the help.
---

# Customer Support

Charts for a help desk: how much work is waiting, how fast people hear back, and what they came to
ask. The company, its customers and its tickets are made up. The examples all cover the same few
months, so the tickets opened, the topics and the routes add up to the same number.

---

## The Queue

### Backlog by Age

The tickets still open at the end of each week, split by how long they've waited. The height of a
bar is the backlog, and the colors say what kind it is: a tall bar of new tickets is a busy week,
and a growing red band is people being forgotten. A bad release lands partway through. The bars
start to come down within a few weeks, and the oldest tickets peak after the backlog does, which the
total alone would hide. The ages have an order, so they run through shades of one color, and the
last of them breaks from it to stand out.

```tsx live
function example() {
  // Open tickets at the end of each week: under a day old, one to three
  // days, four to seven, and over a week.
  const weeks = [
    [62, 48, 22, 10],
    [60, 46, 21, 11],
    [64, 47, 22, 11],
    [66, 50, 24, 12],
    [92, 71, 33, 16],
    [98, 92, 58, 30],
    [84, 86, 71, 55],
    [70, 62, 54, 68],
    [64, 52, 34, 50],
    [62, 48, 25, 31],
    [60, 46, 22, 18],
    [58, 44, 20, 11],
  ].map(([day, days, week, older], i) => ({
    week: i + 1,
    day,
    days,
    week1: week,
    older,
    open: day + days + week + older,
  }));
  const peak = weeks.reduce((a, b) => (b.open > a.open ? b : a));
  const oldest = weeks.reduce((a, b) => (b.older > a.older ? b : a));

  return (
    <BarChart
      label="Open tickets by age"
      description={`The backlog peaks at ${peak.open} in week ${peak.week}, and the tickets over a week old at ${oldest.older} in week ${oldest.week}.`}
      type="stacked"
      data={weeks}
      dataKey="week"
      series={[
        { name: 'older', label: 'Over a week', color: 'danger' },
        { name: 'week1', label: '4 to 7 days', color: 'link-50' },
        { name: 'days', label: '1 to 3 days', color: 'link-70' },
        { name: 'day', label: 'Under a day', color: 'link-85' },
      ]}
      yAxisProps={{ domain: [0, 300], ticks: [0, 100, 200, 300] }}
      xAxisLabel="Week"
      yAxisLabel="Open tickets"
      hasLegend
      height={340}
    />
  );
}
```

### Opened Against Solved

The same weeks as the work coming in and going out. Two bars side by side compare the pair, and the
line is what the difference does to the backlog: it climbs while more tickets are opened than solved
and falls once the team gets ahead. A composed chart draws them all against one axis, since each
counts tickets. The example works out the tickets solved from the other two, what was open before,
plus what came in, less what's open now.

```tsx live
function example() {
  // Tickets opened in each week, and how many were open at its end.
  const opened = [180, 176, 185, 190, 262, 284, 246, 205, 190, 182, 178, 172];
  const open = [142, 138, 144, 152, 212, 278, 296, 254, 200, 166, 146, 133];
  const before = 140;
  const weeks = opened.map((count, i) => ({
    week: i + 1,
    opened: count,
    solved: (i ? open[i - 1] : before) + count - open[i],
    open: open[i],
  }));
  const ahead = weeks.find((week, i) => i > 4 && week.solved > week.opened);

  return (
    <ComposedChart
      label="Tickets opened, solved and left open"
      description={`After the release, the team gets ahead again in week ${ahead?.week}, when it solves ${ahead?.solved} tickets and ${ahead?.opened} come in.`}
      data={weeks}
      dataKey="week"
      series={[
        { name: 'opened', label: 'Opened', color: 'warning', type: 'bar' },
        { name: 'solved', label: 'Solved', color: 'success', type: 'bar' },
        { name: 'open', label: 'Left open', color: 'link', type: 'line' },
      ]}
      yAxisProps={{ domain: [0, 300], ticks: [0, 100, 200, 300] }}
      xAxisLabel="Week"
      yAxisLabel="Tickets"
      hasLegend
      height={340}
    />
  );
}
```

### First Reply by Day and Hour

How long a customer waits for a first reply, by the day and the hour they wrote in. The desk
promises one inside an hour, so the scale diverges from that rather than from zero: blue is quicker
than the promise, yellow slower, and the page's background color right on it. The promise breaks on
Monday morning, over Saturday lunch and at the end of each weekday, which is where another person on
the rota would go. A day or an hour the desk is shut has no row in the data, and `yCategories` still
gives Sunday its place, so it draws as empty cells that `labels` calls closed.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // waits on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(4);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const promise = 60;

  // The middle wait in minutes: longer first thing on Monday, over lunch,
  // and toward the end of the day.
  const waits = days.slice(0, 6).flatMap((day, d) =>
    Array.from({ length: 11 }, (_, i) => 8 + i)
      .filter(hour => day !== 'Sat' || (hour >= 10 && hour < 15))
      .map(hour => {
        const monday = d === 0 && hour < 12 ? 62 - (hour - 8) * 9 : 0;
        const lunch = hour === 12 || hour === 13 ? 16 : 0;
        const evening = Math.max(0, hour - 15) * 17;
        const weekend = day === 'Sat' ? 24 : 0;
        return {
          day,
          hour: `${hour}:00`,
          minutes: Math.round(
            24 + monday + lunch + evening + weekend + random() * 14
          ),
        };
      })
  );
  const late = waits.filter(wait => wait.minutes > promise).length;
  const slowest = waits.reduce((a, b) => (b.minutes > a.minutes ? b : a));

  return (
    <Heatmap
      label="Time to a first reply, by day and hour"
      description={`Replies miss the ${promise}-minute promise in ${late} of the ${waits.length} hours the desk is open. The slowest is ${slowest.day} at ${slowest.hour}, at ${slowest.minutes} minutes.`}
      data={waits}
      dataKey={{ x: 'hour', y: 'day', value: 'minutes' }}
      yCategories={days}
      colorScale="diverging"
      domain={[20, promise, 100]}
      lowColor="link"
      highColor="warning"
      unit=" min"
      valueLabel="First reply"
      xAxisLabel="Hour"
      yAxisLabel="Day"
      labels={{ empty: 'Closed' }}
      height={320}
    />
  );
}
```

---

## The Questions

### How a Question Becomes a Ticket

Everyone who came to the help center, down to the ones who sent a ticket from it. Most funnels want
their last stage as wide as it can be, and this one wants it narrow: a person who leaves after an
article most likely found their answer. The stages are ones nobody can skip, which is what a funnel
needs, and the tooltip reads each as a share of the people who arrived. The counts go beside the
shape with `labelsPosition="right"`, which leaves the narrow stages clear.

```tsx live
function example() {
  const stages = [
    { name: 'Visited', value: 21_600, color: 'link' },
    { name: 'Read an article', value: 12_400, color: 'info' },
    { name: 'Opened the form', value: 2_900, color: 'warning' },
    { name: 'Sent a ticket', value: 1_150, color: 'danger' },
  ];
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const sent = stages[stages.length - 1].value / stages[0].value;

  return (
    <FunnelChart
      label="From the help center to a ticket"
      description={`${percent.format(sent)} of the people who visited the help center sent a ticket.`}
      data={stages}
      labels={{ name: 'Stage', value: 'People', share: 'Of visitors' }}
      showLabels
      labelsPosition="right"
      hasLegend
      height={320}
    />
  );
}
```

### Where Tickets Go

Every ticket's route, from the channel it came in by, through the people who handled it, to how it
ended. A Sankey's bands are as wide as the tickets in them, so the main road stands out, and so do
the side roads: the specialists get some tickets straight away and about as many again from the
front line, and a few go on to the dev team. The web form is the last stage of the funnel above.
Each stop's color carries on into the bands that leave it.

```tsx live
function example() {
  const stops = [
    { name: 'Web form', color: 'link' },
    { name: 'Email', color: 'info' },
    { name: 'Chat', color: 'primary' },
    { name: 'Phone', color: 'grey' },
    { name: 'Front line', color: 'warning' },
    { name: 'Specialists', color: 'danger' },
    { name: 'Dev team', color: 'grey-light' },
    { name: 'Solved', color: 'success' },
    { name: 'No answer', color: 'grey-dark' },
  ];
  // From, to, and how many tickets.
  const routes: [string, string, number][] = [
    ['Web form', 'Front line', 940],
    ['Web form', 'Specialists', 210],
    ['Email', 'Front line', 500],
    ['Email', 'Specialists', 120],
    ['Chat', 'Front line', 430],
    ['Chat', 'Specialists', 50],
    ['Phone', 'Front line', 160],
    ['Phone', 'Specialists', 40],
    ['Front line', 'Solved', 1560],
    ['Front line', 'Specialists', 390],
    ['Front line', 'No answer', 80],
    ['Specialists', 'Solved', 600],
    ['Specialists', 'Dev team', 150],
    ['Specialists', 'No answer', 60],
    ['Dev team', 'Solved', 150],
  ];
  const index = (name: string) => stops.findIndex(stop => stop.name === name);
  const into = (name: string) =>
    routes.reduce((sum, [, to, count]) => sum + (to === name ? count : 0), 0);
  const all = into('Solved') + into('No answer');

  return (
    <Sankey
      label="Tickets from channel to outcome"
      description={`Of ${all} tickets, ${into('Solved')} were solved, and ${into('No answer')} closed when the customer didn't write back.`}
      data={{
        nodes: stops,
        links: routes.map(([from, to, value]) => ({
          source: index(from),
          target: index(to),
          value,
        })),
      }}
      labels={{ value: 'Tickets', total: 'Tickets' }}
      height={380}
    />
  );
}
```

### What People Ask About

The same tickets by topic. A treemap gives each topic an area to match its tickets, and
`type="nest"` draws one level at a time: the product's areas first, then the topics in the one you
choose, with a breadcrumb back. That keeps the tiles big enough to read on a phone, where every
topic at once would be slivers. Choose Accounts to see what's behind it.

```tsx live
function example() {
  const areas = [
    {
      name: 'Product',
      color: 'link',
      children: [
        { name: 'Exports', value: 260 },
        { name: 'Reports', value: 190 },
        { name: 'Syncing', value: 170 },
        { name: 'Phone app', value: 110 },
      ],
    },
    {
      name: 'Accounts',
      color: 'success',
      children: [
        { name: 'Passwords', value: 420 },
        { name: 'Access', value: 210 },
        { name: 'Sign-in codes', value: 90 },
      ],
    },
    {
      name: 'Billing',
      color: 'warning',
      children: [
        { name: 'Invoices', value: 310 },
        { name: 'Refunds', value: 180 },
        { name: 'Plans', value: 120 },
      ],
    },
    {
      name: 'Setup',
      color: 'danger',
      children: [
        { name: 'Imports', value: 180 },
        { name: 'Connections', value: 140 },
        { name: 'Training', value: 70 },
      ],
    },
  ];
  const topics = areas.flatMap(area => area.children);
  const top = topics.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <Treemap
      label="Tickets by topic"
      description={`${top.name} bring in the most tickets of any topic, ${top.value}.`}
      type="nest"
      data={areas}
      labels={{ name: 'Topic', value: 'Tickets' }}
      height={320}
    />
  );
}
```

### How People Rate the Help

What customers said when a ticket closed and they were asked how it went. There are only three
answers and they make up a whole, which is when a pie is at its best, and half of one is enough:
`startAngle` and `endAngle` lay it out from bad on the left to good on the right, like a dial.
`centerLabel` writes the share who were happy where the eye lands. The chart only draws that text,
so the `description` says it as well, for a screen reader.

```tsx live
function example() {
  const ratings = [
    { name: 'Bad', value: 98, color: 'danger' },
    { name: 'Okay', value: 118, color: 'warning' },
    { name: 'Good', value: 764, color: 'success' },
  ];
  const answers = ratings.reduce((sum, rating) => sum + rating.value, 0);
  const good = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(ratings[2].value / answers);

  return (
    <PieChart
      label="How customers rated their ticket"
      description={`${good} of the ${answers} people who answered rated it good.`}
      data={ratings}
      labels={{ name: 'Rating', value: 'Answers' }}
      isDonut

      startAngle={180}
      endAngle={0}
      centerLabel={`${good} good`}
      pieProps={{ cy: '90%', innerRadius: 72, outerRadius: 120 }}
      hasLegend
      height={200}
    />
  );
}
```
