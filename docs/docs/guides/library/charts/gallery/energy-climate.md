---
title: Energy and Climate
sidebar_label: Energy and Climate
sidebar_position: 13
description: A day's demand and its forecast, generation by source, solar output against use, output against capacity, heating against the cold, temperature against a long-run average and a wind rose.
---

# Energy and Climate

Charts for a grid operator's screen, a home energy app or a weather station's report: where the
power comes from and when it's wanted, how a building uses it, and how a year's weather sits against
the years before it. Where an example needs a week of hours or decades of months, a few lines of
seeded random numbers make them, so change a seed and the chart redraws from new weather.

:::note

The grid, the buildings, the weather station and every number on this page are made up to show the
charts. They say nothing about any real power system or the real climate.

:::

---

## The Grid

### A Day's Demand

A small made-up grid at two in the afternoon: demand so far as a solid line, and the rest of the
day's forecast as a dashed one, inside a band for how far off it could be. The band widens because
an hour from now is easier to call than tonight. A line at the plant already running makes the
question for the control room plain: the forecast stays under it, but the top of the band goes over
for a while around the evening peak, so it's worth having something ready to start.

```tsx live
function example() {
  const now = 28; // half hours since midnight, so 14:00
  const running = 1450; // MW of plant already on
  const clock = (half: number) =>
    `${String(Math.floor(half / 2)).padStart(2, '0')}:${half % 2 ? '30' : '00'}`;
  // A low overnight, a morning rise and a taller evening peak at 18:30.
  const demandAt = (half: number) =>
    820 +
    300 * Math.exp(-(((half - 17) / 6) ** 2)) +
    240 * Math.exp(-(((half - 26) / 7) ** 2)) +
    560 * Math.exp(-(((half - 37) / 6) ** 2));

  const day = Array.from({ length: 48 }, (_, half) => {
    const demand = Math.round(demandAt(half));
    const spread = Math.round(28 * Math.sqrt(Math.max(0, half - now)));
    return {
      time: clock(half),
      // The two lines meet at the present.
      actual: half <= now ? demand : null,
      forecast: half >= now ? demand : null,
      low: half >= now ? demand - spread : null,
      high: half >= now ? demand + spread : null,
    };
  });

  return (
    <LineChart
      label="Demand today, with the forecast from 14:00"
      description={`The forecast line is dashed. ${running} MW of plant is running.`}
      data={day}
      dataKey="time"
      series={[
        { name: 'actual', label: 'Demand so far', color: 'link' },
        {
          name: 'forecast',
          label: 'Forecast (dashed)',
          color: 'link',
          strokeDasharray: '6 4',
        },
      ]}
      bands={[
        {
          series: 'forecast',
          lower: 'low',
          upper: 'high',
          label: 'Likely range',
          lowerLabel: 'Range, low',
          upperLabel: 'Range, high',
        },
      ]}
      referenceLines={[
        {
          y: running,
          label: 'Running plant',
          labelPosition: 'insideBottomLeft',
        },
        { x: clock(now), label: 'Now', labelPosition: 'insideBottomLeft' },
      ]}
      unit=" MW"
      yAxisProps={{ width: 80, domain: [600, 1600], tickCount: 6 }}
      xAxisProps={{
        ticks: day.filter((_, i) => i % 6 === 0).map(row => row.time),
      }}
      hasDots={false}
      hasLegend
      height={340}
    />
  );
}
```

### Generation by Source

A week of the same kind of grid, hour by hour, with each source's output stacked on the one below,
so the top of the stack is everything the grid made. The steady source goes at the bottom, where its
flat top is easy to read, the ones that follow the weather go in the middle, and gas goes on top to
fill whatever gap is left, so its band swells on still evenings and thins when the wind picks up. A
week of hours is a lot to read at once, so a Recharts `Brush`, imported from `recharts` and passed
as the chart's child, sits under the axis. Drag its ends in to look at a day or two.

