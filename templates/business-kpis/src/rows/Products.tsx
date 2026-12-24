import {
  Block,
  DataTable,
  Span,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { BarGauge } from '../blocks/dashboard-panels';
import { DashLine, DashPanel, DashRow } from '../blocks/dashboard-shell';
import { formatMoney, productRows, type ProductRow } from '../data/kpis.ts';
import { rowProps, type RowId } from '../rows.ts';
import { useKpis } from '../useKpis.tsx';

export function Products({ id }: { id: RowId }) {
  const { shown, today, at } = useKpis();
  const { currency } = shown;
  const rows = productRows(shown, today, at);
  const lowest = [...rows].sort((a, b) => a.full - b.full);
  const columns: DataTableColumn<ProductRow>[] = [
    { id: 'name', header: 'Product', isRowHeader: true, sortable: true },
    {
      id: 'sold',
      header: 'Sold',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      format: value => (value as number).toLocaleString('en-US'),
    },
    {
      id: 'revenue',
      header: 'Revenue',
      align: 'right',
      sortable: true,
      sortDescFirst: true,
      format: value => formatMoney(value as number, currency),
    },
  ];
  return (
    <DashRow
      {...rowProps(id)}
      summary={
        <Span>
          {lowest[0].full < 10
            ? `${lowest[0].name} is running out`
            : `${rows.length} products`}
        </Span>
      }
    >
      <DashLine id="products-line">
        <DashPanel
          id="selling"
          title="Best sellers"
          info="The day so far, in the stores and channel on show."
          flush
          data={{
            columns: [
              { key: 'name', label: 'Product' },
              { key: 'sold', label: 'Sold' },
              { key: 'revenue', label: `Revenue (${currency.id})` },
            ],
            rows: rows.map(({ name, sold, revenue }) => ({
              name,
              sold,
              revenue: Math.round(revenue),
            })),
          }}
        >
          <Block mb="0" textSize="7">
            <DataTable
              aria-label="Best sellers"
              columns={columns}
              data={rows}
              getRowId={row => row.name}
              defaultSort={[{ id: 'sold', direction: 'descending' }]}
              isFullwidth
              isHoverable
              isResponsive
            />
          </Block>
        </DashPanel>
        <DashPanel
          id="stock"
          title="Left in stock"
          info="Across every store and channel, against a full shelf. The emptiest comes first."
          data={{
            columns: [
              { key: 'name', label: 'Product' },
              { key: 'stock', label: 'Left' },
              { key: 'full', label: 'Of a full shelf (%)' },
            ],
            rows: lowest.map(({ name, stock, full }) => ({
              name,
              stock,
              full: Math.round(full),
            })),
          }}
        >
          <BarGauge
            thresholds={{ warning: 30, danger: 10, below: true }}
            rows={lowest.map(({ name, stock, full }) => ({
              label: name,
              value: full,
              display: `${Math.round(full)}%`,
              note: `${stock.toLocaleString('en-US')} left`,
            }))}
          />
        </DashPanel>
      </DashLine>
    </DashRow>
  );
}
