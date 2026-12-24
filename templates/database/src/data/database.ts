// The figures, worked out from the clusters and a moment. Everything about
// queries comes from the statements: the totals, the split by kind and what
// they wait for are the same calls counted three ways. A real store answers
// the same questions, so each function here is a query to replace.
import { watch, type AlertRule } from '../blocks/dashboard-panels';
import { signal, type Moments } from '../blocks/dashboard-shell';
import {
  CLUSTERS,
  type Cluster,
  type Database,
  type Instance,
  type Kind,
  type Statement,
  type Table,
} from './clusters.ts';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** When clusters.ts was true: what happened is counted back from here. */
const OPENED = Date.now();

const sum = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0);
const round = (value: number, places = 0) =>
  Math.round(value * 10 ** places) / 10 ** places;

/** What the page shows: one database on one instance of a cluster. */
export interface Shown {
  cluster: Cluster;
  instance: Instance;
  database: Database;
}

/** What names pick. A name that isn't there gives the first of its list. */
export function shownOf(
  cluster: string,
  instance: string,
  database: string
): Shown {
  const chosen = CLUSTERS.find(({ name }) => name === cluster) ?? CLUSTERS[0];
  return {
    cluster: chosen,
    instance:
      chosen.instances.find(({ name }) => name === instance) ??
      chosen.instances[0],
    database:
      chosen.databases.find(({ name }) => name === database) ??
      chosen.databases[0],
  };
}

// ---------------------------------------------------------------- queries

/** A cluster's pace: how busy it is beside its usual, over the day. */
const paceOf = ({ seed }: Cluster) =>
  signal(seed, { base: 1, spread: 0.13, day: 0.2 });

/** How much of a statement runs on an instance: the primary takes every write. */
const shareOf = (instance: Instance, { kind }: Statement) =>
  kind === 'read' ? instance.reads : instance.role === 'primary' ? 1 : 0;

/** Calls a second of one statement on one instance. */
function rateOf(cluster: Cluster, instance: Instance, statement: Statement) {
  const pace = paceOf(cluster);
  const share = shareOf(instance, statement);
  return (time: number) => statement.rate * share * pace(time);
}

/** Queries a second on an instance, every database or one. */
export function queries(
  { cluster, database }: Pick<Shown, 'cluster' | 'database'>,
  instance: Instance
) {
  const rates = database.statements.map(statement =>
    rateOf(cluster, instance, statement)
  );
  return (time: number) => sum(rates.map(rate => rate(time)));
}

/** Statements that change something run in transactions of about three; a read is one of its own. */
const PER_TRANSACTION: Record<Kind, number> = {
  read: 1.4,
  insert: 3,
  update: 3,
  delete: 3,
};

export function transactions({ cluster, instance, database }: Shown) {
  const rates = database.statements.map(statement => {
    const rate = rateOf(cluster, instance, statement);
    return (time: number) => rate(time) / PER_TRANSACTION[statement.kind];
  });
  return (time: number) => sum(rates.map(rate => rate(time)));
}

/** The share of transactions that commit, in percent. */
export const committed = ({ cluster }: Shown) =>
  signal(cluster.seed + 10, { base: 99.6, spread: 0.12 });

export const KINDS: { name: Kind; label: string }[] = [
  { name: 'read', label: 'Reads' },
  { name: 'insert', label: 'Inserts' },
  { name: 'update', label: 'Updates' },
  { name: 'delete', label: 'Deletes' },
];

/** The kinds of query an instance runs: a replica takes none that write. */
export const kindsOn = (instance: Instance) =>
  KINDS.filter(({ name }) => name === 'read' || instance.role === 'primary');

/** Queries a second by kind, over time. */
export function kindRows(
  { cluster, instance, database }: Shown,
  { times, labels }: Moments
) {
  const each = kindsOn(instance).map(({ name }) => ({
    name,
    rates: database.statements
      .filter(({ kind }) => kind === name)
      .map(statement => rateOf(cluster, instance, statement)),
  }));
  return times.map((time, k) => ({
    time: labels[k],
    ...Object.fromEntries(
      each.map(({ name, rates }) => [
        name,
        round(sum(rates.map(rate => rate(time))), 1),
      ])
    ),
  }));
}

