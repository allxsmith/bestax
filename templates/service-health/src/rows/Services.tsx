import { useMemo } from 'react';
import {
  Block,
  DataTable,
  Flex,
  Icon,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import {
  CellBar,
  HeatGrid,
  firingIn,
  toneOf,
} from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  useMoments,
} from '../blocks/dashboard-shell';
import {
  formatMs,
  BUCKETS,
  formatRate,
  latencyCells,
  serviceRows,
  type ServiceRow,
} from '../data/health.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHealth } from '../useHealth.tsx';

const LIMITS = { warning: 0.5, danger: 1 };

const STATES = {
  success: { icon: 'circle-check', label: 'Healthy' },
  warning: { icon: 'triangle-exclamation', label: 'Watch' },
  danger: { icon: 'circle-exclamation', label: 'Failing' },
  info: { icon: 'circle-info', label: 'Unknown' },
};

const COLUMNS: DataTableColumn<ServiceRow>[] = [
  {
    id: 'name',
    header: 'Service',
    isRowHeader: true,
    sortable: true,
    cell: row => {
      const errors = toneOf(row.errors, LIMITS);
      const tone =
        errors === 'success' && row.p95 > row.goal ? 'warning' : errors;
      return (
        <Flex alignItems="center" gap="2">
          <Icon
            name={STATES[tone].icon}
            size="small"
            textColor={tone}
            ariaLabel={STATES[tone].label}
          />
          <Span fontFamily="monospace">{row.name}</Span>
        </Flex>
      );
    },
  },
  {
    id: 'rate',
    header: 'Requests',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => `${formatRate(value as number)}/s`,
  },
  {
    id: 'trend',
    header: 'Over the range',
    width: '7rem',
    cell: row => (
      <Block mb="0" style={{ minWidth: '6rem' }}>
        <Sparkline
          values={row.trend}
          label={`Requests to ${row.name} over the range`}
        />
      </Block>
    ),
  },
  {
    id: 'errors',
    header: 'Errors',
    sortable: true,
    sortDescFirst: true,
    width: '8rem',
    cell: row => (
      <CellBar
        value={row.errors}
        max={3}
        display={`${row.errors}%`}
        label={`Requests ${row.name} fails, in percent`}
        thresholds={LIMITS}
      />
    ),
  },
  {
    id: 'p95',
    header: 'p95',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    cell: row => (
      <Span
        textColor={row.p95 > row.goal ? 'danger' : undefined}
        colorShade={row.p95 > row.goal ? 'on-scheme' : undefined}
      >
        {formatMs(row.p95)} ms
      </Span>
    ),
  },
  {
    id: 'goal',
    header: 'Goal',
    align: 'right',
    format: value => `${formatMs(value as number)} ms`,
  },
];

export function Services({ id }: { id: RowId }) {
  const { shown, rules, moments } = useHealth();
  const rows = useMemo(() => serviceRows(shown, moments), [shown, moments]);
  // The heat map's cells need fewer moments than a line does.
  const fewer = useMoments(25);
  const cells = useMemo(() => latencyCells(shown, fewer), [shown, fewer]);
  const most = Math.max(...cells.map(cell => cell.value)) || 1;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={<Span>{rows.length} services</Span>}
    >
      <DashLine id="services-line" sizes={[58, 42]}>
        <DashPanel
          id="every-service"
          title="Every service, worst first"
          flush
          data={{
            columns: [
              { key: 'name', label: 'Service' },
              { key: 'rate', label: 'Requests (/s)' },
              { key: 'errors', label: 'Errors (%)' },
              { key: 'p95', label: 'p95 (ms)' },
              { key: 'goal', label: 'Goal (ms)' },
            ],
            rows: rows.map(({ name, rate, errors, p95, goal }) => ({
              name,
              rate,
              errors,
              p95,
              goal,
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Every service"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.name}
              defaultSort={[{ id: 'errors', direction: 'descending' }]}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
        <DashPanel
          id="latency-map"
          title="Latency, every request"
          info="Requests a second by how long they took. Each row runs from the one under it up to its own time."
          data={{
            columns: [
              { key: 'time', label: 'Time (UTC)' },
              { key: 'took', label: 'Took up to' },
              { key: 'rate', label: 'Requests (/s)' },
            ],
            rows: cells.map(({ x, y, value }) => ({
              time: x,
              took: y,
              rate: value,
            })),
          }}
        >
          <HeatGrid
            label="Requests a second by how long they took"
            data={cells}
            columns={fewer.labels}
            rows={BUCKETS.map(bucket => bucket.label)}
            color="primary"
            unit="/s"
            domain={[0, most]}
            height={390}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
