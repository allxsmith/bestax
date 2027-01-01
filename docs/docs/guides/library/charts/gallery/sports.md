---
title: Sports
sidebar_label: Sports
sidebar_position: 11
description: A title race, points at home and away, a grid of results, the lead through a basketball game, a shot map, a player against the league and where a team's goals come from.
---

# Sports

Charts for a club's site, a league table or a coach's notebook: how a season went, how one match
swung, and what a player does well. The clubs, the players and the scores are made up. The football
(soccer) examples all follow one small league, where each club plays every other at home and away,
so the table, the grid and the goals agree with each other.

---

## The Season

### The Title Race

Each club's place in the table after every round. A line chart of places, often called a bump chart,
shows who overtook whom and when, which a table of points can't. First place belongs at the top, so
`reversed` in `yAxisProps` turns the axis over, and `curveType="bump"` levels each line out at its
rounds, so it reads as a run of places joined by crossings. The example works the table out from the
results, sorting by points, then goal difference, then goals scored. Thornmere, Quillford and
Calderwick all spend time near the top, and the title is still open going into the last round.
Choose a club in the legend to hide it and follow the rest.

```tsx live
function example() {
  // Every result, home club first: a row is a club's home matches, and its
  // columns are the visitors, in the same order as the rows.
  const results: Record<string, string> = {
    Thornmere: '--- 2-1 1-1 3-0 2-0 4-1',
    Calderwick: '1-0 --- 2-2 2-0 3-1 1-0',
    Quillford: '2-1 0-0 --- 2-1 1-1 3-0',
    Brackwater: '0-2 1-3 1-0 --- 2-2 2-1',
    Ostrey: '1-1 2-0 0-1 1-1 --- 2-1',
    Fenholt: '0-3 1-1 1-2 2-0 0-1 ---',
  };
  const clubs = Object.keys(results);
  const goals = (home: number, away: number) =>
    results[clubs[home]].split(' ')[away].split('-').map(Number);

  // The fixtures by the circle method: the first club stays put, the others
  // move round one place a week, and each plays the club across from it. The
  // second half of the season swaps home and away.
  const weeks = clubs.length - 1;
  const table = clubs.map(() => ({ points: 0, difference: 0, scored: 0 }));
  const rounds = Array.from({ length: weeks * 2 }, (_, round) => {
    const week = round % weeks;
    const circle = clubs.map((_, i) =>
      i === 0 ? 0 : 1 + ((i - 1 + week) % weeks)
    );
    for (let i = 0; i < clubs.length / 2; i += 1) {
      const pair = [circle[i], circle[weeks - i]];
      if ((week + i) % 2 !== Math.floor(round / weeks)) pair.reverse();
      const [home, away] = pair;
      const [homeGoals, awayGoals] = goals(home, away);
      const sides = [
        [home, homeGoals, awayGoals],
        [away, awayGoals, homeGoals],
      ];
      for (const [club, scored, conceded] of sides) {
        const row = table[club];
        row.points += scored > conceded ? 3 : scored === conceded ? 1 : 0;
        row.difference += scored - conceded;
        row.scored += scored;
      }
    }
    // The table after this round, and each club's place in it.
    const order = clubs
      .map((_, club) => club)
      .sort(
        (a, b) =>
          table[b].points - table[a].points ||
          table[b].difference - table[a].difference ||
          table[b].scored - table[a].scored
      );
    return {
      round: round + 1,
      ...Object.fromEntries(
        clubs.map((club, i) => [club, order.indexOf(i) + 1])
      ),
    };
  });
  const best = Math.max(...table.map(row => row.points));
  const champion = clubs[table.findIndex(row => row.points === best)];
  const colors = [
    'link',
    'success',
    'warning',
    'grey',
    'danger',
    'grey-light',
  ] as const;

  return (
    <LineChart
      label="Each club's place in the table after every round"
      description={`${champion} finish first, with ${best} points.`}
      data={rounds}
      dataKey="round"
      series={clubs.map((club, i) => ({ name: club, color: colors[i] }))}
      curveType="bump"
      strokeWidth={3}
      yAxisProps={{
        reversed: true,
        domain: [1, clubs.length],
        ticks: clubs.map((_, i) => i + 1),
        padding: { top: 10, bottom: 10 },
      }}
      xAxisLabel="Round"
      yAxisLabel="Place"
      hasLegend
      height={340}
    />
  );
}
```

### Points at Home and Away

