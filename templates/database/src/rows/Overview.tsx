import { useMemo } from 'react';
import {
  BarGauge,
  GaugeBody,
  StatBody,
  TimeSeries,
  firingIn,
  seriesData,
  stacked,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  LIMITS,
  cacheHits,
  committed,
  connections,
  deadlocks,
  formatLag,
  formatRate,
  formatRows,
  kindRows,
  kindsOn,
  lagOf,
  lastDeadlock,
  marksTo,
  queries,
  replicasOf,
  tableRows,
  transactions,
  vacuumMarks,
} from '../data/database.ts';
import type { Kind } from '../data/clusters.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useDatabase } from '../useDatabase.tsx';

const HOUR = 3_600_000;

const COLORS: Record<Kind, TimeSeriesLine['color']> = {
  read: 'link',
  insert: 'success',
  update: 'warning',
  delete: 'danger',
};

const day = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export function Overview({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useDatabase();
  const { cluster, instance } = shown;
  const kinds = useMemo(() => kindRows(shown, moments), [shown, moments]);
  const lines = stacked(
    'kind',
    kindsOn(instance).map(({ name, label }) => ({
      name,
      label,
      color: COLORS[name],
    }))
  );
  const marks = vacuumMarks(shown, moments);
  // Room over the areas for a mark's label.
  const most = Math.max(
    ...kinds.map(({ time: _, ...row }) =>
      Object.values<string | number>(row).reduce<number>(
        (all, value) => all + Number(value),
        0
      )
    )
  );
  const step = 4 * 10 ** (Math.floor(Math.log10(most)) - 1);
  const ceiling = Math.ceil((most * 1.15) / step) * step;
  // Every third moment is enough for a tile's trend.
  const trend = (figure: (time: number) => number) =>
    moments.times
      .filter((_, k) => (moments.times.length - 1 - k) % 3 === 0)
      .map(figure);
  const rate = queries(shown, instance);
  const change = Math.round((rate(at) / rate(at - HOUR) - 1) * 100);
  const each = transactions(shown);
  const open = connections(cluster, instance)(at);
  const inUse = (open / cluster.maxConnections) * 100;
  const inMemory = cacheHits(shown)(at);
  const lags = replicasOf(cluster).map(replica => ({
    name: replica.name,
    lag: lagOf(cluster, replica)(at),
  }));
  const furthest = lags.reduce((most, other) =>
    other.lag > most.lag ? other : most
  );
  const isBehind = furthest.lag > LIMITS.lag;
  const locked = lastDeadlock(shown, at);
  const tables = tableRows(shown, at).sort(
    (a, b) => b.size + b.indexes - a.size - a.indexes
  );
  return (
    <DashRow {...rowProps(id)} firing={firingIn(rules, id)}>
      <DashLine id="overview-figures" tiles>
        <DashPanel id="queries-now" title="Queries" compact>
          <StatBody
            value={formatRate(rate(at))}
            unit="/s"
            delta={`${change < 0 ? '−' : '+'}${Math.abs(change)}%`}
            note="on an hour ago"
            trend={trend(rate)}
            trendLabel="Queries over the range"
          />
        </DashPanel>
        <DashPanel id="transactions" title="Transactions" compact>
          <StatBody
            value={formatRate(each(at))}
            unit="/s"
            note={`${committed(shown)(at).toFixed(1)}% committed`}
            trend={trend(each)}
            trendLabel="Transactions over the range"
          />
        </DashPanel>
        <DashPanel id="connections" title="Connections" compact>
          <GaugeBody
            value={inUse}
            display={`${Math.round(inUse)}%`}
            label="Connections in use"
            thresholds={{ warning: 70, danger: LIMITS.connections }}
            note={`${open} of ${cluster.maxConnections}`}
          />
        </DashPanel>
        <DashPanel id="cache-hits" title="Cache hits" compact>
          <GaugeBody
            value={inMemory}
            display={`${inMemory.toFixed(1)}%`}
            label="Blocks found in memory"
            thresholds={{ warning: 98, danger: 95, below: true }}
            note="from memory"
          />
        </DashPanel>
        <DashPanel
          id="replica-lag"
          title="Replica lag"
          compact
          tone={isBehind ? 'danger' : 'success'}
        >
          <StatBody
            value={formatLag(furthest.lag)}
            note={
              isBehind
                ? `${furthest.name} has stopped applying changes`
                : `${lags.map(({ name }) => name).join(' and ')} in step`
            }
          />
        </DashPanel>
        <DashPanel id="deadlocks" title={'Deadlocks, 1\u00a0h'} compact>
          <StatBody
            value={deadlocks(shown, at)}
            note={
              locked === undefined
                ? 'none on record'
                : `the last was on ${day.format(locked)}`
            }
          />
        </DashPanel>
      </DashLine>
      <DashLine id="overview-line" sizes={[66, 34]}>
        <DashPanel
          id="by-kind"
          title="Queries by kind"
          info={
            instance.role === 'primary'
              ? 'Queries a second. The primary takes every write, and shares the reads with its replicas.'
              : 'Queries a second. A replica only answers reads.'
          }
          hasLegend
          data={seriesData(kinds, lines)}
        >
          <TimeSeries
            label="Queries by kind"
            data={kinds}
            series={lines}
            unit="/s"
            format={formatRate}
            marks={marks}
            ticks={marks.length > 0 ? marksTo(ceiling) : undefined}
          />
        </DashPanel>
        <DashPanel
          id="largest-tables"
          title="Largest tables"
          info="With their indexes."
          data={{
            columns: [
              { key: 'table', label: 'Table' },
              { key: 'size', label: 'Size (GB)' },
              { key: 'rows', label: 'Rows (millions)' },
            ],
            rows: tables.map(({ name, size, indexes, rows }) => ({
              table: name,
              size: size + indexes,
              rows,
            })),
          }}
        >
          <BarGauge
            rows={tables.slice(0, 5).map(({ name, size, indexes, rows }) => ({
              label: name,
              value: size + indexes,
              max: (tables[0].size + tables[0].indexes) * 1.1,
              display: `${size + indexes} GB`,
              note: `${formatRows(rows)} rows`,
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
