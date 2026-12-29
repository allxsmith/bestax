---
title: Marketing
sidebar_label: Marketing
sidebar_position: 14
description: Spend and return by channel, where the budget goes, channels by rank, two campaigns' funnels, email results and the hours people respond, drawn for a made-up shop.
---

# Marketing

Charts for a campaign report, a channel review or next quarter's budget meeting: what each channel
costs and brings back, how a campaign did from the first look to the sale, and when people open what
you send. They follow one made-up online shop that sells garden tools, and the shop, its campaigns
and its numbers are invented.

---

## Channels

### Spend and Return by Channel

Last quarter's channels, each placed by what the shop spent on it and what came back for each dollar.
The size of the point is how many new customers it brought in. A bubble chart holds them all at
once, and the empty corner is the interesting part: nothing sits at the top right, because the
channels that bring back the most per dollar are small, and the two biggest bring back much less. A
line at one dollar marks where a channel's sales only match what it cost, and display ads fall under
it. Each name is the label of a Recharts `ReferenceDot`, imported from `recharts`, with no dot of its own.

```tsx live
import { ReferenceDot } from 'recharts';

function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const cents = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  // `at` is the side of the point its name goes on, clear of the others.
  const rows = [
    { channel: 'Email', at: 'top', spend: 6200, sales: 40300, customers: 310 },
    {
      channel: 'Paid search',
      at: 'top',
      spend: 41000,
      sales: 106600,
      customers: 1480,
    },
    {
      channel: 'Social ads',
      at: 'bottom',
      spend: 52000,
      sales: 83200,
      customers: 1720,
    },
    {
      channel: 'Partners',
      at: 'top',
      spend: 17500,
      sales: 66500,
      customers: 640,
    },
    {
      channel: 'Display ads',
      at: 'bottom',
      spend: 28000,
      sales: 21000,
      customers: 350,
    },
    { channel: 'Print', at: 'top', spend: 12000, sales: 20400, customers: 190 },
  ] as const;
  const points = rows.map(row => ({ ...row, back: row.sales / row.spend }));

  return (
    <ScatterChart
      label="Spend, return and new customers by channel, last quarter"
      dataKey={{ x: 'spend', y: 'back', z: 'customers' }}
      nameKey="channel"
      series={[
        { name: 'channels', label: 'Channels', color: 'link', data: points },
      ]}
      pointSizeRange={[120, 1600]}
      scatterProps={{ fillOpacity: 0.6 }}
      referenceLines={[
        { y: 1, label: 'Dollar for dollar', labelPosition: 'insideTopLeft' },
      ]}
      xAxisLabel="Spend"
      yAxisLabel="Back per dollar"
      zAxisLabel="New customers"
      xValueFormatter={value => dollars.format(value)}
      valueFormatter={value => cents.format(value)}
      xAxisProps={{ domain: [0, 60000], tickCount: 4 }}
      yAxisProps={{ domain: [0, 8], tickCount: 5, width: 80 }}
      height={380}
    >
      {points.map(({ channel, at, spend, back }) => (
        <ReferenceDot
          key={channel}
          x={spend}
          y={back}
          r={18}
          fill="none"
          stroke="none"
          label={{
            value: channel,
            position: at,
            fontSize: 13,
            fill: 'var(--bulma-text)',
          }}
        />
      ))}
    </ScatterChart>
  );
}
```

### Where the Budget Goes

Next quarter's budget by channel, and each channel's campaigns in the ring outside it. A sunburst
keeps both levels in one picture: the inner ring says how the money splits between channels, and the
outer one what each channel does with its share. Display ads didn't pay their way
above, so they get nothing. A campaign takes its channel's color, so the
channels stay easy to follow outward. Names are written where they fit, and the tooltip and the data
table have the rest.