The same season's points, split by where each club won them. Two bars back to back from one zero
line compare the two sides of a split and rank the clubs by both at once, so `type="diverging"`
draws the away points to the left and the home points to the right, and the clubs are sorted by
their total. Every club takes more at home. The bottom two are the ones who can't travel, and
Quillford's away form is what keeps them in the race.

```tsx live
function example() {
  // Every result, home club first: a row is a club's home matches, and its
  // columns are the visitors, in the same order as the rows.
  const results: Record<string, string> = {
    Thornmere: '--- 2-1 1-1 3-0 2-0 4-1',
    Calderwick: '1-0 --- 2-2 2-0 3-1 1-0',
    Quillford: '2-1 0-0 --- 2-1 1-1 3-0',
    Brackwater: '0-2 1-3 1-0 --- 2-2 2-1',
    Ostrey: '1-1 2-0 0-1 1-1 --- 2-1',
    Fenholt: '0-3 1-1 1-2 2-0 0-1 ---',
  };
  const clubs = Object.keys(results);

  // Three points for a win and one for a draw, on each side of each match.
  const points = clubs.map(club => ({ club, home: 0, away: 0 }));
  clubs.forEach((club, home) => {
    results[club].split(' ').forEach((score, away) => {
      if (home === away) return;
      const [homeGoals, awayGoals] = score.split('-').map(Number);
      if (homeGoals > awayGoals) points[home].home += 3;
      else if (homeGoals < awayGoals) points[away].away += 3;
      else {
        points[home].home += 1;
        points[away].away += 1;
      }
    });
  });
  points.sort((a, b) => b.home + b.away - (a.home + a.away));
  const total = (side: 'home' | 'away') =>
    points.reduce((sum, row) => sum + row[side], 0);

  return (
    <BarChart
      label="Points won at home and away"
      description={`The clubs won ${total('home')} points at home and ${total('away')} away.`}
      type="diverging"
      orientation="vertical"
      grid="vertical"
      data={points}
      dataKey="club"
      series={[
        { name: 'away', label: 'Away', color: 'warning' },
        { name: 'home', label: 'Home', color: 'link' },
      ]}
      xAxisProps={{ domain: [-15, 15], ticks: [-15, -10, -5, 0, 5, 10, 15] }}
      yAxisProps={{ width: 90 }}
      xAxisLabel="Points"
      yAxisLabel="Club"
      showLabels
      hasLegend
      height={320}
    />
  );
}
```

### Every Result

The whole season on one grid: the home club down the side, the visitors along the top, and each cell
the home club's winning margin. A diverging heatmap puts a draw at the page's background, home wins
on one side of it and away wins on the other, so the grid shows how much home advantage there is
before you read a score. Read across a row for a club at home and down a column for the same club
away. A club never plays itself, so the diagonal has no rows, and `labels` says so in place of "No
data".

```tsx live
function example() {
  // Every result, home club first: a row is a club's home matches, and its
  // columns are the visitors, in the same order as the rows.
  const results: Record<string, string> = {
    Thornmere: '--- 2-1 1-1 3-0 2-0 4-1',
    Calderwick: '1-0 --- 2-2 2-0 3-1 1-0',
    Quillford: '2-1 0-0 --- 2-1 1-1 3-0',
    Brackwater: '0-2 1-3 1-0 --- 2-2 2-1',
    Ostrey: '1-1 2-0 0-1 1-1 --- 2-1',
    Fenholt: '0-3 1-1 1-2 2-0 0-1 ---',
  };
  const clubs = Object.keys(results);
  const matches = clubs.flatMap((home, row) =>
    results[home].split(' ').flatMap((score, column) => {
      if (row === column) return [];
      const [homeGoals, awayGoals] = score.split('-').map(Number);
      return [{ home, away: clubs[column], margin: homeGoals - awayGoals }];
    })
  );
  const homeWins = matches.filter(match => match.margin > 0).length;
  const awayWins = matches.filter(match => match.margin < 0).length;
  const signed = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
  });

  return (
    <Heatmap
      label="The home club's winning margin in every match"
      description={`Of ${matches.length} matches, the home club won ${homeWins} and the visitors ${awayWins}.`}
      data={matches}
      dataKey={{ x: 'away', y: 'home', value: 'margin' }}
      xCategories={clubs}
      yCategories={clubs}
      colorScale="diverging"
      domain={[-3, 3]}
      highColor="link"
      lowColor="warning"
      valueFormatter={value => signed.format(value)}
      valueLabel="Home club's margin"
      xAxisLabel="Away"
      yAxisLabel="Home"
      labels={{ empty: 'No match' }}
      showLabels
      height={360}
    />
  );
}
```

---

## The Match

### The Lead, Minute by Minute