export interface StatementRow {
  text: string;
  kind: Kind;
  /** Calls in the hour to the moment. */
  calls: number;
  mean: number;
  p95: number;
  /** Its part of the time every statement took, in percent. */
  share: number;
}

/** How slow a cluster is beside its usual: slower as it gets busier. */
const slownessOf = (cluster: Cluster) => {
  const pace = paceOf(cluster);
  return (time: number) => 0.7 + 0.3 * pace(time);
};

/** Each statement over the hour to a moment. */
export function statementRows(
  { cluster, instance, database }: Shown,
  at: number
): StatementRow[] {
  const slowness = slownessOf(cluster);
  // A reading every five minutes of the hour.
  const readings = Array.from({ length: 12 }, (_, k) => at - k * 5 * MINUTE);
  const slow = sum(readings.map(slowness)) / readings.length;
  const rows = database.statements
    .map(statement => {
      const rate = rateOf(cluster, instance, statement);
      const mean = statement.mean * slow;
      return {
        text: statement.text,
        kind: statement.kind,
        calls: Math.round((sum(readings.map(rate)) / readings.length) * 3600),
        mean,
        p95: mean * statement.tail,
      };
    })
    .filter(row => row.calls > 0);
  const all = sum(rows.map(row => row.calls * row.mean));
  return rows.map(row => ({
    ...row,
    mean: round(row.mean, row.mean < 10 ? 1 : 0),
    p95: round(row.p95, row.p95 < 10 ? 1 : 0),
    share: round(((row.calls * row.mean) / all) * 100, 1),
  }));
}

/** Milliseconds as a dashboard writes them: `41 ms`, `0.3 ms`. */
export const formatMs = (value: number) =>
  `${value.toLocaleString('en-US')}\u00a0ms`;

/** A rate in the unit that suits it: `3.21k` or `86`. */
export const formatRate = (value: number) =>
  value >= 1000
    ? `${(value / 1000).toFixed(2)}k`
    : String(round(value, value < 100 ? 1 : 0));

export const WAITS = [
  { name: 'cpu', label: 'Running on the processor' },
  { name: 'disk', label: 'Reading the disk' },
  { name: 'lock', label: 'Waiting on a lock' },
] as const;

/** How many queries are running at once, by what they are busy with: calls a second times how long each takes. */
export function waitRows(
  { cluster, instance, database }: Shown,
  { times, labels }: Moments
) {
  const slowness = slownessOf(cluster);
  const each = database.statements.map(statement => ({
    statement,
    rate: rateOf(cluster, instance, statement),
  }));
  return times.map((time, k) => ({
    time: labels[k],
    ...Object.fromEntries(
      WAITS.map(({ name }) => [
        name,
        round(
          sum(
            each.map(
              ({ statement, rate }) =>
                (rate(time) *
                  statement.mean *
                  slowness(time) *
                  statement.on[name]) /
                1000
            )
          ),
          3
        ),
      ])
    ),
  }));
}

// ---------------------------------------------------------------- the instance

/** Connections open on an instance. */
export function connections(cluster: Cluster, instance: Instance) {
  const base = cluster.connections * (instance.role === 'primary' ? 1 : 0.45);
  const figure = signal(cluster.seed + 20 + nameSeed(instance), {
    base,
    spread: base * 0.06,
    day: base * 0.05,
  });
  return (time: number) =>
    Math.min(cluster.maxConnections, Math.round(figure(time)));
}

/** A number of an instance's own, from the digits in its name. */
const nameSeed = ({ name }: Instance) => Number(name.replace(/\D/g, ''));

/** The share of blocks an instance finds in memory, in percent. */
export function cacheHits({ cluster, instance }: Shown) {
  const figure = signal(cluster.seed + 60 + nameSeed(instance), {
    base: cluster.cacheHits,
    spread: 0.25,
  });
  return (time: number) => round(Math.min(100, figure(time)), 1);
}

/** The last deadlock before a moment, or nothing where there was none: they happen where rows are written. */
export const lastDeadlock = (
  { cluster, instance, database }: Shown,
  at: number
) => {
  const last = OPENED - cluster.deadlock.ago * DAY;
  return instance.role === 'primary' &&
    database.name === cluster.deadlock.database &&
    last <= at
    ? last
    : undefined;
};

