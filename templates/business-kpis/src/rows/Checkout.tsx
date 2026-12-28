import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { AlertList, CellBar, firingIn } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { PaleTag } from '../blocks/pale-tones';
import { stepRows, type StepRow } from '../data/kpis.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useKpis } from '../useKpis.tsx';

const COLUMNS: DataTableColumn<StepRow>[] = [
  { id: 'step', header: 'Step', isRowHeader: true },
  {
    id: 'reached',
    header: 'Reached',
    align: 'right',
    format: value => (value as number).toLocaleString('en-US'),
  },
  {
    id: 'on',
    header: 'Went on',
    width: '14rem',
    cell: row =>
      row.reached === 0 ? (
        '–'
      ) : (
        <CellBar
          value={row.on}
          display={`${Math.round(row.on)}%`}
          label={`Shoppers who went on from ${row.step.toLowerCase()}`}
          thresholds={{ warning: 75, danger: 50, below: true }}
        />
      ),
  },
];

export function Checkout({ id }: { id: RowId }) {
  const { rules, today } = useKpis();
  const rows = stepRows(today.orders);
  const firing = rules.filter(rule => rule.state === 'firing').length;
  return (
    <DashRow
      {...rowProps(id)}
      firing={firingIn(rules, id)}
      summary={<Span>{rows[0].reached.toLocaleString('en-US')} carts</Span>}
    >
      <DashLine id="checkout-line" sizes={[58, 42]}>
        <DashPanel
          id="steps"
          title="Where checkouts stop"
          info="The day's carts, and how many went on from each step. The last one ends in an order."
          flush
          data={{
            columns: [
              { key: 'step', label: 'Step' },
              { key: 'reached', label: 'Reached' },
              { key: 'on', label: 'Went on (%)' },
            ],
            rows: rows.map(row => ({ ...row, on: Math.round(row.on) })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Where checkouts stop"
              columns={COLUMNS}
              data={rows}
              getRowId={row => row.step}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
        <DashPanel
          id="alerts"
          title="Alerts"
          flush
          extra={
            firing > 0 && (
              <PaleTag color="danger" isRounded>
                {firing} firing
              </PaleTag>
            )
          }
        >
          <AlertList alerts={rules} />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
