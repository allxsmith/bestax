---
title: Health
sidebar_label: Health
sidebar_position: 10
description: Blood pressure readings, a night's sleep by stage, sleep beside resting heart rate, a clinic's arrivals around the clock, how long people waited and vaccine uptake by district.
---

# Health

Charts for a health diary, a clinic's back office or a public health team: one person's readings
over time, how a walk-in clinic's day goes, and how far a vaccine has reached. The people, the
clinic, the city and the figures are all made up, and nothing here is medical advice or says what a
reading ought to be.

---

## One Person

### Blood Pressure Readings

One made-up person's readings at home, taken every morning and evening and summed up by the week.
Single readings jump about, so the lines are each week's average and the `bands` around them run
from its lowest reading to its highest: the trend and the spread around it in one chart. Both
numbers of a reading share an axis, since they're in the same units. The axis starts at 60 rather
than zero, which a line chart can do where a bar chart shouldn't, since a line's height isn't its
value.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // readings on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(12);

  // Two readings a day, summed up by the week: the average, the lowest and
  // the highest. The sum of three draws bunches up around the middle.
  const spread = (size: number) =>
    ((random() + random() + random()) / 1.5 - 1) * size;
  const summary = (middle: number, size: number) => {
    const readings = Array.from({ length: 14 }, () =>
      Math.round(middle + spread(size))
    );
    return {
      average: Math.round(readings.reduce((a, b) => a + b, 0) / 14),
      low: Math.min(...readings),
      high: Math.max(...readings),
    };
  };
  const weeks = Array.from({ length: 16 }, (_, i) => {
    const systolic = summary(138 - 0.8 * i, 17);
    const diastolic = summary(88 - 0.45 * i, 11);
    return {
      week: i + 1,
      systolic: systolic.average,
      systolicLow: systolic.low,
      systolicHigh: systolic.high,
      diastolic: diastolic.average,
      diastolicLow: diastolic.low,
      diastolicHigh: diastolic.high,
    };
  });
  const first = weeks[0];
  const last = weeks[weeks.length - 1];

  return (
    <LineChart
      label="Weekly blood pressure readings"
      description={`The weekly average goes from ${first.systolic}/${first.diastolic} to ${last.systolic}/${last.diastolic} mmHg.`}
      data={weeks}
      dataKey="week"
      series={[
        { name: 'systolic', label: 'Systolic', color: 'link' },
        { name: 'diastolic', label: 'Diastolic', color: 'success' },
      ]}
      bands={[
        {
          series: 'systolic',
          lower: 'systolicLow',
          upper: 'systolicHigh',
          label: 'Systolic range',
          lowerLabel: 'Systolic, lowest',
          upperLabel: 'Systolic, highest',
        },
        {
          series: 'diastolic',
          lower: 'diastolicLow',
          upper: 'diastolicHigh',
          label: 'Diastolic range',
          lowerLabel: 'Diastolic, lowest',
          upperLabel: 'Diastolic, highest',
        },
      ]}
      yAxisProps={{ domain: [60, 160], ticks: [60, 80, 100, 120, 140, 160] }}
      xAxisLabel="Week"
      yAxisLabel="mmHg"
      hasLegend
      height={340}
    />
  );
}
```

### A Night's Sleep

One night by sleep stage, from lights out to the alarm. A person is in one stage or another with
nothing in between, so the line is a step, `curveType="stepAfter"`, and the stages take the place of
numbers on the value axis: each is a number in the data, in order from deep to awake, and
`valueFormatter` writes its name on the axis, in the tooltip and in the data table. The example adds
up the time in each stage from the same data, and `showLabel` puts the time asleep in the caption.

```tsx live
function example() {
  const stages = ['Deep', 'Light', 'REM', 'Awake'];
  // The night as a list of stretches: the stage, and how many minutes of it.
  const night: [string, number][] = [
    ['Awake', 15],
    ['Light', 25],
    ['Deep', 45],
    ['Light', 20],
    ['REM', 10],
    ['Light', 35],
    ['Deep', 35],
    ['Light', 20],
    ['REM', 20],
    ['Awake', 5],
    ['Light', 45],
    ['Deep', 15],
    ['Light', 25],
    ['REM', 30],
    ['Light', 40],
    ['REM', 35],
    ['Awake', 10],
    ['Light', 20],
    ['REM', 15],
    ['Awake', 5],
  ];
  const start = 22 * 60 + 45;
  const clock = (minutes: number) => {
    const hour = Math.floor(minutes / 60) % 24;
    return `${hour}:${String(minutes % 60).padStart(2, '0')}`;
  };

  // A row for every five minutes, and one more at the end of the night.
  const rows = night
    .flatMap(([stage, minutes]) =>
      Array.from({ length: minutes / 5 }, () => stages.indexOf(stage))
    )
    .map((stage, i) => ({ time: clock(start + i * 5), stage }));
  const end = night.reduce((sum, [, minutes]) => sum + minutes, start);
  rows.push({ time: clock(end), stage: stages.indexOf('Awake') });

  const spent = (stage: string) =>
    night.reduce((sum, [s, minutes]) => sum + (s === stage ? minutes : 0), 0);
  const length = (minutes: number) =>
    `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
  const asleep = end - start - spent('Awake');

  return (
    <LineChart
      label={`One night's sleep: ${length(asleep)} asleep`}
      showLabel
      description={`Deep for ${length(spent('Deep'))}, light for ${length(spent('Light'))} and REM for ${length(spent('REM'))}.`}
      data={rows}
      dataKey="time"
      series={[{ name: 'stage', label: 'Stage', color: 'link' }]}
      curveType="stepAfter"
      hasDots={false}
      valueFormatter={value => stages[value] ?? ''}
      xAxisProps={{ ticks: ['23:00', '1:00', '3:00', '5:00'] }}
      yAxisProps={{ domain: [0, 3], ticks: [0, 1, 2, 3] }}
      xAxisLabel="Time"
      height={260}
    />
  );
}
```

### Sleep and Resting Heart Rate

Four weeks of one made-up person's nights: how long they slept, as bars, and their resting heart
rate the next day, as a line. Two measures in different units need two axes, so a composed chart
draws the hours against the left and, with `hasRightYAxis`, the heart rate against the right. Bars
start at zero, since their length is the value, and the heart rate's axis covers just the range it
moves in. In these made-up numbers the line rises after the short nights, which is what putting the
two on one chart is for. It's a pattern to look into, not proof that one causes the other.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // nights on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(9);
  const day = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // The hours slept: longer at the weekend, with a run of short nights in
  // the third week. The heart rate moves the other way, give or take 1.
  const nights = Array.from({ length: 28 }, (_, i) => {
    const weekend = i % 7 >= 5 ? 0.9 : 0;
    const short = i >= 15 && i <= 18 ? 1.8 : 0;
    const hours = 7 + weekend - short + (random() - 0.5) * 1.2;
    const rate = 62 - 2.4 * (hours - 7) + (random() - 0.5) * 2;
    return {
      night: day.format(Date.UTC(2026, 1, 2 + i)),
      hours: Math.round(hours * 10) / 10,
      rate: Math.round(rate),
    };
  });
  const shortest = nights.reduce((a, b) => (b.hours < a.hours ? b : a));

  return (
    <ComposedChart
      label="Hours slept and the next day's resting heart rate"
      description={`The shortest night, ${shortest.night}, was ${shortest.hours} hours, with a resting heart rate of ${shortest.rate} the next day.`}
      data={nights}
      dataKey="night"
      series={[
        { name: 'hours', label: 'Hours slept', color: 'grey', type: 'bar' },
        {
          name: 'rate',
          label: 'Resting heart rate',
          color: 'danger',
          yAxisId: 'right',
        },
      ]}
      hasRightYAxis
      unit=" h"
      rightUnit=" bpm"
      yAxisProps={{ domain: [0, 12], ticks: [0, 3, 6, 9, 12] }}
      rightYAxisProps={{
        domain: [50, 70],
        ticks: [50, 55, 60, 65, 70],
        width: 60,
      }}
      xAxisLabel="Night of"
      hasLegend
      height={340}
    />
  );
}
```

