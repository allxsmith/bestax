---
title: Blockchain
sidebar_label: Blockchain
sidebar_position: 8
description: A supply schedule, token candles with volume, staking rewards, where the tokens sit, funds moving between wallets, active addresses, transactions per block and gas fees by hour.
---

# Blockchain

Charts for a block explorer, a wallet app or a token's dashboard: how a token's supply gets let
out, what it traded at and what staking it earns, who holds it and where it moves, and how busy the
chain is and what that costs to use. Where an example needs a long series, a few lines of seeded
random numbers make it, so change the seed or the numbers around it and the chart redraws with a new
chain.

:::note

The token, the chain, the wallets and every number on this page are made up to show the charts.
They're not market data or financial advice.

:::

---

## The Token

### Supply Schedule

Ten years of how a billion Token A get let out, a month at a time. A fifth circulates from launch.
Three tenths go to the team and early backers, locked for a year and then released in equal parts
over the next three. The other half pays the stakers, a little each month at a rate that halves
every two years, so it's never quite all out. Stacked areas suit a fixed whole split into parts: the
top edge stays at the billion, and the bands show what's out, what's promised and what's still to
come at any month. Reference lines mark the end of the team's lock and the month its last tokens
come out.

```tsx live
function example() {
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const monthOf = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  // The team's tokens unlock evenly over three years once a year's lock
  // ends, and the stakers' are paid out at a rate that halves every 24
  // months. Each month counts whole tokens, so its three parts add up to the
  // supply exactly.
  const lockMonths = 12;
  const unlockMonths = 36;
  const supply = 1e9;
  const atLaunch = 0.2 * supply;
  const team = 0.3 * supply;
  const stakers = 0.5 * supply;
  const months = Array.from({ length: 121 }, (_, month) => {
    const unlocked =
      team * Math.min(1, Math.max(0, month - lockMonths) / unlockMonths);
    const paid = stakers * (1 - 0.5 ** (month / 24));
    const circulating = Math.round(atLaunch + unlocked + paid);
    const locked = Math.round(team - unlocked);
    return {
      month: monthOf.format(Date.UTC(2026, month, 1)),
      circulating,
      locked,
      unreleased: supply - circulating - locked,
    };
  });

  return (
    <AreaChart
      label="Token A supply, ten years from launch"
      type="stacked"
      data={months}
      dataKey="month"
      series={[
        { name: 'circulating', label: 'Circulating', color: 'link' },
        {
          name: 'locked',
          label: 'Locked (team and backers)',
          color: 'warning',
        },
        { name: 'unreleased', label: 'Unreleased rewards', color: 'grey-dark' },
      ]}
      referenceLines={[
        { x: months[lockMonths].month, label: 'Lock ends' },
        { x: months[lockMonths + unlockMonths].month, label: 'Team fully out' },
      ]}
      valueFormatter={value => compact.format(value)}
      yAxisProps={{ domain: [0, supply] }}
      hasGradient={false}
      fillOpacity={0.6}
      hasDots={false}
      xAxisProps={{
        // A tick a year, which the axis thins out on a narrow screen.
        ticks: months.filter((_, i) => i % 12 === 0).map(row => row.month),
      }}
      hasLegend
    />
  );
}
```

### Token Price

