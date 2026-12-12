---
title: Survey Data
sidebar_label: Survey Data
sidebar_position: 6
description: Likert answers, Net Promoter Score, answers by group, satisfaction by area, top themes, a response rate, ranked-choice rounds and the margin of error.
---

# Survey Data

Charts for a customer survey, a staff pulse or a poll: how people answered, how the answers split
by group, how many people answered at all, and how far to trust the result. The answers are made
up. Where an example needs a lot of them, a few lines of seeded random numbers draw them, and where
it works out a number, a score, a share or an interval, it does it in code you can follow.

---

## Answers

### Likert Answers

Five statements from a made-up company's staff survey, each answered on a scale from strongly
disagree to strongly agree. A diverging bar is the usual way to draw answers like these: each
statement is one bar across zero, disagreement to the left and agreement to the right, so which way
it leans, and how far, shows before you read a number. `type="diverging"` takes the answers in the
scale's order, stacks each side out from the middle and sets the neutral answer across zero, half
on each side, while the legend, the tooltip and the data table keep the scale's order. Not everyone
answers every statement, so the example turns each one's counts into shares of the people who
answered it, then sorts the statements from the most agreed with down. That leaves workload at the
bottom, the one statement more people disagree with than agree with. `xAxisProps` runs the value
axis to 100% each way, which puts zero in the middle. To keep the counts as they came in, pass them
with `type="diverging-percent"` and no `valueFormatter`: each bar is then its statement's split of
the answers shown, and the tooltip gives the counts.

```tsx live
function example() {
  // How many staff gave each answer to each statement, from
  // strongly disagree to strongly agree, in the order the survey
  // asked them. Some people skip a statement, so the totals differ.
  const answers: [string, number[]][] = [
    ["I know what's expected of me", [22, 48, 110, 420, 380]],
    ['I have the tools I need', [60, 150, 210, 380, 160]],
    ['My manager listens to me', [45, 95, 170, 400, 260]],
    ['My workload is manageable', [140, 260, 230, 240, 90]],
    ['I see a future for myself here', [90, 170, 260, 300, 130]],
  ];
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  // Each answer as a share of the people who answered the
  // statement, and the statements from the most agreed with down.
  const shares = answers
    .map(([statement, counts]) => {
      const answered = counts.reduce((sum, count) => sum + count, 0);
      const [sd, d, n, a, sa] = counts.map(count => count / answered);
      return { statement, sd, d, n, a, sa, agree: a + sa };
    })
    .sort((x, y) => y.agree - x.agree);
  const most = shares[0];
  const least = shares[shares.length - 1];

  return (
    <BarChart
      label="How staff answered each statement"
      description={`Most agree with “${most.statement}”, ${percent.format(most.agree)}, and fewest with “${least.statement}”, ${percent.format(least.agree)}.`}
      type="diverging"
      orientation="vertical"
      grid="vertical"
      data={shares}
      dataKey="statement"
      series={[
        { name: 'sd', label: 'Strongly disagree', color: 'danger-50' },
        { name: 'd', label: 'Disagree', color: 'danger-75' },
        { name: 'n', label: 'Neutral', color: 'grey-lighter' },
        { name: 'a', label: 'Agree', color: 'success-75' },
        { name: 'sa', label: 'Strongly agree', color: 'success-50' },
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{ domain: [-1, 1], tickCount: 5 }}
      yAxisProps={{ width: 120 }}
      hasLegend
      height={320}
    />
  );
}
```

### Net Promoter Score

Two years of a made-up meal-kit service's quarterly survey, which asks customers how likely they
are, from 0 to 10, to recommend it. A 9 or 10 is a promoter, a 7 or 8 a passive and anything lower
a detractor, and the score is the promoters' share less the detractors', from -100 to 100. Each
quarter's answers become shares, and `type="percent"` stacks the groups to the same height,
so the bars compare the mix whatever the number who answered, and the tooltip gives each group's
share. The score is the number people ask for, so the example works it out and writes the latest
one in the chart's caption, shown with `showLabel`. A price rise in the third quarter of the first
year shows up as a fatter red band, and the green takes three quarters to grow back past where it
was.

