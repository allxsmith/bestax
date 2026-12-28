import { useMemo } from 'react';
import {
  Block,
  DataTable,
  Flex,
  Span,
  Tag,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  TimeSeries,
  firingIn,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  LIMITS,
  formatLag,
  lagMarks,
  formatRate,
  instanceRows,
  lagRows,
  replicasOf,
  type InstanceRow,
} from '../data/database.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useDatabase } from '../useDatabase.tsx';

const COLUMNS: DataTableColumn<InstanceRow>[] = [
  {
    id: 'name',
    header: 'Instance',
    isRowHeader: true,
    sortable: true,
    cell: row => (
      <Flex alignItems="center" gap="2">
        <Span fontFamily="monospace" style={{ whiteSpace: 'nowrap' }}>
          {row.name}
        </Span>
        <Tag isRounded>{row.role}</Tag>
      </Flex>
    ),
  },
  {
    id: 'queries',
    header: 'Queries',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => `${formatRate(value as number)}/s`,
  },
  {
    id: 'connections',
    header: 'Connections',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
  },
  {
    id: 'lag',
    header: 'Behind',
    align: 'right',
    cell: row => {
      if (row.lag === null) return <Span textColor="grey">Takes writes</Span>;
      const isBehind = row.lag > LIMITS.lag;
      return (
        <Span
          textColor={isBehind ? 'danger' : undefined}
          colorShade={isBehind ? 'on-scheme' : undefined}
        >
          {formatLag(row.lag)}
        </Span>
      );
    },
  },
];

const COLORS = ['link', 'info'] as const;

export function Replication({ id }: { id: RowId }) {
  const { shown, rules, moments, at } = useDatabase();
  const { cluster } = shown;
  const lags = useMemo(() => lagRows(cluster, moments), [cluster, moments]);
  const lines: TimeSeriesLine[] = replicasOf(cluster).map(({ name }, k) => ({
    name,
    label: name,
    color: COLORS[k % COLORS.length],
  }));
  const rows = instanceRows(shown, at);
  // A rule takes minutes to fire, so what's behind now is counted apart.
  const behind = rows.filter(row => (row.lag ?? 0) > LIMITS.lag).length;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={
        <Span>
          {behind > 0
            ? `${behind} of ${lines.length} replicas behind`
            : `${lines.length} ${lines.length === 1 ? 'replica' : 'replicas'} in step`}
        </Span>
      }
    >
      <DashLine id="replication-line" sizes={[58, 42]}>
        <DashPanel
          id="lag"
          title="Lag by replica"
          info="How far behind the primary each replica's data is."
          hasLegend
          data={seriesData(lags, lines)}
        >
          <TimeSeries
            label="Lag by replica"
            data={lags}
            series={lines}
            format={formatLag}
            height={150}
            ticks={lagMarks(lags)}
            threshold={
              behind > 0
                ? { value: LIMITS.lag, label: `Alert at ${LIMITS.lag} s` }
                : undefined
            }
          />
        </DashPanel>
        <DashPanel
          id="instances"
          title="Every instance"
          flush
          data={{
            columns: [
              { key: 'name', label: 'Instance' },
              { key: 'role', label: 'Role' },
              { key: 'queries', label: 'Queries (/s)' },
              { key: 'connections', label: 'Connections' },
              { key: 'lag', label: 'Behind (s)' },
            ],
            rows: rows.map(({ lag, ...row }) => ({ ...row, lag: lag ?? '' })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Every instance"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.name}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