A made-up basketball game, drawn as the home side's lead at the end of each minute. An area chart
with `type="split"` fills above zero in one color and below it in another, so who was ahead, by how
much and for how long all show at once, where two lines of running scores would leave you to judge
the gap between them. The dashed lines mark the ends of the quarters. The visitors run away with the
first quarter, and the home side spend the next two getting back.

```tsx live
function example() {
  // The points each side scored, minute by minute, a string per quarter.
  const home = ['0202302200', '2032232023', '3223022322', '2203222032'];
  const away = ['3223203223', '2220302022', '0220322020', '3020223022'];
  const minutes = [...away.join('')].map(Number);
  let lead = 0;
  const game = [
    { minute: 0, lead: 0 },
    ...[...home.join('')].map((points, i) => {
      lead += Number(points) - minutes[i];
      return { minute: i + 1, lead };
    }),
  ];
  const leads = game.map(row => row.lead);
  const signed = new Intl.NumberFormat('en-US', {
    signDisplay: 'exceptZero',
  });

  return (
    <AreaChart
      label="The home side's lead by minute"
      description={`The home side trail by as many as ${-Math.min(...leads)} and win by ${lead}.`}
      type="split"
      splitColors={['link', 'warning']}
      data={game}
      dataKey="minute"
      series={[{ name: 'lead', label: "Home side's lead" }]}
      curveType="stepAfter"
      fillOpacity={0.4}
      referenceLines={[
        { y: 0 },
        { x: 10, label: 'Q1', labelPosition: 'insideTopRight' },
        { x: 20, label: 'Q2', labelPosition: 'insideTopRight' },
        { x: 30, label: 'Q3', labelPosition: 'insideTopRight' },
      ]}
      xAxisProps={{ ticks: [0, 10, 20, 30, 40] }}
      valueFormatter={value => signed.format(value)}
      xAxisLabel="Minute"
      yAxisLabel="Lead"
    />
  );
}
```

### Shot Map

Every shot a Thornmere striker took in the season, placed where they took it from, with the goal at
the top. A scatter chart's two axes can be a place as easily as two measures, and here they're
meters on the pitch. Recharts `ReferenceArea`s, passed as children, draw the penalty area and the
goal area, and a `ReferenceLine` draws the goal. Each point's size is the chance's quality, the
share of shots like it that go in, through `dataKey.z`, and its shape and color say what came of it.
The goals bunch up close in. The axes are there to place the points, so `hasXAxis` and `hasYAxis`
turn them off, and the tooltip and the data table still give each shot's distances.

```tsx live
import { ReferenceArea, ReferenceLine } from 'recharts';

function example() {
  // Each shot: meters from the pitch's left side, meters from the goal line
  // and the chance's quality, as a share of shots like it that go in.
  const shots: Record<string, number[][]> = {
    Goal: [
      [34.5, 11, 0.76],
      [32.1, 5.2, 0.48],
      [36.4, 4.1, 0.55],
      [33.2, 7.8, 0.36],
      [38.9, 8.6, 0.27],
      [29.4, 9.7, 0.21],
      [35.3, 12.8, 0.18],
      [41.8, 19.6, 0.06],
    ],
    Saved: [
      [30.6, 13.5, 0.14],
      [37.7, 10.2, 0.24],
      [26.2, 15.1, 0.09],
      [43.5, 12.4, 0.11],
      [33.9, 21.7, 0.05],
      [24.8, 22.9, 0.03],
      [40.1, 6.4, 0.29],
    ],
    'Off target': [
      [20.5, 17.8, 0.04],
      [47.2, 18.9, 0.04],
      [31.3, 24.6, 0.03],
      [38.2, 26.3, 0.03],
      [28.1, 11.9, 0.15],
      [45.9, 8.8, 0.08],
      [35.8, 16.2, 0.1],
      [22.7, 9.1, 0.07],
      [33.1, 3.4, 0.41],
    ],
  };
  const looks = {
    Goal: { color: 'success', shape: 'star' },
    Saved: { color: 'link', shape: 'circle' },
    'Off target': { color: 'danger', shape: 'cross' },
  } as const;
  const outcomes = ['Goal', 'Saved', 'Off target'] as const;
  const expected = outcomes
    .flatMap(outcome => shots[outcome])
    .reduce((sum, [, , quality]) => sum + quality, 0);
  const percent = new Intl.NumberFormat('en-US', { style: 'percent' });
  const box = {
    fill: 'none',
    stroke: 'var(--bulma-text-weak)',
    ifOverflow: 'hidden',
  } as const;

  return (
    <ScatterChart
      label="A striker's shots, by where they were taken"
      description={`${shots.Goal.length} goals from chances worth ${expected.toFixed(1)}, most of them close in.`}
      series={outcomes.map(outcome => ({
        name: outcome,
        ...looks[outcome],
        data: shots[outcome].map(([across, out, quality]) => ({
          across,
          out,
          quality,
        })),
      }))}
      dataKey={{ x: 'across', y: 'out', z: 'quality' }}
      xAxisLabel="From the left side"
      yAxisLabel="From the goal line"
      zAxisLabel="Chance quality"
      xUnit=" m"
      unit=" m"
      zValueFormatter={value => percent.format(value)}
      pointSizeRange={[50, 500]}
      // The width of the penalty area and a little over, and the goal line at
      // the top.
      xAxisProps={{ domain: [10, 58] }}
      yAxisProps={{ domain: [-1, 30], reversed: true }}
      hasXAxis={false}
      hasYAxis={false}
      grid="none"
      scatterProps={{ fillOpacity: 0.8 }}
      hasLegend
      height={400}
    >
      <ReferenceArea x1={13.84} x2={54.16} y1={0} y2={16.5} {...box} />
      <ReferenceArea x1={24.84} x2={43.16} y1={0} y2={5.5} {...box} />
      <ReferenceLine y={0} stroke="var(--bulma-text-weak)" />
      <ReferenceLine
        segment={[
          { x: 30.34, y: 0 },
          { x: 37.66, y: 0 },
        ]}
        stroke="var(--bulma-text-strong)"
        strokeWidth={6}
      />
    </ScatterChart>
  );
}
```