```tsx live
function example() {
  // Each quarter's answers: 0 to 6, 7 or 8, and 9 or 10.
  const quarters = [
    { quarter: 'Q1 2024', detractors: 120, passives: 150, promoters: 190 },
    { quarter: 'Q2 2024', detractors: 112, passives: 148, promoters: 205 },
    { quarter: 'Q3 2024', detractors: 160, passives: 140, promoters: 170 },
    { quarter: 'Q4 2024', detractors: 140, passives: 150, promoters: 185 },
    { quarter: 'Q1 2025', detractors: 122, passives: 156, promoters: 206 },
    { quarter: 'Q2 2025', detractors: 102, passives: 150, promoters: 236 },
    { quarter: 'Q3 2025', detractors: 96, passives: 146, promoters: 252 },
    { quarter: 'Q4 2025', detractors: 90, passives: 148, promoters: 262 },
  ];

  // Each group as a share of the quarter's answers, and the score: the
  // promoters' share less the detractors', in points.
  const shares = quarters.map(q => {
    const answered = q.detractors + q.passives + q.promoters;
    return {
      quarter: q.quarter,
      detractors: q.detractors / answered,
      passives: q.passives / answered,
      promoters: q.promoters / answered,
      score: Math.round(((q.promoters - q.detractors) / answered) * 100),
    };
  });
  const first = shares[0];
  const latest = shares[shares.length - 1];
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const signed = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
  });

  return (
    <BarChart
      label={`Net Promoter Score by quarter: ${signed.format(latest.score)} in ${latest.quarter}`}
      showLabel
      description={`The score is the promoters' share less the detractors'. It went from ${signed.format(first.score)} in ${first.quarter} to ${signed.format(latest.score)} in ${latest.quarter}.`}
      type="percent"
      data={shares}
      dataKey="quarter"
      series={[
        { name: 'detractors', label: 'Detractors (0 to 6)', color: 'danger' },
        { name: 'passives', label: 'Passives (7 or 8)', color: 'grey-light' },
        { name: 'promoters', label: 'Promoters (9 or 10)', color: 'success' },
      ]}
      valueFormatter={value => percent.format(value)}
      hasLegend
      height={340}
    />
  );
}
```

### Answers by Group