```tsx live
function example() {
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  return (
    <SunburstChart
      label="Budget by channel and campaign, next quarter"
      data={[
        {
          name: 'Search',
          color: 'link',
          children: [
            { name: 'Pruning', value: 24000 },
            { name: 'Hand tools', value: 15000 },
            { name: 'Shop name', value: 8000 },
          ],
        },
        {
          name: 'Social',
          color: 'primary',
          children: [
            { name: 'Spring', value: 22000 },
            { name: 'How-to', value: 13000 },
          ],
        },
        {
          name: 'Partners',
          color: 'success',
          children: [
            { name: 'Growers', value: 14000 },
            { name: 'Reviews', value: 9000 },
          ],
        },
        {
          name: 'Email',
          color: 'warning',
          children: [
            { name: 'Monthly', value: 5000 },
            { name: 'Win back', value: 4000 },
          ],
        },
        {
          name: 'Print',
          color: 'grey',
          children: [{ name: 'Catalog', value: 10000 }],
        },
      ]}
      valueFormatter={value => dollars.format(value)}
      labels={{ name: 'Channel or campaign', value: 'Budget' }}
      height={400}
    />
  );
}
```

### Channels by Rank

Which channel brought in the most orders, month by month, as a place rather than a count. A bump
chart draws only the order, so an overtake is a crossing and the size of the lead stays out of the
way. `curveType="bump"` holds each line level at its month and swings it between them, and the axis
runs with first place at the top. Email climbs from fourth to first as the list grows, and social
ads slip from first to third. The ranks are worked out from the orders in the code, so change a
number and the lines cross somewhere else.

```tsx live
function example() {
  const months = ['Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
  // Orders each month from each channel.
  const channels = [
    {
      name: 'Email',
      color: 'link',
      orders: [310, 345, 420, 505, 590, 640, 700, 760],
    },
    {
      name: 'Paid search',
      color: 'primary',
      orders: [540, 565, 610, 600, 615, 625, 640, 655],
    },
    {
      name: 'Social ads',
      color: 'warning',
      orders: [620, 640, 585, 560, 520, 535, 510, 490],
    },
    {
      name: 'Partners',
      color: 'success',
      orders: [390, 400, 395, 410, 405, 430, 420, 440],
    },
    {
      name: 'Print',
      color: 'grey',
      orders: [180, 240, 260, 230, 190, 160, 170, 210],
    },
  ];
  // A channel's rank is one more than the channels that beat it that month.
  const ranks = months.map((month, i) => ({
    month,
    ...Object.fromEntries(
      channels.map(({ name, orders }) => [
        name,
        1 + channels.filter(other => other.orders[i] > orders[i]).length,
      ])
    ),
  }));

  return (
    <LineChart
      label="Channels ranked by orders, March to October"
      description="First place is at the top."
      data={ranks}
      dataKey="month"
      series={channels.map(({ name, color }) => ({ name, color }))}
      curveType="bump"
      strokeWidth={3}
      grid="none"
      yAxisLabel="Rank"
      yAxisProps={{
        reversed: true,
        domain: [1, channels.length],
        ticks: channels.map((_, i) => i + 1),
        padding: { top: 16, bottom: 16 },
      }}
      hasLegend
      height={340}
    />
  );
}
```

---

## Campaigns

### Two Campaigns' Funnels

