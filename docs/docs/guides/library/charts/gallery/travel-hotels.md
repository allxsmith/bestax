---
title: Travel and Hotels
sidebar_label: Travel and Hotels
sidebar_position: 20
description: Booking pace against last year, rooms sold by night, the front desk's day, two hotels' high seasons, where guests come from and a fare in the weeks before a flight.
---

# Travel and Hotels

Charts for a hotel's revenue meeting, its front desk or a travel app: whether a date is filling up
as fast as it should, which nights need help, where guests come from, and what waiting does to a
fare. The hotels, the airline and every number on the page are made up.

---

## Filling Rooms

### Booking Pace

Rooms sold for a holiday weekend at a 60-room hotel, by how long there was to go, beside the same
weekend last year. Time runs toward the weekend, so this year's line stops at today, 30 days out.
Being ahead isn't the whole story: the lead was ten rooms at 50 days and it's seven now, so new
bookings are coming in slower than they did last year. That's worth knowing before putting the rate
up.

```tsx live
function example() {
  const lastYear = [
    4, 5, 7, 9, 11, 13, 16, 19, 22, 25, 29, 33, 37, 42, 46, 50, 53, 55, 56,
  ];
  const thisYear = [6, 8, 10, 13, 16, 20, 24, 28, 32, 35, 38, 41, 44];

  return (
    <LineChart
      label="Rooms sold for the holiday weekend, by days to go"
      data={lastYear.map((rooms, i) => ({
        days: 90 - i * 5,
        lastYear: rooms,
        thisYear: thisYear[i],
      }))}
      dataKey="days"
      series={[
        { name: 'thisYear', label: 'This year', color: 'link' },
        {
          name: 'lastYear',
          label: 'Last year (dashed)',
          color: 'grey',
          strokeDasharray: '6 4',
        },
      ]}
      referenceLines={[
        { y: 60, label: 'Full', labelPosition: 'insideTopLeft' },
        { x: 30, label: 'Today', labelPosition: 'insideBottomLeft' },
      ]}
      xAxisLabel="Days to go"
      yAxisLabel="Rooms"
      yAxisProps={{ domain: [0, 60], ticks: [0, 20, 40, 60] }}
      hasDots={false}
      hasLegend
      height={340}
    />
  );
}
```

### Rooms Sold by Night

Eight weeks at the same hotel, a row for each week and a column for each night, so weekends line up
and a good week reads across. Fridays and Saturdays all but sell out on their own. The two midweek
nights that stand out, in the week of June 2, are a wedding party, and they show what one group
booking is worth on a Tuesday. `domain` runs from nothing to every room, so the strongest color
means full.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed sells the same rooms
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
  const dayOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const nights = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const usual = [24, 27, 30, 36, 57, 60, 33];

  const cells = Array.from({ length: 8 }, (_, week) =>
    nights.map((night, i) => {
      const party = week === 4 && (night === 'Tue' || night === 'Wed');
      // It gets a little busier each week as summer comes on.
      const rooms = usual[i] + week + Math.round((random() - 0.5) * 12);
      return {
        week: dayOf.format(Date.UTC(2025, 4, 5 + week * 7)),
        night,
        rooms: Math.min(60, party ? rooms + 24 : rooms),
      };
    })
  ).flat();

  return (
    <Heatmap
      label="Rooms sold each night, May and June"
      data={cells}
      dataKey={{ x: 'night', y: 'week', value: 'rooms' }}
      yAxisLabel="Week of"
      xAxisLabel="Night"
      valueLabel="Rooms sold"
      highColor="link"
      domain={[0, 60]}
      showLabels
      height={380}
    />
  );
}
```

### The Front Desk at Noon

The jobs that have to finish today, each a ring that closes when it's done. They're counted in
different things, so each is drawn as a share of its own total, and its name carries the count.
Nearly everyone has checked out, but the rooms aren't ready to match, and that's the ring to worry
about, with most of the day's guests still to arrive. `max` is 1, so a full ring means every one.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const jobs = [
    { job: 'Checked in', done: 5, of: 41, color: 'info' as const },
    { job: 'Rooms cleaned', done: 19, of: 34, color: 'warning' as const },
    { job: 'Checked out', done: 31, of: 34, color: 'success' as const },
  ];

  return (
    <RadialBarChart
      label="The front desk's day so far, at noon"
      data={jobs.map(({ job, done, of, color }) => ({
        name: `${job}, ${done} of ${of}`,
        value: done / of,
        color,
      }))}
      max={1}
      valueFormatter={value => percent.format(value)}
      labels={{ name: 'Job', value: 'Done', share: 'Of the total' }}
      chartProps={{ innerRadius: '35%' }}
      radialBarProps={{ cornerRadius: 8 }}
      showLabels
      hasLegend
      height={320}
    />
  );
}
```

---

## Guests and Seasons

### Two High Seasons

How full two hotels run each month, one on a beach and one in the mountains. A year is a circle, and
a radar chart draws it as one, so December sits next to January and the ski season isn't cut in half
the way a line chart would cut it. The two peak half a year apart, which is the case for moving
staff between them: each has rooms to spare when the other is stretched. The mountain hotel's
outline is dashed, so color isn't all that tells them apart.