/** Deadlocks in the hour to a moment. */
export const deadlocks = (shown: Shown, at: number) =>
  (lastDeadlock(shown, at) ?? -Infinity) > at - HOUR ? 1 : 0;

// ---------------------------------------------------------------- replicas

export const replicasOf = ({ instances }: Cluster) =>
  instances.filter(({ role }) => role === 'replica');

/** How far a replica is behind its primary, in seconds. One that stopped falls a second behind every second. */
export function lagOf(cluster: Cluster, replica: Instance) {
  const usual = signal(cluster.seed + 40 + nameSeed(replica), {
    base: 0.4,
    spread: 0.25,
  });
  const paused =
    replica.pausedAgo === undefined
      ? Infinity
      : OPENED - replica.pausedAgo * MINUTE;
  return (time: number) =>
    Math.max(0, usual(time)) + Math.max(0, time - paused) / 1000;
}

/** Seconds as `0.4 s`, or `38 min` once they add up. */
export const formatLag = (seconds: number) =>
  seconds < 100
    ? `${round(seconds, 1)} s`
    : `${Math.round(seconds / 60).toLocaleString('en-US')} min`;

/** Each replica's lag over time, in seconds. */
export function lagRows(cluster: Cluster, { times, labels }: Moments) {
  const each = replicasOf(cluster).map(replica => ({
    name: replica.name,
    lag: lagOf(cluster, replica),
  }));
  return times.map((time, k) => ({
    time: labels[k],
    ...Object.fromEntries(
      each.map(({ name, lag }) => [name, round(lag(time), 2)])
    ),
  }));
}

/** Five marks for an axis that ends at a value. */
export const marksTo = (end: number) =>
  [0, 1, 2, 3, 4].map(quarter => (end * quarter) / 4);

/** The lag axis's marks, even in the unit they're written in. */
export function lagMarks(rows: ReturnType<typeof lagRows>) {
  const most = Math.max(
    ...rows.flatMap(({ time: _, ...lags }) => Object.values<number>(lags))
  );
  const unit = most < 2 ? 0.4 : most < 100 ? 4 : 4 * 60;
  return marksTo(Math.ceil(most / unit) * unit);
}

export interface InstanceRow {
  name: string;
  role: Instance['role'];
  /** Queries a second of the database on show. */
  queries: number;
  connections: number;
  /** Seconds behind the primary, or nothing for the primary itself. */
  lag: number | null;
}

export const instanceRows = (
  { cluster, database }: Shown,
  at: number
): InstanceRow[] =>
  cluster.instances.map(instance => ({
    name: instance.name,
    role: instance.role,
    queries: round(queries({ cluster, database }, instance)(at), 1),
    connections: connections(cluster, instance)(at),
    lag:
      instance.role === 'replica'
        ? round(lagOf(cluster, instance)(at), 1)
        : null,
  }));

// ---------------------------------------------------------------- tables

/** The last time a table was vacuumed before a moment. */
export function vacuumedAt(table: Table, at: number) {
  const known = OPENED - table.vacuumedAgo * MINUTE;
  const every = table.every * HOUR;
  return known + Math.floor((at - known) / every) * every;
}

/** Rows a second that statements of some kinds write to a table. */
const written = ({ statements }: Database, { name }: Table, kinds: Kind[]) =>
  sum(
    statements
      .filter(({ table, kind }) => table === name && kinds.includes(kind))
      .map(({ rate }) => rate)
  );

/**
 * The share of a table's rows that are dead, in percent. Each update and
 * delete leaves one behind, until a vacuum clears them.
 */
export function deadShare(database: Database, table: Table) {
  const left = written(database, table, ['update', 'delete']) / 1000;
  const since = (from: number, to: number) =>
    ((left * (to - from)) / (rowsAt(database, table)(to) * 1e6)) * 100;
  return {
    at: (time: number) => since(vacuumedAt(table, time), time),
    /** The most there were between two moments: a vacuum in between cleared them. */
    most(from: number, to: number) {
      const cleared = vacuumedAt(table, to);
      return cleared > from
        ? since(cleared - table.every * HOUR, cleared)
        : since(cleared, to);
    },
  };
}