```tsx live
import { Brush } from 'recharts';

function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed blows the same wind
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(21);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // The wind drifts from hour to hour, and clouds take a share of each day's
  // sun. Gas makes up what the others leave of the demand.
  let wind = 420;
  const hours = days.flatMap((day, d) => {
    const clearSky = 0.45 + random() * 0.55;
    return Array.from({ length: 24 }, (_, hour) => {
      wind = Math.min(780, Math.max(40, wind + (random() - 0.5) * 130));
      const sun = Math.max(0, Math.sin(((hour - 6) / 13) * Math.PI));
      const morning = 170 * Math.exp(-(((hour - 8) / 2.5) ** 2));
      const evening = 330 * Math.exp(-(((hour - 19) / 3) ** 2));
      const demand = (d < 5 ? 1080 : 960) + morning + evening;
      const hydro = 260;
      const solar = hour > 19 ? 0 : Math.round(420 * sun * clearSky);
      return {
        time: `${day} ${String(hour).padStart(2, '0')}:00`,
        hydro,
        wind: Math.round(wind),
        solar,
        gas: Math.max(0, Math.round(demand - hydro - wind - solar)),
      };
    });
  });

  return (
    <AreaChart
      label="Generation by source, one week, by the hour"
      type="stacked"
      data={hours}
      dataKey="time"
      series={[
        { name: 'hydro', label: 'Hydro', color: 'link' },
        { name: 'wind', label: 'Wind', color: 'primary' },
        { name: 'solar', label: 'Solar', color: 'warning' },
        { name: 'gas', label: 'Gas', color: 'grey' },
      ]}
      unit=" MW"
      yAxisProps={{ width: 80 }}
      hasGradient={false}
      fillOpacity={0.6}
      hasLegend
      height={400}
    >
      <Brush
        dataKey="time"
        height={28}
        travellerWidth={12}
        stroke="var(--bulma-text)"
        fill="var(--bulma-scheme-main)"
      />
    </AreaChart>
  );
}
```

### Output Against Capacity

What each kind of plant on the grid made over a year, as a share of what it would have made running
flat out all year. The shares all run from 0 to 100, so half rings read like a row of dials, with
`startAngle` and `endAngle` sweeping them from left to right over the top. A low share isn't a
fault. Solar has nights and clouds, and the gas plant spends most of its time waiting to be needed.
Each name carries the plant's size, since the biggest plant isn't the one that works the hardest.

```tsx live
function example() {
  const hoursInYear = 8760;
  // Each plant's capacity in MW, and what it made in the year in MWh.
  const plants = [
    { name: 'Gas', capacity: 1200, made: 3_260_000, color: 'grey' },
    { name: 'Solar', capacity: 450, made: 630_000, color: 'warning' },
    { name: 'Wind', capacity: 800, made: 2_520_000, color: 'primary' },
    { name: 'Hydro', capacity: 380, made: 2_260_000, color: 'link' },
  ];

  return (
    <RadialBarChart
      label="Output over the year, as a share of capacity"
      data={plants.map(({ name, capacity, made, color }) => ({
        name: `${name}, ${capacity.toLocaleString('en-US')} MW`,
        value: Math.round((made / (capacity * hoursInYear)) * 100),
        color,
      }))}
      max={100}
      unit="%"
      startAngle={180}
      endAngle={0}
      chartProps={{ cy: '88%', innerRadius: '30%', outerRadius: '110%' }}
      showLabels
      hasLegend
      height={280}
    />
  );
}
```

---

## In a Building

### Solar Against Use

One spring day in a house with panels on the roof: what the panels made less what the house used,
every half hour. An area split at zero puts the two halves of the day on either side of a line.
Above it the house has power to spare and sells it, and below it the house is buying. The size of
each area is the amount of energy, and the caption, shown with `showLabel`, adds the two up. The
midday surplus is bigger than the rest of the day's shortfall, but it comes at the wrong time, which
is the case for a battery.

