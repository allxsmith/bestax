import { useMemo } from 'react';
import {
  Block,
  DataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  CellBar,
  TimeSeries,
  seriesData,
  stacked,
} from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  WAITS,
  formatMs,
  statementRows,
  waitRows,
  type StatementRow,
} from '../data/database.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useDatabase } from '../useDatabase.tsx';

const COLUMNS: DataTableColumn<StatementRow>[] = [
  {
    id: 'text',
    header: 'Statement',
    isRowHeader: true,
    cell: row => (
      // Wide enough on a phone to read, where the table scrolls, with the next
      // column in sight.
      <Block
        mb="0"
        fontFamily="monospace"
        textWeight="normal"
        style={{ minWidth: 'min(16rem, 58vw)' }}
      >
        {row.text}
      </Block>
    ),
  },
  {
    id: 'calls',
    header: 'Calls, 1\u00a0h',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => (value as number).toLocaleString('en-US'),
  },
  {
    id: 'mean',
    header: 'Mean',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatMs(value as number),
  },
  {
    id: 'p95',
    header: 'p95',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatMs(value as number),
  },
  {
    id: 'share',
    header: 'Share of time',
    sortable: true,
    sortDescFirst: true,
    width: '10rem',
    cell: row => (
      <CellBar
        value={row.share}
        display={`${row.share}%`}
        label={`Share of the time every statement took: ${row.text}`}
      />
    ),
  },
];

const LINES = stacked(
  'waits',
  WAITS.map(({ name, label }) => ({
    name,
    label,
    color: ({ cpu: 'success', disk: 'info', lock: 'danger' } as const)[name],
  }))
);

export function Queries({ id }: { id: RowId }) {
  const { shown, moments, at } = useDatabase();
  const rows = useMemo(() => statementRows(shown, at), [shown, at]);
  const waits = useMemo(() => waitRows(shown, moments), [shown, moments]);
  return (
    <DashRow {...rowProps(id)}>
      <DashLine id="slowest-line">
        <DashPanel
          id="slowest"
          title="Slowest statements"
          info="Over the last hour, on the instance on show. The share is each one's part of the time they all took."
          flush
          data={{
            columns: [
              { key: 'text', label: 'Statement' },
              { key: 'calls', label: 'Calls, 1\u00a0h' },
              { key: 'mean', label: 'Mean (ms)' },
              { key: 'p95', label: 'p95 (ms)' },
              { key: 'share', label: 'Share of time (%)' },
            ],
            rows: rows.map(({ text, calls, mean, p95, share }) => ({
              text,
              calls,
              mean,
              p95,
              share,
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Slowest statements"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.text}
              defaultSort={[{ id: 'mean', direction: 'descending' }]}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
      </DashLine>
      <DashLine id="waits-line">
        <DashPanel
          id="waits"
          title="Queries running at once"
          info="On average, by what they are busy with. Queries a second times how long each takes."
          hasLegend
          data={seriesData(waits, LINES)}
        >
          <TimeSeries
            label="Queries running at once"
            data={waits}
            series={LINES}
            format={value => value.toFixed(2)}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