Three months of daily candles for Token A, with the tokens traded each day in a pane under them. A
candle shows a day's open, high, low and close at once, hollow for a day that closed up and filled
for one that closed down, and for a token that swings this much in a day the wicks matter most: they
show how far it ran before it settled. A token trades around the clock, weekends too, so each candle
is a day in UTC and opens right where the last one closed, with none of the gaps a stock's nights
leave. On the day the team's first tokens unlock, a year after launch, the price falls on several
times the usual volume, and a reference line marks the day.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same prices
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(9);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const dayName = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  // Each day opens at the last close and moves up to 5% either way, with a
  // small upward drift, and a bigger move trades more tokens. Unlock day,
  // the first day of 2027, falls a further 12% and trades three times what
  // a move that size would.
  const unlockDay = 60;
  let close = 2.4;
  const days = Array.from({ length: 90 }, (_, i) => {
    const unlock = i === unlockDay;
    const open = close;
    close = open * (1 + 0.002 + (random() - 0.5) * 0.1 - (unlock ? 0.12 : 0));
    const move = Math.abs(close - open) / open;
    return {
      date: dayName.format(Date.UTC(2026, 10, 2 + i)),
      open,
      high: Math.max(open, close) * (1 + random() * 0.03),
      low: Math.min(open, close) * (1 - random() * 0.03),
      close,
      volume: Math.round(
        (8e6 + random() * 6e6) * (1 + move * 12) * (unlock ? 3 : 1)
      ),
    };
  });

  return (
    <CandlestickChart
      label="Token A, ninety days of daily prices and volume"
      data={days}
      dataKey={{
        x: 'date',
        open: 'open',
        high: 'high',
        low: 'low',
        close: 'close',
        volume: 'volume',
      }}
      referenceLines={[{ x: days[unlockDay].date, label: 'Unlock' }]}
      valueFormatter={value => dollars.format(value)}
      volumeValueFormatter={value => compact.format(value)}
      volumeHeight="30%"
      xAxisProps={{ minTickGap: 24 }}
      height={360}
    />
  );
}
```

### Staking Rewards

A year of rewards on a stake of Token A with one validator, added up day by day, beside what the
advertised 5% a year would have paid. A running total suits rewards that come in small and
daily: each day's amount is too small to see, but the total shows the year's pace, and a day that
went wrong stays in it. The day's rate wanders around the advertised one, so the two lines run
close until September, when the validator goes offline for three days. It earns nothing while it's
down, and the network takes 0.5% of the stake as a penalty, a step down in the line that the rest
of the year never makes back. A reference line marks the day, and the value axis carries the unit
in its title, so its ticks stay short.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same rewards
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(365);
  const tokens = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
  const dateOf = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

  // Each day pays the stake a day's share of a rate within a fifth of the
  // advertised 5%. On the day the validator goes offline, the network takes
  // 0.5% of the stake, and the stake earns nothing for three days.
  const stake = 10_000;
  const advertised = 0.05;
  const offline = 250;
  let staked = stake;
  let earned = 0;
  const days = Array.from({ length: 365 }, (_, day) => {
    if (day === offline) {
      earned -= staked * 0.005;
      staked *= 0.995;
    }
    const rate = advertised * (0.8 + random() * 0.4);
    if (day < offline || day >= offline + 3) earned += (staked * rate) / 365;
    return {
      date: dateOf.format(Date.UTC(2026, 0, 1 + day)),
      earned,
      expected: (stake * advertised * (day + 1)) / 365,
    };
  });

  return (
    <LineChart
      label="Rewards on 10,000 Token A staked, a year added up"
      data={days}
      dataKey="date"
      series={[
        { name: 'earned', label: 'Earned', color: 'success' },
        {
          name: 'expected',
          label: 'At the advertised 5%',
          color: 'grey',
          strokeDasharray: '6 4',
        },
      ]}
      referenceLines={[
        {
          x: days[offline].date,
          label: 'Validator offline',
          // To the line's left, where the plot has room for it.
          labelPosition: 'insideTopRight',
        },
      ]}
      valueFormatter={value => `${tokens.format(value)} Token A`}
      yAxisLabel="Token A"
      yAxisProps={{
        // The axis title names the unit, so the ticks are plain numbers.
        tickFormatter: (value: number) => tokens.format(value),
      }}
      curveType="linear"
      hasDots={false}
      xAxisProps={{ minTickGap: 32 }}
      hasLegend
    />
  );
}
```

---

## Wallets

### Where the Tokens Sit

Token A's circulating supply two years after launch, the tokens the supply schedule above has out by
then, by the kind of wallet that holds them: exchanges, staking, the team and its backers, and
everyone else. The team's locked tokens aren't in it, since they can't move yet. A treemap shows a
whole split at two levels at once, so it says both how much the exchanges hold between them and
which one holds the most, and each kind of wallet draws in its own color. The tooltip and the data
table give each tile's tokens and its share of them all, and a tile too small for its name, as on a
narrow screen, leaves the name to them.