```tsx live
function example() {
  const clock = (half: number) =>
    `${String(Math.floor(half / 2)).padStart(2, '0')}:${half % 2 ? '30' : '00'}`;
  const hump = (half: number, peak: number, width: number) =>
    Math.exp(-(((half - peak) / width) ** 2));

  // Power in kW each half hour: the panels follow the sun from 06:00 to
  // 19:00, and the house wakes at 07:00 and cooks at 18:30.
  const day = Array.from({ length: 48 }, (_, half) => {
    const solar = Math.max(0, 4.2 * Math.sin(((half - 12) / 26) * Math.PI));
    const use = 0.35 + 1.5 * hump(half, 15, 2.5) + 2.6 * hump(half, 38, 4);
    const made = half > 12 && half < 38 ? solar : 0;
    return { time: clock(half), net: Math.round((made - use) * 100) / 100 };
  });
  // Half an hour at 1 kW is 0.5 kWh.
  const energy = (sign: number) =>
    day.reduce((sum, { net }) => sum + Math.max(0, sign * net) / 2, 0);

  return (
    <AreaChart
      label={`Solar less use: ${energy(1).toFixed(1)} kWh sold, ${energy(-1).toFixed(1)} kWh bought`}
      showLabel
      type="split"
      splitColors={['warning', 'link']}
      data={day}
      dataKey="time"
      series={[{ name: 'net', label: 'Solar less use' }]}
      referenceLines={[{ y: 0 }]}
      unit=" kW"
      yAxisProps={{ width: 70 }}
      xAxisProps={{
        ticks: day.filter((_, i) => i % 6 === 0).map(row => row.time),
      }}
      fillOpacity={0.4}
      height={320}
    />
  );
}
```

### Heating Against the Cold

A year of days in a made-up office, each a point placed by how cold it was outside and how much
energy the heating used. A scatter shows the rule the building runs by. Down to about 16 °C the
heating stays off, and below that every degree costs about the same again, so the points bend up in
a line. Weekends make a second, lower line, since the office is empty and the heating is turned
down. A weekend point up among the weekdays is one when somebody left it on. The two groups have
their own shapes as well as their own colors, and a line marks the 16 degrees.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same year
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
  const dateOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
  const balance = 16; // °C outside, above which the heating stays off

  const days = Array.from({ length: 365 }, (_, i) => {
    const date = new Date(Date.UTC(2025, 0, 1 + i));
    const season = -Math.cos(((i - 20) / 365) * 2 * Math.PI);
    const outside = 10 + 9 * season + (random() - 0.5) * 9;
    const weekend = date.getUTCDay() % 6 === 0;
    // On two Saturdays the heating was left on.
    const leftOn = i === 38 || i === 332;
    const perDegree = weekend && !leftOn ? 9 : 24;
    const heating = Math.max(0, balance - outside) * perDegree;
    return {
      day: dateOf.format(date),
      weekend,
      outside: Math.round(outside * 10) / 10,
      heating: Math.round(heating * (0.85 + random() * 0.3)),
    };
  });

  return (
    <ScatterChart
      label="Heating used against the temperature outside, each day of a year"
      dataKey={{ x: 'outside', y: 'heating' }}
      nameKey="day"
      series={[
        {
          name: 'weekdays',
          label: 'Weekdays',
          color: 'link',
          data: days.filter(({ weekend }) => !weekend),
        },
        {
          name: 'weekends',
          label: 'Weekends',
          color: 'warning',
          shape: 'triangle',
          data: days.filter(({ weekend }) => weekend),
        },
      ]}
      referenceLines={[
        { x: balance, label: `${balance} °C`, labelPosition: 'insideTopRight' },
      ]}
      xAxisLabel="Outside"
      yAxisLabel="Heating"
      xUnit=" °C"
      unit=" kWh"
      yAxisProps={{ width: 90 }}
      scatterProps={{ fillOpacity: 0.6 }}
      hasLegend
      height={380}
    />
  );
}
```

---

## The Weather Station

### Temperature Against the Average

Thirty years of months at a made-up station, each shaded by how far it was from that month's average
over the whole run. Taking the average away takes the seasons out, so a mild January and a hot July
show up alike. A diverging scale suits a value with a middle that means something: a month close to
its average fades into the page, warm ones run to red and cool ones to blue. Read down a column for
a year and along a row for a month. The station's numbers drift up a little over the run, so the
blue thins out toward the right.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same weather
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
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const years = Array.from({ length: 30 }, (_, i) => 1996 + i);
  const signed = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  // Each month's mean temperature: the season, a slow drift up, a spell that
  // carries over from the month before, and chance.
  let spell = 0;
  const readings = years.flatMap((year, y) =>
    months.map((month, m) => {
      spell = spell * 0.5 + (random() + random() + random() - 1.5) * 1.8;
      const season = 9.5 - 7.5 * Math.cos(((m - 0.5) / 12) * 2 * Math.PI);
      return { year, month, mean: season + y * 0.05 + spell };
    })
  );
  const cells = readings.map(({ year, month, mean }) => {
    const same = readings.filter(reading => reading.month === month);
    const average =
      same.reduce((sum, reading) => sum + reading.mean, 0) / same.length;
    return { year, month, difference: mean - average };
  });

  return (
    <Heatmap
      label="Monthly temperature against its 30-year average"
      data={cells}
      dataKey={{ x: 'year', y: 'month', value: 'difference' }}
      yCategories={months}
      colorScale="diverging"
      lowColor="link"
      highColor="danger"
      domain={[-3, 0, 3]}
      valueLabel="Against the average"
      valueFormatter={value => signed.format(value)}
      unit=" °C"
      xAxisLabel="Year"
      yAxisLabel="Month"
      yAxisProps={{ interval: 0 }}
      height={400}
    />
  );
}
```

