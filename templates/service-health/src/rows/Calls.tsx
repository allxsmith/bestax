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
  callRows,
  formatRate,
  type CallRow,
} from '../data/health.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useHealth } from '../useHealth.tsx';

const name = (value: unknown) => (
  <Span fontFamily="monospace">{String(value)}</Span>
);

const COLUMNS: DataTableColumn<CallRow>[] = [
  {
    id: 'from',
    header: 'From',
    sortable: true,
    isRowHeader: true,
    cell: row => name(row.from),
  },
  { id: 'to', header: 'To', sortable: true, cell: row => name(row.to) },
  {
    id: 'rate',
    header: 'Calls',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => `${formatRate(value as number)}/s`,
  },
  {
    id: 'errors',
    header: 'Errors',
    sortable: true,
    sortDescFirst: true,
    width: '10rem',
    cell: row => (
      <CellBar
        value={row.errors}
        max={3}
        display={`${row.errors}%`}
        label={`Calls from ${row.from} that ${row.to} fails, in percent`}
        thresholds={{ warning: 0.5, danger: 1 }}
      />
    ),
  },
  {
    id: 'p95',
    header: 'p95',
    align: 'right',
    sortable: true,
    sortDescFirst: true,
    format: value => `${formatMs(value as number)} ms`,
  },
];

export function Calls({ id }: { id: RowId }) {
  const { shown, at } = useHealth();
  const rows = callRows(shown, at);
  return (
    <DashRow
      {...rowProps(id)}
      defaultOpen={false}
      summary={
        <Span>
          {rows.length} {rows.length === 1 ? 'call' : 'calls'} between services
        </Span>
      }
    >
      <DashLine id="calls-line">
        <DashPanel
          id="what-calls"
          title="What calls what"
          flush
          data={{
            columns: [
              { key: 'from', label: 'From' },
              { key: 'to', label: 'To' },
              { key: 'rate', label: 'Calls (/s)' },
              { key: 'errors', label: 'Errors (%)' },
              { key: 'p95', label: 'p95 (ms)' },
            ],
            rows: rows.map(row => ({ ...row })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="What calls what"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.id}
              defaultSort={[{ id: 'rate', direction: 'descending' }]}
              empty="This service calls no other, and none calls it."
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