```tsx live
function example() {
  const months = [
    { month: 'Jan', beach: 0.22, mountain: 0.91 },
    { month: 'Feb', beach: 0.25, mountain: 0.95 },
    { month: 'Mar', beach: 0.34, mountain: 0.82 },
    { month: 'Apr', beach: 0.48, mountain: 0.41 },
    { month: 'May', beach: 0.63, mountain: 0.24 },
    { month: 'Jun', beach: 0.84, mountain: 0.38 },
    { month: 'Jul', beach: 0.96, mountain: 0.52 },
    { month: 'Aug', beach: 0.97, mountain: 0.55 },
    { month: 'Sep', beach: 0.78, mountain: 0.36 },
    { month: 'Oct', beach: 0.51, mountain: 0.27 },
    { month: 'Nov', beach: 0.28, mountain: 0.33 },
    { month: 'Dec', beach: 0.31, mountain: 0.86 },
  ];
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });

  return (
    <RadarChart
      label="Share of rooms sold each month at two hotels"
      data={months}
      dataKey="month"
      series={[
        { name: 'beach', label: 'Beach', color: 'warning' },
        {
          name: 'mountain',
          label: 'Mountain (dashed)',
          color: 'link',
          strokeDasharray: '6 4',
        },
      ]}
      grid="circle"
      hasRadiusAxis
      radiusAxisProps={{ angle: 75, domain: [0, 1], ticks: [0.25, 0.5, 0.75] }}
      valueFormatter={value => percent.format(value)}
      angleAxisLabel="Month"
      hasLegend
      height={380}
    />
  );
}
```

### Where Guests Come From

Last year's guests at the two hotels, by how far they came. Half a donut has the same slices as a
whole one in half the height, so the two fit side by side where the screen has the width, and each
reads from left to right, nearest to farthest. The beach fills up from close by, while people cross
the country, or the border, for the mountain. `startAngle` and `endAngle` make the half, `pieProps`
moves it down and makes it bigger to fill the room that leaves, and each total goes in the middle
with `centerLabel`. That's drawn only, so the `description` says it for a screen reader.

```tsx live
function example() {
  const number = new Intl.NumberFormat('en-US');
  const homes = [
    { name: 'Under two hours away', color: 'link' as const },
    { name: 'The rest of the region', color: 'info' as const },
    { name: 'The rest of the country', color: 'warning' as const },
    { name: 'Abroad', color: 'grey' as const },
  ];
  // Last year's guests at each hotel, in the order of `homes`.
  const hotels = [
    { name: 'The beach hotel', guests: [4180, 3060, 3340, 1820] },
    { name: 'The mountain hotel', guests: [1150, 1540, 3220, 1990] },
  ];

  return (
    <Grid minCol={10} columnGap={6} rowGap={4}>
      {hotels.map(({ name, guests }) => {
        const total = number.format(guests.reduce((sum, n) => sum + n, 0));
        return (
          <Cell key={name}>
            <PieChart
              label={name}
              showLabel
              description={`${total} guests in all, by where they live.`}
              data={homes.map((home, i) => ({ ...home, value: guests[i] }))}
              isDonut
              startAngle={180}
              endAngle={0}
              centerLabel={total}
              showLabels
              labelsType="percent"
              labelsPosition="inside"
              labels={{ name: 'Home', value: 'Guests', share: 'Of guests' }}
              pieProps={{
                cy: '92%',
                innerRadius: '100%',
                outerRadius: '168%',
              }}
              hasLegend
              height={150}
            />
          </Cell>
        );
      })}
    </Grid>
  );
}
```

---

## Getting There

### A Fare Before the Flight

One seat on one made-up flight, priced every day for 16 weeks and drawn a week at a time. A single
line would show where the fare went, and these bars show how much it moved within a week as well:
each runs from the week's lowest price to its highest, with a tick on the left where the week opened
and one on the right where it closed. The cheap weeks are in the middle, and the last few climb
fast. `type="ohlc"` draws the bars, and the colors are swapped from the usual, red for a week the
fare went up, since these are prices to pay.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed prices the same flight
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(11);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });

  // The fare drifts down to a low about nine weeks out, then climbs faster
  // the closer the flight gets, with some noise each day.
  const weeks = Array.from({ length: 16 }, (_, i) => {
    const prices = Array.from({ length: 7 }, (_, day) => {
      const left = 16 - i - day / 7;
      const trend = 138 + 1.1 * (left - 9) ** 2 + 190 * Math.exp(-left / 1.6);
      return Math.round(trend + (random() - 0.5) * 40);
    });
    return {
      week: 16 - i,
      first: prices[0],
      high: Math.max(...prices),
      low: Math.min(...prices),
      last: prices[6],
    };
  });
  const cheapest = weeks.reduce((a, b) => (b.low < a.low ? b : a));

  return (
    <CandlestickChart
      label={`The fare by week, lowest at ${dollars.format(cheapest.low)}, ${cheapest.week} weeks out`}
      showLabel
      type="ohlc"
      data={weeks}
      dataKey={{
        x: 'week',
        open: 'first',
        high: 'high',
        low: 'low',
        close: 'last',
      }}
      upColor="danger"
      downColor="success"
      xAxisLabel="Weeks before the flight"
      valueFormatter={value => dollars.format(value)}
      yAxisProps={{ domain: [0, 450], ticks: [0, 150, 300, 450] }}
      barProps={{ strokeWidth: 2 }}
      labels={{ open: 'Start of week', close: 'End of week' }}
      height={340}
    />
  );
}
```
