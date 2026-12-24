import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { CellBar } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import {
  formatMs,
  formatSent,
  pathRows,
  type PathRow,
} from '../data/traffic.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useTraffic } from '../useTraffic.tsx';

const COLUMNS: DataTableColumn<PathRow>[] = [
  {
    id: 'path',
    header: 'Path',
    isRowHeader: true,
    sortable: true,
    cell: row => <Span fontFamily="monospace">{row.path}</Span>,
  },
  {
    id: 'requests',
    header: 'Requests, 1\u00a0h',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => (value as number).toLocaleString('en-US'),
  },
  {
    id: 'cached',
    header: 'From cache',
    sortable: true,
    sortDescFirst: true,
    width: '12rem',
    cell: row =>
      row.cached === null ? (
        <Span textColor="grey">Never cached</Span>
      ) : (
        <CellBar
          value={row.cached}
          display={`${row.cached.toFixed(1)}%`}
          label={`Requests for ${row.path} answered from the cache`}
          thresholds={{ warning: 90, danger: 50, below: true }}
        />
      ),
  },
  {
    id: 'firstByte',
    header: 'p95 first byte',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatMs(value as number),
  },
  {
    id: 'sent',
    header: 'Sent',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => formatSent(value as number),
  },
];

export function Paths({ id }: { id: RowId }) {
  const { shown, at } = useTraffic();
  const rows = pathRows(shown, at);
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <Span>
          {rows.length} {rows.length === 1 ? 'path' : 'paths'}
        </Span>
      }
    >
      <DashLine id="paths-line">
        <DashPanel
          id="most-requested"
          title="Most requested"
          flush
          data={{
            columns: [
              { key: 'path', label: 'Path' },
              { key: 'requests', label: 'Requests, 1 h' },
              { key: 'cached', label: 'From cache (%)' },
              { key: 'firstByte', label: 'p95 first byte (ms)' },
              { key: 'sent', label: 'Sent (MB)' },
            ],
            rows: rows.map(row => ({
              ...row,
              cached:
                row.cached === null
                  ? 'Never cached'
                  : Number(row.cached.toFixed(1)),
              sent: Number(row.sent.toPrecision(3)),
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Most requested"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.path}
              defaultSort={[{ id: 'requests', direction: 'descending' }]}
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