---

## The Clinic

### Arrivals Around the Clock

How many people walk into a made-up clinic in each hour of an average weekday and an average weekend
day. The clinic never closes, so the day has no start or end, and a radar chart with a spoke per
hour lays it out as a clock face, midnight at the top, where a bar chart would cut the night in two.
Weekdays push out twice, mid-morning and after work, and the weekend is one slow bulge around noon.
`angleAxisProps` names every third hour, so the rim stays readable on a phone, and `grid="circle"`
draws the rings round.

```tsx live
function example() {
  // The arrivals in each hour, from midnight on.
  const weekday = [
    1, 1, 1, 0, 1, 1, 2, 5, 9, 12, 11, 8, 6, 6, 5, 6, 8, 11, 10, 7, 5, 3, 2, 2,
  ];
  const weekend = [
    2, 2, 2, 1, 1, 1, 1, 2, 4, 6, 8, 9, 9, 8, 7, 6, 5, 5, 4, 4, 3, 3, 3, 2,
  ];
  const hours = weekday.map((count, hour) => ({
    hour: `${hour}:00`,
    weekday: count,
    weekend: weekend[hour],
  }));
  const busiest = hours.reduce((a, b) => (b.weekday > a.weekday ? b : a));

  return (
    <RadarChart
      label="Arrivals at the clinic by hour of the day"
      description={`Weekdays are busiest from ${busiest.hour}, with ${busiest.weekday} people in the hour, and weekends around noon.`}
      data={hours}
      dataKey="hour"
      series={[
        { name: 'weekday', label: 'Weekday', color: 'link' },
        {
          name: 'weekend',
          label: 'Weekend day (dashed)',
          color: 'warning',
          strokeDasharray: '5 5',
        },
      ]}
      grid="circle"
      angleAxisProps={{
        tickFormatter: (hour: string) =>
          parseInt(hour) % 3 ? '' : `${parseInt(hour)}`,
      }}
      angleAxisLabel="Hour from"
      hasLegend
      height={380}
    />
  );
}
```