```tsx live
function example() {
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });

  // The circulating supply two years after launch, 550 million tokens. The
  // team and its backers have sold some of what's unlocked since.
  const holdings = [
    {
      name: 'Exchanges',
      color: 'link',
      children: [
        { name: 'Exchange A', value: 90e6 },
        { name: 'Exchange B', value: 55e6 },
        { name: 'Exchange C', value: 30e6 },
        { name: 'Smaller exchanges', value: 16e6 },
      ],
    },
    {
      name: 'Staking',
      color: 'success',
      children: [
        { name: 'Staking pool A', value: 96e6 },
        { name: 'Staking pool B', value: 55e6 },
        { name: 'Solo stakers', value: 34e6 },
      ],
    },
    {
      name: 'Team and backers',
      color: 'warning',
      children: [
        { name: 'Team', value: 35e6 },
        { name: 'Backers', value: 25e6 },
      ],
    },
    {
      name: 'Everyone else',
      color: 'grey',
      children: [
        { name: 'Large holders', value: 64e6 },
        { name: 'Small holders', value: 50e6 },
      ],
    },
  ];

  return (
    <Treemap
      label="Where Token A's circulating supply sits, two years after launch"
      data={holdings}
      valueFormatter={value => compact.format(value)}
      unit=" Token A"
      height={360}
    />
  );
}
```

### Funds Moving Between Wallets

One day of Token A moving between groups of wallets. A Sankey diagram draws each flow as wide as
the tokens in it, so where the day's tokens went shows without adding anything up: from the team
through market makers to the exchanges, and from the exchanges out to small holders and the staking
pools. Tokens go both ways between most pairs of groups, and a Sankey can't draw a loop, so each
flow is the net, what one group sent the other less what came back. Each flow takes the color of
the group it leaves.

```tsx live
function example() {
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const nodes = [
    { name: 'Team wallets', color: 'warning' },
    { name: 'Large holders', color: 'grey' },
    { name: 'Market makers', color: 'primary' },
    { name: 'Exchange wallets', color: 'link' },
    { name: 'Small holders', color: 'info' },
    { name: 'Staking pools', color: 'success' },
  ];
  const flow = (from: string, to: string, value: number) => ({
    source: nodes.findIndex(node => node.name === from),
    target: nodes.findIndex(node => node.name === to),
    value,
  });

  return (
    <Sankey
      label="Token A moved between wallet groups in a day, net"
      data={{
        nodes,
        links: [
          flow('Team wallets', 'Market makers', 1.8e6),
          flow('Large holders', 'Exchange wallets', 2.4e6),
          flow('Large holders', 'Staking pools', 0.9e6),
          flow('Market makers', 'Exchange wallets', 1.5e6),
          flow('Exchange wallets', 'Small holders', 2.6e6),
          flow('Exchange wallets', 'Staking pools', 0.8e6),
        ],
      }}
      valueFormatter={value => compact.format(value)}
      unit=" Token A"
      chartProps={{ sort: false }}
      height={360}
    />
  );
}
```

---

## The Network

### Active Addresses

