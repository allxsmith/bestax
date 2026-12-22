// Orders as a table: the open ones with a button that cancels each.
import {
  IconButton,
  Paragraph,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Callout, StatusTag, useChange } from '../blocks/fintech-kit';
import { formatPrice } from '../blocks/market-data';
import { exchangeApi, type Order } from '../api';
import { coinOf } from '../data/coins';

const STATUS = {
  open: { label: 'Open', color: 'info' },
  filled: { label: 'Filled', color: 'success' },
  cancelled: { label: 'Cancelled', color: undefined },
} as const;

export function OrdersTable({
  orders,
  label,
  empty,
  history = false,
}: {
  orders: Order[];
  label: string;
  /** What to say when there are none. */
  empty: string;
  /** Adds each order's day, type and status. */
  history?: boolean;
}) {
  const { busy, error, run } = useChange();
  if (!orders.length) {
    return (
      <Paragraph px="5" pb="5" textColor="grey">
        {empty}
      </Paragraph>
    );
  }
  return (
    <>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      <Table isResponsive isFullwidth aria-label={label} mb="0">
        <Thead>
          <Tr>
            {history && <Th scope="col">Day</Th>}
            <Th scope="col">Pair</Th>
            <Th scope="col">Side</Th>
            {history && <Th scope="col">Type</Th>}
            <Th scope="col" textAlign="right">
              Price
            </Th>
            <Th scope="col" textAlign="right">
              Amount
            </Th>
            {history && <Th scope="col">Status</Th>}
            <Th scope="col">Cancel</Th>
          </Tr>
        </Thead>
        <Tbody>
          {orders.map(order => {
            const coin = coinOf(order.symbol);
            const { label: status, color } = STATUS[order.status];
            return (
              <Tr key={order.id}>
                {history && (
                  <Td style={{ whiteSpace: 'nowrap' }}>{order.when}</Td>
                )}
                <Th scope="row" style={{ whiteSpace: 'nowrap' }}>
                  {order.symbol} / DDLR
                </Th>
                <Td>
                  <StatusTag
                    color={order.side === 'buy' ? 'success' : 'danger'}
                  >
                    {order.side === 'buy' ? 'Buy' : 'Sell'}
                  </StatusTag>
                </Td>
                {history && <Td>{order.type}</Td>}
                <Td textAlign="right">
                  {coin ? formatPrice(coin, order.price) : order.price}
                </Td>
                <Td textAlign="right">
                  {order.amount.toLocaleString('en-US')}
                </Td>
                {history && (
                  <Td>
                    <StatusTag color={color}>{status}</StatusTag>
                  </Td>
                )}
                <Td>
                  {order.status === 'open' && (
                    <IconButton
                      icon="xmark"
                      size="small"
                      disabled={busy}
                      aria-label={`Cancel the order to ${order.side} ${order.amount.toLocaleString('en-US')} ${order.symbol}`}
                      onClick={() =>
                        void run(() => exchangeApi.cancel(order.id))
                      }
                    />
                  )}
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </>
  );
}