### Where the Wind Comes From

The share of the station's hours that the wind blew from each of sixteen directions, in winter and
in summer. Directions go around, so a radar chart fits them the way a compass does: north at the
top, east on the right, and a shape that reaches out toward wherever the wind comes from.
`grid="circle"` draws the rings round, as a wind rose has them. In winter most of it comes from the
southwest, and in summer a sea breeze pulls the shape round toward the east. The summer outline is
dashed, so the two tell apart by more than their color.

```tsx live
function example() {
  const directions = [
    'N',
    'NNE',
    'NE',
    'ENE',
    'E',
    'ESE',
    'SE',
    'SSE',
    'S',
    'SSW',
    'SW',
    'WSW',
    'W',
    'WNW',
    'NW',
    'NNW',
  ];
  // How often the wind blows from a direction, before it's made a share: a
  // little from everywhere, and a hump around each direction it favors.
  const around = (i: number, center: number, width: number) => {
    const apart = Math.abs(i - center);
    return Math.exp(-((Math.min(apart, 16 - apart) / width) ** 2));
  };
  const share = (weightOf: (i: number) => number) => {
    const weights = directions.map((_, i) => weightOf(i));
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    return weights.map(weight => Math.round((weight / total) * 1000) / 10);
  };
  const winter = share(i => 0.15 + around(i, 10, 2.2));
  const summer = share(
    i => 0.2 + 0.9 * around(i, 4, 1.8) + 0.45 * around(i, 10, 2)
  );

  return (
    <RadarChart
      label="Wind direction, share of hours, winter against summer"
      description="The summer outline is dashed."
      data={directions.map((direction, i) => ({
        direction,
        winter: winter[i],
        summer: summer[i],
      }))}
      dataKey="direction"
      series={[
        { name: 'winter', label: 'Winter', color: 'link' },
        {
          name: 'summer',
          label: 'Summer',
          color: 'warning',
          strokeDasharray: '6 4',
        },
      ]}
      angleAxisLabel="Wind from"
      unit="%"
      grid="circle"
      hasRadiusAxis
      radiusAxisProps={{ angle: 78.75, domain: [0, 20], ticks: [5, 10, 15] }}
      fillOpacity={0.2}
      chartProps={{ outerRadius: '75%' }}
      hasLegend
      height={420}
    />
  );
}
```