One question from a made-up grocery app's survey, "How often do you shop with the app?", with its
answers split by the age of the person answering. Each row of the heatmap is an age group and each
cell the share of that group who gave that answer, so a row adds up to 100% and reads as that
group's own spread of answers. The shading runs from faint for few to strong for many, so the
habit fading from daily to rarely as the groups get older shows as a diagonal band, and the oldest
are the likeliest to say never. `domain` runs the scale from 0% to 50%, round ends for its legend,
and `showLabels` writes each share in its cell, where it fits. A stacked bar per group would show
the same numbers, but the heatmap keeps every answer in a column of its own, which makes one answer
easy to follow down the groups.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // answers on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(3);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  const answers = ['Never', 'Rarely', 'Monthly', 'Weekly', 'Daily'];
  // Where each group's answers center, from 0 (never) to 4 (daily).
  const groups = [
    { group: '18–24', lean: 3.4 },
    { group: '25–34', lean: 3.1 },
    { group: '35–44', lean: 2.6 },
    { group: '45–54', lean: 2.1 },
    { group: '55–64', lean: 1.5 },
    { group: '65+', lean: 0.9 },
  ];

  // Each answer's weight falls away from the group's center, give or take
  // a fifth, and the weights are scaled so that each group's add up to 1.
  const cells = groups.flatMap(({ group, lean }) => {
    const weights = answers.map(
      (_, i) => Math.exp(-((i - lean) ** 2) / 3) * (0.8 + 0.4 * random())
    );
    const total = weights.reduce((sum, weight) => sum + weight, 0);
    return answers.map((answer, i) => ({
      group,
      answer,
      share: weights[i] / total,
    }));
  });

  return (
    <Heatmap
      label="How often people shop with the app, by age"
      data={cells}
      dataKey={{ x: 'answer', y: 'group', value: 'share' }}
      highColor="link"
      domain={[0, 0.5]}
      valueLabel="Share of the age group"
      valueFormatter={value => percent.format(value)}
      xAxisLabel="Answer"
      yAxisLabel="Age"
      showLabels
      height={340}
    />
  );
}
```

### Satisfaction by Area

A made-up hotel's guests score eight parts of their stay from 1 to 5, and the chart sets the
average scores of two kinds of guest against each other. A radar chart gives each area a spoke and
each group a shape, so where the two differ shows as where the shapes part: business travelers mark
down the Wi-Fi and the breakfast, and families the location. The scale runs from 1 at the center,
the lowest score a guest can give, to 5 at the rim, through `radiusAxisProps`, which also turns the
scale between the first two spokes, clear of their names. The families' outline is dashed, so the
two tell apart by more than their color, and `outerRadius` in `chartProps` leaves room around the
rim for the areas' names on a narrow screen.

```tsx live
function example() {
  // The average score each kind of guest gives each area, from 1 to 5.
  // The spokes run clockwise from the top. The shortest names sit on the
  // spokes straight out to the sides, where a name meets the chart's edge
  // first, and the longest at the top.
  const areas = [
    { area: 'Cleanliness', business: 4.3, families: 4.0 },
    { area: 'Check-in', business: 4.4, families: 3.8 },
    { area: 'Room', business: 3.9, families: 4.1 },
    { area: 'Breakfast', business: 3.0, families: 4.4 },
    { area: 'Location', business: 4.6, families: 3.1 },
    { area: 'Wi-Fi', business: 2.5, families: 3.9 },
    { area: 'Staff', business: 4.2, families: 4.5 },
    { area: 'Value', business: 3.4, families: 3.5 },
  ];

  return (
    <RadarChart
      label="Guest satisfaction by area, business travelers against families"
      description="The families' outline is dashed."
      data={areas}
      dataKey="area"
      series={[
        { name: 'business', label: 'Business travelers', color: 'link' },
        {
          name: 'families',
          label: 'Families',
          color: 'warning',
          strokeDasharray: '6 4',
        },
      ]}
      angleAxisLabel="Area"
      valueFormatter={value => value.toFixed(1)}
      hasRadiusAxis
      radiusAxisProps={{ domain: [1, 5], tickCount: 5, angle: 67.5 }}
      fillOpacity={0.2}
      chartProps={{ outerRadius: '70%' }}
      hasLegend
      height={400}
    />
  );
}
```

### Top Themes

What a made-up shopping app's users asked for when the survey let them write anything, once each
answer has been read and coded into themes. An answer can name more than one theme, so the shares
of the people who answered add up to more than 100%, and the chart shows each share on its own
rather than as part of a whole. Bars sorted from the most mentioned down make the ranking the first
thing a reader sees, with "Other" kept at the bottom, where it's read last, whatever its size.
`orientation="vertical"` runs the bars across, which leaves room for the themes' names, and
`showLabels` writes each share at the end of its bar.

```tsx live
function example() {
  const answered = 640;
  // How many of the answers name each theme.
  const themes = [
    { theme: 'Faster checkout', mentions: 184 },
    { theme: 'Fewer notifications', mentions: 98 },
    { theme: 'Better search', mentions: 152 },
    { theme: 'Dark mode', mentions: 61 },
    { theme: 'Other', mentions: 39 },
    { theme: 'Clearer prices', mentions: 126 },
    { theme: 'Offline lists', mentions: 47 },
    { theme: 'More ways to pay', mentions: 73 },
  ];
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });

  // From the most mentioned down, with "Other" last, each as a share of
  // the people who answered.
  const ranked = [...themes]
    .sort(
      (a, b) =>
        Number(a.theme === 'Other') - Number(b.theme === 'Other') ||
        b.mentions - a.mentions
    )
    .map(({ theme, mentions }) => ({ theme, share: mentions / answered }));

  return (
    <BarChart
      label={`What ${answered} users would change about the app`}
      orientation="vertical"
      grid="vertical"
      data={ranked}
      dataKey="theme"
      series={[{ name: 'share', label: 'Share of answers', color: 'link' }]}
      valueFormatter={value => percent.format(value)}
      xAxisProps={{ domain: [0, 0.4] }}
      yAxisProps={{ width: 140 }}
      showLabels
      height={360}
    />
  );
}
```

---

## Fielding and Results

### Response Rate

A made-up staff survey sent to 1,200 people on a Monday and open for four weeks, with a reminder
email each Monday after. The line is the share who have answered so far, and a reference line marks
the 60% the team hoped for. Each email brings a jump that fades over the next few days, and the
weekends barely move it, so the rate climbs a step for each email and reaches the target late in
the third week. Vertical reference lines mark the days the reminders went out. A line suits a
running total that only climbs: the gap to the target says how far it has to go, and the slope how
fast it's getting there.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // answers on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(1);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  const invited = 1200;
  const target = 0.6;
  // The invitation goes out on day 1, a Monday, and a reminder each Monday
  // after.
  const reminders = [8, 15, 22];

  // Each day, some of the people yet to answer do: most the day an email
  // goes out, fewer each day after, and fewer still at the weekend.
  let responded = 0;
  const days = Array.from({ length: 28 }, (_, i) => {
    const day = i + 1;
    const sent = Math.max(1, ...reminders.filter(r => r <= day));
    const weekend = day % 7 === 6 || day % 7 === 0;
    const chance =
      (0.01 + 0.12 * Math.exp(-(day - sent) / 1.5)) *
      (weekend ? 0.4 : 1) *
      (0.8 + 0.4 * random());
    responded += Math.round((invited - responded) * chance);
    return { day, rate: responded / invited };
  });
  const reached = days.find(d => d.rate >= target);

  return (
    <LineChart
      label="Share of staff who have answered the survey, by day"
      description={
        reached
          ? `The survey reached its ${percent.format(target)} target on day ${reached.day}.`
          : `The survey closed short of its ${percent.format(target)} target.`
      }
      data={days}
      dataKey="day"
      series={[{ name: 'rate', label: 'Answered', color: 'link' }]}
      referenceLines={[
        { y: target, label: 'Target', labelPosition: 'insideBottomRight' },
        ...reminders.map(day => ({ x: day, label: 'Reminder' })),
      ]}
      valueFormatter={value => percent.format(value)}
      xAxisLabel="Day"
      yAxisProps={{ domain: [0, 1] }}
      curveType="linear"
      hasDots={false}
      height={320}
    />
  );
}
```