### How Long People Waited

The share of the clinic's visitors seen within so many minutes of arriving, for a sample of visits
from this year and last. An average wait hides the people who waited longest, and a running share
doesn't: pick any wait on the x axis and read off how many were seen by then, or pick a share and
read off the wait. The higher line is the quicker year. The clinic's own target is a reference line
at half an hour, and the example puts this year's share there in the caption with `showLabel`.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // visits on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(5);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());

  // A thousand waits a year in minutes, most of them short and a few very
  // long: the exponential of a normal draw, around a middle wait.
  const waits = (middle: number) =>
    Array.from({ length: 1000 }, () => middle * Math.exp(normal(0, 0.65)));
  const lastYear = waits(31);
  const thisYear = waits(22);
  const seenBy = (sample: number[], minutes: number) =>
    sample.filter(wait => wait <= minutes).length / sample.length;
  const rows = Array.from({ length: 25 }, (_, i) => ({
    minutes: i * 5,
    thisYear: seenBy(thisYear, i * 5),
    lastYear: seenBy(lastYear, i * 5),
  }));
  const target = 30;
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  return (
    <LineChart
      label={`Seen within ${target} minutes: ${percent.format(seenBy(thisYear, target))} of visitors this year`}
      showLabel
      description={`Last year it was ${percent.format(seenBy(lastYear, target))}.`}
      data={rows}
      dataKey="minutes"
      series={[
        { name: 'thisYear', label: 'This year', color: 'link' },
        {
          name: 'lastYear',
          label: 'Last year (dashed)',
          color: 'grey',
          strokeDasharray: '5 5',
        },
      ]}
      referenceLines={[
        {
          x: target,
          label: "The clinic's target",
          labelPosition: 'insideBottomLeft',
        },
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{ ticks: [0, 30, 60, 90, 120] }}
      yAxisProps={{ domain: [0, 1], ticks: [0, 0.25, 0.5, 0.75, 1] }}
      hasDots={false}
      xAxisLabel="Minutes since arriving"
      yAxisLabel="Seen by then"
      hasLegend
    />
  );
}
```

---

## The City

### Vaccine Uptake by District

The share of people offered a winter vaccine who took it, in each district of a made-up city. Every
district is the same hexagon, set roughly where it lies, because on a true map the big, thinly
peopled districts at the edge would drown out the small, crowded ones in the middle. A [choropleth
chart](../../../../api/charts/choroplethchart.md) draws any shapes you give it, so the example works
the hexagons out from a grid and draws them with `projection="identity"`. The scale diverges from
the city's own goal rather than from zero: a district in the page's background color is on the goal,
blue is past it and yellow is short of it. Hover a district, or tab to the map and use the arrow
keys, for its name and share.

```tsx live
function example() {
  const goal = 0.7;
  // Each district's column and row on the grid, and its share. Every second
  // row sits half a hexagon to the right.
  const districts: [string, number, number, number][] = [
    ['Northgate', 1, 0, 0.61],
    ['Ferrycross', 2, 0, 0.66],
    ['Kilnside', 0, 1, 0.58],
    ['Old Mint', 1, 1, 0.71],
    ['Lanternhill', 2, 1, 0.74],
    ['Westering', 0, 2, 0.64],
    ['Market Ward', 1, 2, 0.77],
    ['Glasshouse', 2, 2, 0.82],
    ['Eastfold', 3, 2, 0.75],
    ['Tanner Row', 0, 3, 0.69],
    ['Quayside', 1, 3, 0.79],
    ['Saltmeadow', 2, 3, 0.72],
    ['Southreach', 1, 4, 0.63],
    ['Harbor End', 2, 4, 0.68],
  ];
  // The districts as GeoJSON, held in state so they're built once, since the
  // chart lays the map out again whenever its shapes change. A hexagon's
  // corners lie a unit from its middle, and y runs north.
  const [city] = useState(() => ({
    type: 'FeatureCollection',
    features: districts.map(([name, column, row]) => {
      const x = Math.sqrt(3) * (column + (row % 2) / 2);
      const y = -1.5 * row;
      const corner = (i: number) => {
        const angle = (Math.PI / 3) * (i % 6) + Math.PI / 6;
        return [x + 0.96 * Math.cos(angle), y + 0.96 * Math.sin(angle)];
      };
      const ring = [0, 1, 2, 3, 4, 5, 6].map(corner);
      return {
        type: 'Feature',
        id: name,
        geometry: { type: 'Polygon', coordinates: [ring] },
      };
    }),
  }));
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const reached = districts.filter(([, , , share]) => share >= goal).length;

  return (
    <ChoroplethChart
      label="Vaccine uptake by district"
      description={`${reached} of ${districts.length} districts reached the goal of ${percent.format(goal)}, most of them in the middle of the city and to its east.`}
      shapes={city}
      projection="identity"
      data={districts.map(([district, , , share]) => ({ district, share }))}
      dataKey={{ region: 'district', value: 'share' }}
      colorScale="diverging"
      domain={[goal - 0.15, goal, goal + 0.15]}
      highColor="link"
      lowColor="warning"
      valueFormatter={value => percent.format(value)}
      regionLabel="District"
      valueLabel="Share vaccinated"
      height={360}
    />
  );
}
```
