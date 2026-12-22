import { useState } from 'react';
import { useLoaderData } from 'react-router';
import { SegmentedControl } from '@allxsmith/bestax-bulma';
import { PageHeader } from '../blocks/fintech-kit';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { OrdersTable } from '../composites/OrdersTable';

export async function ordersLoader() {
  return exchangeApi.account();
}

const SHOWS = [
  ['all', 'All'],
  ['open', 'Open'],
  ['filled', 'Filled'],
  ['cancelled', 'Cancelled'],
];

export function Orders() {
  const { orders } = useLoaderData<typeof ordersLoader>();
  const [show, setShow] = useState('all');
  return (
    <>
      <PageHeader
        title="Orders"
        description="Open orders fill when the price gets to them."
        actions={
          <SegmentedControl
            aria-label="Which orders"
            size="small"
            value={show}
            onChange={setShow}
          >
            {SHOWS.map(([id, label]) => (
              <SegmentedControl.Segment key={id} value={id}>
                {label}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        }
      />
      <SectionBox icon="list-check" title="Every order" flush pb="4">
        <OrdersTable
          history
          label="Every order"
          orders={orders.filter(
            ({ status }) => show === 'all' || status === show
          )}
          empty={show === 'all' ? 'No orders yet.' : `No ${show} orders.`}
        />
      </SectionBox>
    </>
  );
}