/** A table's millions of rows at a moment, back from what it holds now by what it gains. */
function rowsAt(database: Database, table: Table) {
  const gained =
    (written(database, table, ['insert']) -
      written(database, table, ['delete'])) /
    1e9;
  return (time: number) =>
    table.rows * Math.exp((gained * (time - OPENED)) / table.rows);
}

/**
 * Each table's dead rows over time, in percent, for the tables whose rows
 * change. A moment has the most since the one before it, so a long range
 * keeps the peaks between its moments, and the last has what there is now.
 */
export function deadRows({ database }: Shown, { times, labels }: Moments) {
  const each = changedTables(database).map(table => ({
    name: table.name,
    dead: deadShare(database, table),
  }));
  return times.map((time, k) => ({
    time: labels[k],
    ...Object.fromEntries(
      each.map(({ name, dead }) => [
        name,
        round(
          k === 0 || k === times.length - 1
            ? dead.at(time)
            : dead.most(times[k - 1], time),
          2
        ),
      ])
    ),
  }));
}

/** The tables whose rows are updated or deleted, so some are dead. */
export const changedTables = (database: Database) =>
  database.tables.filter(
    table => written(database, table, ['update', 'delete']) > 0
  );

/** The largest table's last vacuum, at the chart's nearest moment, when the range holds it. */
export function vacuumMarks({ database }: Shown, { times, labels }: Moments) {
  const [largest] = [...database.tables].sort((a, b) => b.size - a.size);
  const last = vacuumedAt(largest, times[times.length - 1]);
  if (last < times[0]) return [];
  const apart = times.map(time => Math.abs(time - last));
  return [
    {
      time: labels[apart.indexOf(Math.min(...apart))],
      label: `Vacuum on ${largest.name}`,
    },
  ];
}

/** Millions of rows as `412M` or `2.1B`. */
export const formatRows = (millions: number) =>
  millions >= 1000
    ? `${round(millions / 1000, 1)}B`
    : `${round(millions, millions < 10 ? 1 : 0)}M`;

export interface TableRow {
  name: string;
  rows: number;
  size: number;
  indexes: number;
  dead: number;
  /** When it was last vacuumed. */
  vacuumed: number;
}

export const tableRows = ({ database }: Shown, at: number): TableRow[] =>
  database.tables.map(table => {
    const rows = rowsAt(database, table)(at);
    const grown = rows / table.rows;
    return {
      name: table.name,
      rows: round(rows, 1),
      size: Math.max(1, Math.round(table.size * grown)),
      indexes: Math.max(1, Math.round(table.indexes * grown)),
      dead: round(deadShare(database, table).at(at), 1),
      vacuumed: vacuumedAt(table, at),
    };
  });

// ---------------------------------------------------------------- alerts

export const LIMITS = {
  /** Seconds a replica can be behind. */
  lag: 60,
  /** The share of an instance's connections in use, in percent. */
  connections: 85,
};

/** The rules for the cluster on show: each replica's lag, and each instance's connections. */
export function alertRules(
  { cluster }: Shown,
  at: number
): (AlertRule & { row: 'replication' | 'overview' })[] {
  return [
    ...replicasOf(cluster).map(replica => ({
      id: `${replica.name}-lag`,
      row: 'replication' as const,
      name: `${replica.name} is behind`,
      summary: `Over ${LIMITS.lag} seconds for 5 minutes`,
      ...watch(lagOf(cluster, replica), {
        limit: LIMITS.lag,
        hold: 5,
        at,
        format: formatLag,
      }),
    })),
    ...cluster.instances.map(instance => {
      const open = connections(cluster, instance);
      return {
        id: `${instance.name}-connections`,
        row: 'overview' as const,
        name: `${instance.name} is short of connections`,
        summary: `Over ${LIMITS.connections}% in use for 10 minutes`,
        ...watch(time => (open(time) / cluster.maxConnections) * 100, {
          limit: LIMITS.connections,
          hold: 10,
          at,
        }),
      };
    }),
  ];
}
