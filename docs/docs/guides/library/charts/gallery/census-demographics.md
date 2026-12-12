---
title: Census and Demographics
sidebar_label: Census and Demographics
sidebar_position: 6.5
description: A population pyramid, population over time, age by region, a map of the share over 65, urban and rural by region, migration flows, household size, household income spread and income by percentile.
---

# Census and Demographics

Charts for a census report, a planning office's dashboard or a demographics class: who lives in a
country by age and sex, how that changed over the years, where people live and where they move, and
how big households are and what they earn. The country is made up, and so are its regions and every
number on this page. Where an example needs a lot of numbers, a few lines work them out, from a
formula or from seeded random numbers, so change one and the chart redraws with a new country.

---

## Population

### Population Pyramid

Everyone in the country by sex and five-year age band, men to the left of zero and women to the
right. A pyramid is a bar chart on its side that diverges from zero: `orientation="vertical"` puts
the ages down the side, and [`type="diverging"`](../../../../api/charts/barchart.md#diverging) runs
the first series, the men, left of zero and the second, the women, right, from counts that are all
positive. The tooltip and the data table give those counts as they are. The axis still runs
negative on the left, so the `tickFormatter` in `xAxisProps`, which writes its ticks in shorter
numbers, drops the sign the way the chart's own ticks do. `reversed` in `yAxisProps` puts the
youngest at the bottom, where a pyramid has them. The base narrows
because births have fallen for decades, a baby boom bulges from 55 to 64, and from 60 up the women's
side is wider, more so with each band, since women live longer. The top band is open, everyone 85
and over, which is why the women's bar there is wider than the one under it.

```tsx live
function example() {
  const people = new Intl.NumberFormat('en-US');
  const short = new Intl.NumberFormat('en-US', { notation: 'compact' });
  // How many babies were born in the year `age` years ago: fewer each year
  // for decades, but for a baby boom about 60 years ago.
  const born = (age: number) =>
    52_000 + 400 * age + 30_000 * Math.exp(-(((age - 60) / 6) ** 2));
  // The share of them still alive at `age`. Few die young, and most die
  // between 70 and 95, women a few years later than men.
  const alive = (age: number, lifespan: number) =>
    Math.exp(-((age / lifespan) ** 8));
  // The people of one sex from age `from` to `to`, about 51 boys born for
  // every 49 girls.
  const count = (from: number, to: number, share: number, lifespan: number) => {
    let total = 0;
    for (let age = from; age <= to; age++) {
      total += born(age) * share * alive(age, lifespan);
    }
    return Math.round(total);
  };
  // Five-year bands up to 80–84, then everyone 85 and over.
  const bands = Array.from({ length: 18 }, (_, i) => {
    const from = i * 5;
    const to = i === 17 ? 100 : from + 4;
    return {
      age: i === 17 ? '85+' : `${from}–${to}`,
      men: count(from, to, 0.51, 80),
      women: count(from, to, 0.49, 85),
    };
  });

  return (
    <BarChart
      label="Population by age and sex"
      description="Men to the left, women to the right. The base narrows as births have fallen, a baby boom bulges from 55 to 64, and from 60 up there are more women than men."
      type="diverging"
      orientation="vertical"
      data={bands}
      dataKey="age"
      series={[
        { name: 'men', label: 'Men', color: 'link' },
        { name: 'women', label: 'Women', color: 'warning' },
      ]}
      chartProps={{ barCategoryGap: 1 }}
      valueFormatter={value => people.format(value)}
      xAxisProps={{
        domain: [-250_000, 250_000],
        ticks: [-200_000, -100_000, 0, 100_000, 200_000],
        tickFormatter: value => short.format(Math.abs(value)),
      }}
      yAxisProps={{ reversed: true }}
      xAxisLabel="People"
      yAxisLabel="Age"
      hasLegend
      height={420}
    />
  );
}
```

### Population over Time

The country's people in three age groups from 1955 to 2025, stacked, so the top edge is the whole
population and each band is the part one group makes up. Stacked areas show the total and its parts
over the same years at once. Children peak with the baby boom around 1970 and have been fewer
since, the working-age group grows as the boom grows up and then levels off, and the group over 65
grows faster each decade, to five times what it was. Hover a year for each group's count.

```tsx live
function example() {
  const people = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
  });
  // Each age group's people in each year, `t` years after 1955.
  const years = Array.from({ length: 71 }, (_, t) => ({
    year: String(1955 + t),
    // Fewer children each year, but for the baby boom, at its height
    // around 1970.
    children: Math.round(
      820_000 + 4_000 * (70 - t) + 380_000 * Math.exp(-(((t - 16) / 9) ** 2))
    ),
    // The working-age group grows as the boom grows up, then levels off.
    working: Math.round(2_250_000 + 1_400_000 * (1 - Math.exp(-t / 25))),
    // The group over 65 grows to five times its size, faster each decade.
    older: Math.round(239_000 * 5 ** (t / 70)),
  }));

  return (
    <AreaChart
      label="Population by age group, 1955 to 2025"
      description="The population grows from 3.6 million to 5.6 million. Children peak around 1970, and the group over 65 grows to five times its size."
      type="stacked"
      data={years}
      dataKey="year"
      series={[
        { name: 'children', label: 'Under 15', color: 'success' },
        { name: 'working', label: '15 to 64', color: 'link' },
        { name: 'older', label: '65 and over', color: 'warning' },
      ]}
      valueFormatter={value => people.format(value)}
      xAxisLabel="Year"
      hasGradient={false}
      fillOpacity={0.6}
      xAxisProps={{
        ticks: ['1960', '1970', '1980', '1990', '2000', '2010', '2020'],
      }}
      hasLegend
      height={340}
    />
  );
}
```

### Age by Region

Each region as one bar split into four age groups, as shares of its people. `type="percent"`
stacks every bar to the same length, so a region of a million and a half compares with one of a few
hundred thousand, and the tooltip and the data table still give the counts. The regions are sorted
by their share over 65: Corvale, the capital, is the youngest, with the most people from 18 to 39,
and the rural regions at the bottom are the oldest.

```tsx live
function example() {
  const people = new Intl.NumberFormat('en-US');
  const groups = [
    { name: 'children', label: 'Under 18', color: 'success' },
    { name: 'young', label: '18 to 39', color: 'info' },
    { name: 'middle', label: '40 to 64', color: 'link' },
    { name: 'older', label: '65 and over', color: 'warning' },
  ];
  // Each region's people in thousands, in the order of `groups`, from the
  // smallest share over 65 to the largest.
  const regions: [string, ...number[]][] = [
    ['Corvale', 257, 511, 498, 224],
    ['Eastholm', 153, 224, 295, 158],
    ['Aldmere', 145, 172, 268, 155],
    ['Dunrick', 127, 148, 256, 159],
    ['Graymarch', 116, 129, 234, 151],
    ['Brindle', 85, 91, 187, 127],
    ['Fennick', 64, 66, 147, 113],
    ['Highwold', 53, 55, 126, 106],
  ];

  return (
    <BarChart
      label="Age groups by region, as shares of each region's people"
      type="percent"
      orientation="vertical"
      data={regions.map(([region, ...counts]) => ({
        region,
        ...Object.fromEntries(
          groups.map((group, i) => [group.name, counts[i] * 1000])
        ),
      }))}
      dataKey="region"
      series={groups}
      valueFormatter={value => people.format(value)}
      yAxisLabel="Region"
      yAxisProps={{ width: 100 }}
      hasLegend
      height={360}
    />
  );
}
```

---

## Where People Live

### Share over 65 by Region

The regions on a map of the country, each shaded by the share of its people who are 65 and over,
worked out from the same counts as [Age by Region](#age-by-region), each region's four age groups.
The bars there rank the regions, and the map shows where they are: the share is lowest in Corvale,
the capital, on the south coast, higher in the regions around it, and higher again in the ones
beyond them, most of all in Highwold, in the north. A map like this shows a share or a rate rather
than a count, since a count would mostly say which regions have the most people. The country is made
up, so its regions are shapes laid out by hand on a flat grid, which
[`projection="identity"`](../../../../api/charts/choroplethchart.md#flat-shapes) draws as they are.
A real country's map loads its outlines from a GeoJSON file instead, in longitude and latitude, and
a map projection lays them flat. The scale runs to `warning`, the color the page's other charts give
the group over 65. Hover a region, or tab to the map and use the arrow keys, for its share.

```tsx live
function example() {
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  // The country's regions as GeoJSON, held in state so they're built once,
  // since the chart lays the map out again whenever its shapes change.
  const [country] = useState(() => {
    // Each region's outline, laid out by hand: x, y pairs in order round it,
    // x running east and y north. Neighbors share the points on the border
    // between them, so their outlines meet.
    const outlines: Record<string, number[]> = {
      Graymarch: [
        12, 44, 16, 6, 50, 18, 95, 12, 80, 66, 100, 120, 8, 132, 0, 92,
      ],
      Aldmere: [
        95, 12, 120, 0, 158, 10, 190, 6, 200, 60, 182, 116, 140, 128, 100, 120,
        80, 66,
      ],
      Corvale: [
        190, 6, 212, 26, 236, 8, 280, 4, 262, 64, 272, 118, 235, 124, 182, 116,
        200, 60,
      ],
      Eastholm: [
        280, 4, 310, 0, 340, 14, 372, 10, 395, 38, 412, 84, 392, 126, 310, 130,
        272, 118, 262, 64,
      ],
      Fennick: [
        8, 132, 100, 120, 140, 128, 128, 170, 150, 214, 60, 236, 14, 220, 28,
        178,
      ],
      Dunrick: [
        140, 128, 182, 116, 235, 124, 272, 118, 310, 130, 322, 176, 300, 220,
        150, 214, 128, 170,
      ],
      Brindle: [
        310, 130, 392, 126, 420, 160, 404, 190, 385, 210, 340, 248, 300, 220,
        322, 176,
      ],
      Highwold: [
        60, 236, 150, 214, 300, 220, 340, 248, 326, 282, 282, 292, 252, 322,
        196, 312, 150, 326, 112, 296, 78, 270,
      ],
    };
    return {
      type: 'FeatureCollection',
      features: Object.entries(outlines).map(([name, outline]) => {
        const ring: number[][] = [];
        for (let i = 0; i < outline.length; i += 2) {
          ring.push([outline[i], outline[i + 1]]);
        }
        // GeoJSON closes a ring by repeating its first point.
        return {
          type: 'Feature',
          id: name,
          geometry: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
        };
      }),
    };
  });
  // Each region's people in thousands, under 18, 18 to 39, 40 to 64, and 65
  // and over, from the youngest region to the oldest.
  const regions: [string, number, number, number, number][] = [
    ['Corvale', 257, 511, 498, 224],
    ['Eastholm', 153, 224, 295, 158],
    ['Aldmere', 145, 172, 268, 155],
    ['Dunrick', 127, 148, 256, 159],
    ['Graymarch', 116, 129, 234, 151],
    ['Brindle', 85, 91, 187, 127],
    ['Fennick', 64, 66, 147, 113],
    ['Highwold', 53, 55, 126, 106],
  ];

  return (
    <ChoroplethChart
      label="Share of people 65 and over by region"
      description="The share is lowest in Corvale, the capital, on the south coast, higher in the regions around it, and highest in Highwold, in the north."
      shapes={country}
      projection="identity"
      data={regions.map(([region, children, young, middle, older]) => ({
        region,
        share: older / (children + young + middle + older),
      }))}
      dataKey={{ region: 'region', value: 'share' }}
      highColor="warning"
      valueFormatter={value => percent.format(value)}
      regionLabel="Region"
      valueLabel="Share 65 and over"
      height={360}
    />
  );
}
```

### Urban and Rural by Region

Each region in the inner ring, sized by its people, and the people in its towns and cities and in
the country around them in the ring outside. A sunburst shows both at once: how big each region is,
and how much of it is urban. The regions go round from the most urban to the most rural, so the
urban part of each one shrinks as you go. The regions take two greys in turn, and the two settings
take a color each in every region, so the outer ring reads as one comparison. Hover a sector for
its people and its share of the country, and the data table gives every sector's.

```tsx live
function example() {
  const people = new Intl.NumberFormat('en-US');
  // Each region's people in towns and cities, and in the country around
  // them, from the most urban region to the most rural.
  const regions = [
    { name: 'Corvale', urban: 1_401_000, rural: 89_000 },
    { name: 'Eastholm', urban: 647_000, rural: 183_000 },
    { name: 'Aldmere', urban: 488_000, rural: 252_000 },
    { name: 'Dunrick', urban: 400_000, rural: 290_000 },
    { name: 'Graymarch', urban: 328_000, rural: 302_000 },
    { name: 'Brindle', urban: 201_000, rural: 289_000 },
    { name: 'Fennick', urban: 113_000, rural: 277_000 },
    { name: 'Highwold', urban: 75_000, rural: 265_000 },
  ];

  return (
    <SunburstChart
      label="Urban and rural population by region"
      description="Corvale, the capital region, is almost all urban, and Highwold is mostly rural."
      data={regions.map((region, i) => ({
        name: region.name,
        color: i % 2 === 0 ? 'grey-dark' : 'grey',
        children: [
          { name: 'Urban', value: region.urban, color: 'link' },
          { name: 'Rural', value: region.rural, color: 'success' },
        ],
      }))}
      valueFormatter={value => people.format(value)}
      height={380}
    />
  );
}
```

### Migration Flows

A year of moves between five of the regions, each a link as wide as the people who made it. A
Sankey draws flows that only run forward, so a region can't send people to a node that sends people
back to it: each region is listed twice instead, "From" on the left and "To" on the right, which is
how a Sankey draws moves both ways. The big flows stand out at once: people move to Corvale from
every region, and more move out of Corvale to Aldmere, next door, than the other way. Hover a region
on the left for everyone who left it, and on the right for everyone who arrived.

```tsx live
function example() {
  const people = new Intl.NumberFormat('en-US');
  const regions = [
    { name: 'Corvale', color: 'link' },
    { name: 'Eastholm', color: 'info' },
    { name: 'Aldmere', color: 'success' },
    { name: 'Dunrick', color: 'warning' },
    { name: 'Graymarch', color: 'primary' },
  ];
  // Each region twice, so a flow can run both ways between two of them:
  // where people moved from, then where they moved to.
  const nodes = [
    ...regions.map(region => ({ ...region, name: `From ${region.name}` })),
    ...regions.map(region => ({ ...region, name: `To ${region.name}` })),
  ];
  // The people who moved from each region (a row) to each of the others (a
  // column) in the year, both in the order of `regions`.
  const moves = [
    [0, 4_200, 11_800, 2_600, 1_900],
    [7_600, 0, 1_700, 2_400, 1_100],
    [9_400, 2_100, 0, 1_300, 900],
    [6_900, 2_800, 1_500, 0, 1_800],
    [5_200, 1_400, 1_200, 2_300, 0],
  ];

  return (
    <Sankey
      label="Moves between five regions in a year"
      description="Corvale gains people from every region but Aldmere, which gains more from Corvale than it sends there."
      data={{
        nodes,
        links: moves.flatMap((row, from) =>
          row.flatMap((value, to) =>
            from === to
              ? []
              : [{ source: from, target: regions.length + to, value }]
          )
        ),
      }}
      labels={{
        source: 'Origin',
        target: 'Destination',
        value: 'People',
        total: 'People',
      }}
      valueFormatter={value => people.format(value)}
      height={380}
    />
  );
}
```

---

## Households and Income

### Household Size

Every household by how many people live in it. A donut suits a few parts of one whole, and its
middle holds the total. Two-person households are the most common and people living alone come close
behind, together more than half the ring. The labels give each size's share and the tooltip its
count. The total in the middle is drawn only, so the `description` gives it to a screen reader as
well.

```tsx live
function example() {
  const households = new Intl.NumberFormat('en-US');
  const millions = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const sizes = [
    { name: '1 person', value: 667_000 },
    { name: '2 people', value: 782_000 },
    { name: '3 people', value: 345_000 },
    { name: '4 people', value: 299_000 },
    { name: '5 people', value: 138_000 },
    { name: '6 or more', value: 69_000 },
  ];
  const total = sizes.reduce((sum, size) => sum + size.value, 0);

  return (
    <PieChart
      label="Households by number of people"
      description={`${households.format(total)} households in all.`}
      data={sizes}
      isDonut
      centerLabel={millions.format(total)}
      valueFormatter={value => households.format(value)}
      showLabels
      labelsType="percent"
      hasLegend
      height={340}
    />
  );
}
```

### Household Income Spread

Ten thousand households counted in $10,000 bins of yearly income, with the median and the mean
marked. Incomes are skewed: most households bunch up below the middle of the range, and a long tail
earns far more, which pulls the mean well above the median. That gap is why a census reports the
median. A reference line on a bar chart of bins stands at a bin rather than a dollar amount, so each
line marks the bin that holds its value, and its label gives the value. The value axis runs on past
its last tick, so the labels sit clear of the tallest bars. The last bin is open, every household at
$200,000 and over, so it stands well above the thin tail of bins just before it.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // households on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(2025);
  // A draw from a normal distribution: the Box-Muller transform of two
  // uniform draws.
  const normal = (mean: number, sd: number) =>
    mean +
    sd *
      Math.sqrt(-2 * Math.log(1 - random())) *
      Math.cos(2 * Math.PI * random());
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  });
  const short = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
  });

  // Each household's yearly income, spread the way incomes are, as the
  // exponential of a normal draw, around a median of $62,000.
  const incomes = Array.from({ length: 10_000 }, () =>
    Math.round(62_000 * Math.exp(normal(0, 0.75)))
  );
  const sorted = [...incomes].sort((a, b) => a - b);
  const median = (sorted[4_999] + sorted[5_000]) / 2;
  const mean = incomes.reduce((sum, income) => sum + income, 0) / 10_000;

  // $10,000 bins up to $200,000, then one open bin for every income above.
  const width = 10_000;
  const last = 20;
  const binOf = (income: number) => Math.min(Math.floor(income / width), last);
  const bins = Array.from({ length: last + 1 }, (_, i) => ({
    income:
      i === last
        ? `${short.format(i * width)}+`
        : `${short.format(i * width)}–${short.format((i + 1) * width)}`,
    households: 0,
  }));
  for (const income of incomes) {
    bins[binOf(income)].households += 1;
  }

  return (
    <BarChart
      label="Yearly income of 10,000 households"
      description={`The median is ${dollars.format(median)} and the mean ${dollars.format(mean)}, pulled above it by the highest incomes.`}
      data={bins}
      dataKey="income"
      series={[{ name: 'households', label: 'Households', color: 'link' }]}
      referenceLines={[
        {
          x: bins[binOf(median)].income,
          label: `Median ${short.format(median)}`,
          labelPosition: 'insideTopRight',
        },
        { x: bins[binOf(mean)].income, label: `Mean ${short.format(mean)}` },
      ]}
      xAxisLabel="Yearly household income"
      yAxisLabel="Households"
      // Room above the tallest bars, and above the last tick, for the labels.
      yAxisProps={{ domain: [0, 1500], ticks: [0, 300, 600, 900, 1200] }}
      chartProps={{ barCategoryGap: 0 }}
      barProps={{ stroke: 'var(--bulma-scheme-main)' }}
      height={340}
    />
  );
}
```

### Income by Percentile

Twenty years of household income: the median as a line, and the 10th to 90th percentile as a band
around it, the range the middle 80% of households fall in. A band says what a median alone can't,
how far apart the households at either end are. A line chart's `bands` draw it from two keys of each
row, and the tooltip and the data table give both ends. Incomes here spread the way a log-normal
distribution does, so each percentile is the median times a factor of the spread, and the spread
widens a little each year. The band's top edge climbs away from the median faster than its bottom
edge, as the highest incomes pull away, and the whole band dips with the median in two lean years.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same raises
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(8);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  // The 10th and 90th percentiles of a log-normal spread sit 1.28 spreads
  // below and above the median, on a log scale.
  const z = 1.2816;
  let median = 44_000;
  const years = Array.from({ length: 20 }, (_, i) => {
    const year = 2006 + i;
    // A raise of 1% to 4% most years, and a 3% fall in two lean years.
    if (i > 0) {
      median *= year === 2010 || year === 2011 ? 0.97 : 1.01 + random() * 0.03;
    }
    // The spread widens a little each year.
    const spread = 0.66 + i * 0.005;
    return {
      year: String(year),
      median: Math.round(median),
      p10: Math.round(median * Math.exp(-z * spread)),
      p90: Math.round(median * Math.exp(z * spread)),
    };
  });

  return (
    <LineChart
      label="Household income by percentile, 2006 to 2025"
      description="The median rises from $44,000 to about $61,000, and the 90th percentile pulls further from it than the 10th."
      data={years}
      dataKey="year"
      series={[{ name: 'median', label: 'Median', color: 'link' }]}
      bands={[
        {
          series: 'median',
          lower: 'p10',
          upper: 'p90',
          label: '10th to 90th percentile',
          lowerLabel: '10th percentile',
          upperLabel: '90th percentile',
        },
      ]}
      valueFormatter={value => dollars.format(value)}
      xAxisLabel="Year"
      height={340}
    />
  );
}
```
