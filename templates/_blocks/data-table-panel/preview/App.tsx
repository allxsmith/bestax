import { useMemo, useState } from 'react';
import {
  Button,
  Container,
  EmptyState,
  IconButton,
  Section,
  Select,
  Span,
  Tag,
  useDataTable,
  type DataTableColumn,
} from '@allxsmith/bestax-bulma';
import { DataTablePanel } from './blocks/data-table-panel';

// The block on its own: a list of made-up orders with a view per status, a
// filter, and actions for the selected rows.
interface Order {
  id: string;
  customer: string;
  status: 'Paid' | 'Open' | 'Refunded';
  total: number;
}

const NAMES = [
  'Harbor Bakery',
  'Juniper Studio',
  'Copper Labs',
  'Willow Clinic',
  'Ember Press',
];
const ORDERS: Order[] = Array.from({ length: 1040 }, (_, k) => ({
  id: `A-${1100 - k}`,
  customer: NAMES[k % NAMES.length],
  status: k % 7 === 3 ? 'Refunded' : k % 4 === 1 ? 'Open' : 'Paid',
  total: 20 + ((k * 37) % 180),
}));

const TONE = { Paid: 'success', Open: 'info', Refunded: undefined } as const;
const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});

const columns: DataTableColumn<Order>[] = [
  { id: 'id', header: 'Order', sortable: true, isRowHeader: true },
  { id: 'customer', header: 'Customer', sortable: true },
  {
    id: 'status',
    header: 'Status',
    cell: row => {
      const tone = TONE[row.status];
      return (
        <Tag
          isRounded
          backgroundColor={tone}
          backgroundColorShade={tone && 'soft'}
        >
          <Span textColor={tone} colorShade={tone && 'bold'}>
            {row.status}
          </Span>
        </Tag>
      );
    },
  },
  {
    id: 'total',
    header: 'Total',
    align: 'right',
    sortable: true,
    format: value => usd.format(Number(value)),
  },
];

export default function App() {
  const [view, setView] = useState('All');
  const [pageSize, setPageSize] = useState(8);
  const rows = useMemo(
    () => (view === 'All' ? ORDERS : ORDERS.filter(o => o.status === view)),
    [view]
  );
  const table = useDataTable({
    columns,
    data: rows,
    selectionMode: 'multiple',
    pageSize,
    defaultSort: [{ id: 'id', direction: 'descending' }],
  });
  const count = (status: string) =>
    ORDERS.filter(o => o.status === status).length;

  return (
    <Section>
      <Container>
        <DataTablePanel
          table={table}
          label="Orders"
          noun="orders"
          searchLabel="Search orders"
          views={['All', 'Paid', 'Open', 'Refunded'].map(key => ({
            key,
            label: key,
            count: key === 'All' ? ORDERS.length : count(key),
          }))}
          view={view}
          onViewChange={setView}
          filters={
            <Select
              aria-label="Customer"
              value={String(table.state.filters.customer ?? '')}
              onChange={event =>
                table.setFilter('customer', event.target.value)
              }
            >
              <option value="">All customers</option>
              {NAMES.map(name => (
                <option key={name}>{name}</option>
              ))}
            </Select>
          }
          tools={
            <IconButton
              icon="arrow-rotate-right"
              aria-label="Refresh"
              color="text"
            />
          }
          bulkActions={() => (
            <>
              <Button size="small">Refund</Button>
              <Button size="small" color="danger" isLight>
                Delete
              </Button>
            </>
          )}
          noResults={
            <EmptyState
              size="small"
              title="No orders match"
              titleAs="h3"
              description="Try a shorter search or fewer filters."
            />
          }
          pageSizes={[8, 16, 32]}
          onPageSizeChange={setPageSize}
        />
      </Container>
    </Section>
  );
}