---

## The Players

### A Player Against the League

The same striker measured against every other forward in the league, each measure as the share of
them they beat. A radar chart suits a profile, a handful of measures on one scale where the shape is
the point: this one leans hard toward the goal and gives up the work behind it. Goals, passes and
tackles aren't counted in the same units, so the example turns each into a percentile first, and the
league's middle is the same 50 on every spoke, a dashed ring with no fill. `radiusAxisProps` holds
the scale to 100, so the ring stays halfway out.

```tsx live
function example() {
  // The share of the league's forwards the striker beats at each.
  const profile = [
    { measure: 'Goals', player: 94 },
    { measure: 'Shots', player: 88 },
    { measure: 'Touches', player: 81 },
    { measure: 'Headers', player: 63 },
    { measure: 'Tackles', player: 22 },
    { measure: 'Passes', player: 35 },
    { measure: 'Assists', player: 47 },
    { measure: 'Dribbles', player: 58 },
  ];

  return (
    <RadarChart
      label="A striker's percentiles among the league's forwards"
      description="Far above the league's middle for goals and shots, and below it for passes and tackles."
      data={profile.map(row => ({ ...row, league: 50 }))}
      dataKey="measure"
      series={[
        { name: 'player', label: 'The striker', color: 'link' },
        {
          name: 'league',
          label: "The league's middle (dashed)",
          color: 'warning',
          fillOpacity: 0,
          strokeDasharray: '5 5',
        },
      ]}
      radiusAxisProps={{ domain: [0, 100] }}
      // Room at the sides for the measures' names on a narrow screen.
      chartProps={{ outerRadius: '65%' }}
      angleAxisLabel="Measure"
      hasDots
      hasLegend
      height={360}
    />
  );
}
```

### Where the Goals Come From

Thornmere's goals in the league, by how the move began and then by the kind of chance it made. A
sunburst shows a whole split two ways at once: the inner ring compares open play with set pieces,
and the outer one divides each into its kinds, across the same angle. The example adds up the total,
and `showLabel` puts it in the caption.

```tsx live
function example() {
  const goals = [
    {
      name: 'Open play',
      color: 'link',
      children: [
        { name: 'Cross', value: 5 },
        { name: 'Cutback', value: 4 },
        { name: 'Rebound', value: 2 },
        { name: 'Long shot', value: 1 },
      ],
    },
    {
      name: 'Set pieces',
      color: 'warning',
      children: [
        { name: 'Corner', value: 3 },
        { name: 'Free kick', value: 2 },
        { name: 'Penalty', value: 2 },
      ],
    },
  ];
  const total = goals
    .flatMap(start => start.children)
    .reduce((sum, kind) => sum + kind.value, 0);

  return (
    <SunburstChart
      label={`How Thornmere scored their ${total} goals`}
      showLabel
      description="Most come from open play, and crosses bring the most of any kind."
      data={goals}
      labels={{ name: 'Goal from', value: 'Goals' }}
      height={360}
    />
  );
}
```