### Ranked-Choice Rounds

A made-up town picks a design for its new flag from five, on ballots that rank them. A ranked-choice
count goes in rounds: if no design has a majority of the ballots still counting, the one with the
fewest drops out, and each of its ballots moves to the next design it ranks that's still in, or
runs out of choices, which counts as exhausted. A Sankey diagram draws each round as a column and
each ballot's move as a flow, as wide as the ballots in it, so the votes a design keeps and the
ones it picks up from each dropout both show. `sort: false` in `chartProps` keeps each design in
the same row from round to round, in the order the nodes are listed, with the exhausted ballots
last. Here Heron leads the first round, but Oak gathers more of the dropouts' ballots and wins the
last.

```tsx live
function example() {
  // Each design's first choices, and its color in every round.
  const designs = [
    { name: 'Heron', color: 'info', first: 310 },
    { name: 'Oak', color: 'success', first: 280 },
    { name: 'River', color: 'link', first: 190 },
    { name: 'Bridge', color: 'warning', first: 130 },
    { name: 'Sun', color: 'danger', first: 90 },
  ];
  // The count's rounds, as the town published them: the design that
  // dropped out each round, the one with the fewest votes then, and how
  // many of its ballots moved to each design still in. The rest ranked
  // nothing still in, and the code below counts them as exhausted.
  const dropouts: { out: string; to: Record<string, number> }[] = [
    { out: 'Sun', to: { Oak: 30, River: 25, Bridge: 20, Heron: 10 } },
    { out: 'Bridge', to: { River: 60, Oak: 45, Heron: 30 } },
    { out: 'River', to: { Oak: 150, Heron: 85 } },
  ];

  // A node for each design in each round it's in, and one, last, for the
  // ballots that run out of choices. `round` holds the nodes of the
  // designs still in, by name, and `votes` their ballots.
  const nodes: { name: string; color: string }[] = [];
  const links: { source: number; target: number; value: number }[] = [];
  const node = (name: string, color: string) => nodes.push({ name, color }) - 1;
  const exhausted: { source: number; value: number }[] = [];
  const votes: Record<string, number> = {};
  let round: Record<string, number> = {};
  for (const design of designs) {
    votes[design.name] = design.first;
    round[design.name] = node(`${design.name}, round 1`, design.color);
  }

  dropouts.forEach(({ out, to }, i) => {
    const next: Record<string, number> = {};
    for (const design of designs) {
      if (design.name in round && design.name !== out) {
        next[design.name] = node(
          `${design.name}, round ${i + 2}`,
          design.color
        );
      }
    }
    // The designs still in keep their ballots, and gain the dropout's.
    for (const [name, target] of Object.entries(next)) {
      links.push({ source: round[name], target, value: votes[name] });
      if (to[name]) {
        links.push({ source: round[out], target, value: to[name] });
        votes[name] += to[name];
      }
    }
    // The dropout's ballots that rank nothing still in.
    const moved = Object.values(to).reduce((sum, value) => sum + value, 0);
    exhausted.push({ source: round[out], value: votes[out] - moved });
    round = next;
  });
  const end = node('Exhausted', 'grey');
  for (const { source, value } of exhausted) {
    links.push({ source, target: end, value });
  }
  const [winner, runnerUp] = Object.keys(round).sort(
    (a, b) => votes[b] - votes[a]
  );

  return (
    <Sankey
      label="Ballots in each round of the flag vote"
      description={`${winner} wins the last round, ${votes[winner]} ballots to ${votes[runnerUp]}.`}
      data={{ nodes, links }}
      labels={{ value: 'Ballots' }}
      chartProps={{ sort: false }}
      height={420}
    />
  );
}
```