Six months of the addresses that sent a transaction each day, split into ones the chain had never
seen and ones it had. Stacked areas show the split and the total at once, the top edge being every
active address, and the weekends dip in both. An airdrop, free tokens handed out to anyone who
claims them, brings a wave of new addresses that's gone within a week, and the step it leaves in the
returning band is the few of them that stayed. A reference line marks the day.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same
  // addresses on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(182);
  const compact = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const dateOf = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeZone: 'UTC',
  });

  // About 5,000 new addresses a day and a returning crowd that grows by
  // 120 a day, both quieter at the weekend. The airdrop brings 60,000 new
  // addresses that fall away by almost half each day, and 5,000 of them come
  // back from the next day on.
  const airdrop = 100;
  const days = Array.from({ length: 182 }, (_, day) => {
    const weekend = day % 7 >= 5 ? 0.85 : 1;
    const wave = day >= airdrop ? 60_000 * 0.55 ** (day - airdrop) : 0;
    const stayed = day > airdrop ? 5_000 : 0;
    return {
      date: dateOf.format(Date.UTC(2027, 0, 4 + day)),
      returning: Math.round(
        (40_000 + day * 120 + stayed) * weekend * (0.94 + random() * 0.12)
      ),
      new: Math.round(5_000 * weekend * (0.8 + random() * 0.4) + wave),
    };
  });

  return (
    <AreaChart
      label="Token A daily active addresses, new and returning"
      type="stacked"
      data={days}
      dataKey="date"
      series={[
        { name: 'returning', label: 'Returning', color: 'link' },
        { name: 'new', label: 'New', color: 'success' },
      ]}
      referenceLines={[{ x: days[airdrop].date, label: 'Airdrop' }]}
      valueFormatter={value => compact.format(value)}
      hasGradient={false}
      fillOpacity={0.6}
      hasDots={false}
      xAxisProps={{ minTickGap: 32 }}
      hasLegend
    />
  );
}
```

### Transactions per Block

The chain's latest blocks, each bar the transactions one block carried, against the most a block can
hold, drawn as a reference line. A bar per block shows the load the way the chain takes it, one
block at a time. Most blocks have room to spare, but while a busy token launch is on, a run of them
is pinned at the limit: more wanted in than fit, so the rest waited for a later block, and the run
of full blocks outlasts the launch while that backlog clears. Meanwhile the senders in a hurry bid
their fees up to get in sooner. The `description` gives the count of full blocks, worked out from
the rows, for a screen reader.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same blocks
  // on every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(100);
  const number = new Intl.NumberFormat('en-US');

  // A block holds at most 1,500 transactions. Most of the time about 950
  // new ones want in, give or take, and during the launch about twice that.
  // Each block takes what's waiting, up to the limit, and the rest wait on.
  const limit = 1_500;
  let waiting = 0;
  const blocks = Array.from({ length: 100 }, (_, i) => {
    const launch = i >= 58 && i < 74;
    waiting += Math.round((launch ? 1_900 : 950) * (0.7 + random() * 0.5));
    const transactions = Math.min(limit, waiting);
    waiting -= transactions;
    return { block: number.format(4_812_301 + i), transactions };
  });
  const full = blocks.filter(block => block.transactions === limit).length;

  return (
    <BarChart
      label={`Transactions in each of the last ${blocks.length} blocks`}
      description={`${full} of the last ${blocks.length} blocks ${full === 1 ? 'was' : 'were'} full.`}
      data={blocks}
      dataKey="block"
      series={[{ name: 'transactions', label: 'Transactions', color: 'link' }]}
      referenceLines={[
        {
          y: limit,
          label: 'Block limit',
          labelPosition: 'insideTopLeft',
          color: 'danger',
          ifOverflow: 'extendDomain',
        },
      ]}
      xAxisLabel="Block"
      xAxisProps={{ minTickGap: 32 }}
    />
  );
}
```

### Gas Fees by Hour

A week of the median fee to send a transaction, in dollars, for each hour of each day in UTC. A
heatmap of day against hour shows the rhythm a line of fees would bury: fees follow how busy the
chain is, so they peak in the afternoon, when Europe's and the Americas' working days overlap, and
fall away overnight and at the weekend. A token launch on Wednesday doubles them for two hours, the
strongest red on the grid. Each cell is a price, so its color runs one way, from a faint tint for
the cheapest hour to full red for the priciest.

```tsx live
function example() {
  // mulberry32, by Tommy Ettinger (2017), dedicated to the public domain
  // under CC0 1.0:
  // https://gist.github.com/tommyettinger/46a874533244883189143505d203312c
  // A seeded random number generator: the same seed gives the same fees on
  // every render.
  function mulberry32(seed: number) {
    return () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const random = mulberry32(7);
  const dollars = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  });
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Fees rise and fall with a day that's quietest at 04:00 UTC and busiest
  // at 16:00, about half as busy at the weekend, and doubled by Wednesday's
  // launch from 15:00 to 17:00.
  const cells = days.flatMap((day, d) =>
    Array.from({ length: 24 }, (_, hour) => {
      const busy = (1 - Math.cos(((hour - 4) / 24) * 2 * Math.PI)) / 2;
      const weekend = d >= 5 ? 0.55 : 1;
      const launch = day === 'Wed' && (hour === 15 || hour === 16) ? 2 : 1;
      return {
        day,
        hour: `${String(hour).padStart(2, '0')}:00`,
        fee: (0.06 + 0.5 * busy * weekend) * launch * (0.85 + random() * 0.3),
      };
    })
  );

  return (
    <Heatmap
      label="Median fee to send a transaction, by weekday and hour"
      data={cells}
      dataKey={{ x: 'hour', y: 'day', value: 'fee' }}
      highColor="danger"
      valueLabel="Median fee"
      valueFormatter={value => dollars.format(value)}
      xAxisLabel="Hour (UTC)"
      yAxisLabel="Day"
      height={280}
    />
  );
}
```