The spring and autumn campaigns side by side, each shown to 50,000 people and followed down to a
sale. The funnels start at the same number, so a wider stage in one is more people, and the two can
be compared straight across. The spring ad got more clicks, but more of the people it brought in
left without putting anything in a basket. Autumn's ad named a price, got fewer clicks, and sold
more. `lastShapeType` gives the last stage its own width rather than a point.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  const campaigns = [
    { name: 'Spring', counts: [50000, 21000, 5400, 2100] },
    { name: 'Autumn', counts: [50000, 14500, 7200, 3900] },
  ];
  // A stage keeps its color in both funnels.
  const stages = [
    { name: 'Saw the ad', color: 'link' },
    { name: 'Clicked', color: 'info' },
    { name: 'Filled a basket', color: 'warning' },
    { name: 'Bought', color: 'success' },
  ];

  return (
    <Columns>
      {campaigns.map(({ name, counts }) => (
        <Column key={name}>
          <FunnelChart
            label={`${name}: ${percent.format(counts[3] / counts[0])} bought`}
            showLabel
            data={stages.map((stage, i) => ({
              ...stage,
              value: counts[i],
            }))}
            labelsPosition="right"
            labels={{
              name: 'Stage',
              value: 'People',
              share: 'Of those who saw it',
            }}
            funnelProps={{ lastShapeType: 'rectangle' }}
            hasLegend
            height={280}
          />
        </Column>
      ))}
    </Columns>
  );
}
```

### Email Results

What became of each kind of email over the quarter, as shares of the ones delivered: clicked, opened
but not clicked, and never opened. Counting an email once, by the furthest it got, makes the parts
add up to the whole, so a bar stacked to 100% fits, and the clicks start from the same edge where
they're easy to compare. Newsletters get opened more than offers do, but they get fewer clicks. Order
updates are opened the most by far, which makes them a good place to say something else.

```tsx live
function example() {
  // Of each kind: delivered, opened, and clicked.
  const kinds = [
    { kind: 'Order updates', delivered: 8200, opened: 6640, clicked: 1310 },
    { kind: 'Basket reminders', delivered: 3900, opened: 1990, clicked: 620 },
    { kind: 'Newsletter', delivered: 46000, opened: 17900, clicked: 1840 },
    { kind: 'Offers', delivered: 31000, opened: 8700, clicked: 2480 },
    { kind: 'Win back', delivered: 9400, opened: 1500, clicked: 190 },
  ];

  return (
    <BarChart
      label="Emails by how far they got, last quarter"
      type="percent"
      orientation="vertical"
      grid="vertical"
      data={kinds.map(({ kind, delivered, opened, clicked }) => ({
        kind,
        clicked,
        opened: opened - clicked,
        unopened: delivered - opened,
      }))}
      dataKey="kind"
      series={[
        { name: 'clicked', label: 'Clicked', color: 'link' },
        { name: 'opened', label: 'Opened, no click', color: 'info' },
        { name: 'unopened', label: 'Not opened', color: 'grey-light' },
      ]}
      yAxisProps={{ width: 120 }}
      hasLegend
      height={320}
    />
  );
}
```

### When People Respond

Replies and clicks by the day and the hour they came in, over the quarter. A heatmap of the week
shows the habit without a line for every day: weekday mornings around nine, a second bump after
dinner, and a weekend that starts late and never gets as busy. The two strongest patches are the times
to send. The columns run from six in the morning, since almost nothing comes in overnight.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same week
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(17);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const hours = Array.from({ length: 18 }, (_, i) => i + 6);
  const hump = (hour: number, peak: number, width: number) =>
    Math.exp(-(((hour - peak) / width) ** 2));

  const cells = days.flatMap((day, d) =>
    hours.map(hour => {
      const usual =
        d < 5
          ? 180 * hump(hour, 9, 1.8) + 150 * hump(hour, 20, 2) + 35
          : 95 * hump(hour, 11, 2.5) + 80 * hump(hour, 20, 2.5) + 20;
      // Friday evenings are for something else.
      const friday = d === 4 && hour > 16 ? 0.5 : 1;
      return {
        day,
        hour: `${hour}:00`,
        responses: Math.round(usual * friday * (0.85 + random() * 0.3)),
      };
    })
  );

  return (
    <Heatmap
      label="Responses by day and hour, last quarter"
      data={cells}
      dataKey={{ x: 'hour', y: 'day', value: 'responses' }}
      yCategories={days}
      highColor="link"
      valueLabel="Responses"
      xAxisLabel="Hour"
      yAxisLabel="Day"
      height={320}
    />
  );
}
```