### Margin of Error

A made-up city's monthly poll on closing its main street to cars at weekends, asked of a different
500 to 800 residents each wave, with a band for the 95% interval around each wave's share in favor.
The margin of error is half that band, 1.96 standard errors, and a reference line marks half the
residents. A tracked answer is easy to over-read: from the third wave the estimate sits above 50%,
but until the band clears the line, the true share could still be under half. The band is drawn as
the Statistics page's [Confidence Intervals](./statistics-estimates.md#confidence-intervals) draws
one, with a line chart's `bands`, and the tooltip and the data table give its bounds. What this
example adds is the line at half, which turns the band into an answer to the question a poll is
asked: can it call a majority yet?

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed draws the same
  // poll on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(12);
  const percent = new Intl.NumberFormat('en-US', {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  // The share of all residents in favor starts at 46% and gains a point
  // each wave. Each wave asks between 500 and 800 of them.
  const waves = Array.from({ length: 10 }, (_, i) => {
    const share = 0.46 + i * 0.01;
    const asked = 500 + Math.floor(random() * 301);
    let favor = 0;
    for (let resident = 0; resident < asked; resident += 1) {
      if (random() < share) favor += 1;
    }
    // The estimate, and its margin of error: 1.96 standard errors.
    const estimate = favor / asked;
    const margin = 1.96 * Math.sqrt((estimate * (1 - estimate)) / asked);
    return {
      wave: i + 1,
      estimate,
      lower: estimate - margin,
      upper: estimate + margin,
    };
  });
  const clear = waves.find(w => w.lower > 0.5);

  return (
    <LineChart
      label="Residents in favor of a car-free main street at weekends, by wave, with 95% intervals"
      description={
        clear
          ? `The interval first clears 50% in wave ${clear.wave}.`
          : 'The interval never clears 50%.'
      }
      data={waves}
      dataKey="wave"
      series={[{ name: 'estimate', label: 'In favor', color: 'link' }]}
      bands={[
        {
          series: 'estimate',
          lower: 'lower',
          upper: 'upper',
          label: '95% interval',
          lowerLabel: 'Lower bound',
          upperLabel: 'Upper bound',
        },
      ]}
      referenceLines={[{ y: 0.5, label: 'Half' }]}
      valueFormatter={value => percent.format(value)}
      xAxisLabel="Wave"
      yAxisProps={{ domain: [0.35, 0.65], tickCount: 7 }}
      curveType="linear"
      height={320}
    />
  );
}
```
