import { useMemo } from 'react';
import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import {
  CellBar,
  TimeSeries,
  seriesData,
  type TimeSeriesLine,
} from '../blocks/dashboard-panels';
import {
  DashLine,
  DashPanel,
  DashRow,
  formatAge,
} from '../blocks/dashboard-shell';
import {
  changedTables,
  deadRows,
  formatRows,
  tableRows,
  type TableRow,
} from '../data/database.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useDatabase } from '../useDatabase.tsx';

const COLORS = ['link', 'info', 'success', 'primary', 'warning'] as const;

const gigabytes = (value: unknown) => `${value} GB`;

const columnsAt = (at: number): DataTableColumn<TableRow>[] => [
  {
    id: 'name',
    header: 'Table',
    isRowHeader: true,
    sortable: true,
    cell: row => <Span fontFamily="monospace">{row.name}</Span>,
  },
  {
    id: 'rows',
    header: 'Rows',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatRows(value as number),
  },
  {
    id: 'size',
    header: 'Data',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: gigabytes,
  },
  {
    id: 'indexes',
    header: 'Indexes',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: gigabytes,
  },
  {
    id: 'dead',
    header: 'Dead rows',
    sortable: true,
    sortDescFirst: true,
    width: '9rem',
    cell: row => (
      <CellBar
        value={row.dead}
        max={20}
        display={`${row.dead}%`}
        label={`Dead rows in ${row.name}, in percent`}
      />
    ),
  },
  {
    id: 'vacuumed',
    header: 'Last vacuum',
    align: 'right',
    format: value =>
      `${formatAge(Math.round((at - (value as number)) / 60_000))} ago`,
  },
];

export function Storage({ id }: { id: RowId }) {
  const { shown, moments, at } = useDatabase();
  const dead = useMemo(() => deadRows(shown, moments), [shown, moments]);
  const columns = useMemo(() => columnsAt(at), [at]);
  const rows = tableRows(shown, at);
  const lines: TimeSeriesLine[] = changedTables(shown.database).map(
    ({ name }, k) => ({
      name,
      label: name,
      color: COLORS[k % COLORS.length],
    })
  );
  const size = rows.reduce((all, row) => all + row.size + row.indexes, 0);
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <>
          <Span>{rows.length} tables</Span>
          <Span>{size} GB</Span>
        </>
      }
    >
      <DashLine id="storage-line" sizes={[46, 54]}>
        <DashPanel
          id="dead-rows"
          title="Dead rows by table"
          info="Rows that were changed or deleted and still take up space. A vacuum clears them. Each point is the most since the one before."
          hasLegend
          data={seriesData(dead, lines)}
        >
          <TimeSeries
            label="Dead rows by table"
            data={dead}
            series={lines}
            format={value => `${Math.round(value * 10) / 10}%`}
            height={160}
          />
        </DashPanel>
        <DashPanel
          id="tables"
          title="Every table"
          flush
          data={{
            columns: [
              { key: 'name', label: 'Table' },
              { key: 'rows', label: 'Rows (millions)' },
              { key: 'size', label: 'Data (GB)' },
              { key: 'indexes', label: 'Indexes (GB)' },
              { key: 'dead', label: 'Dead rows (%)' },
            ],
            rows: rows.map(({ name, rows: count, size, indexes, dead }) => ({
              name,
              rows: count,
              size,
              indexes,
              dead,
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Every table"
              columns={columns}
              data={rows}
              getRowId={row => row.name}
              defaultSort={[{ id: 'size', direction: 'descending' }]}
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
