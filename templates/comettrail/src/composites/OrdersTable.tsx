// Orders as a table: the open ones with a button that cancels each.
import { useRef, useState } from 'react';
import {
  Block,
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
import { coinOf, writeCoins } from '../data/coins';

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
  const [said, setSaid] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const cancel = async ({ id, side, amount, symbol }: Order) => {
    // Left enabled while it saves, so the focus stays on it.
    if (busy) return;
    setSaid('');
    if (!(await run(() => exchangeApi.cancel(id)))) return;
    setSaid(`Cancelled the order to ${side} ${writeCoins(amount)} ${symbol}.`);
    // Its button is gone, so the focus goes to the orders that are left.
    boxRef.current?.focus();
  };
  return (
    <Block ref={boxRef} role="group" aria-label={label} tabIndex={-1} mb="0">
      <Block role="status" mb="0">
        {said && (
          <Paragraph px="5" pb="3" textSize="7">
            {said}
          </Paragraph>
        )}
      </Block>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
      {orders.length ? (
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
                  <Td textAlign="right">{writeCoins(order.amount)}</Td>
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
                        aria-label={`Cancel the order to ${order.side} ${writeCoins(order.amount)} ${order.symbol}`}
                        onClick={() => void cancel(order)}
                      />
                    )}
                  </Td>
                </Tr>
              );
            })}
          </Tbody>
        </Table>
      ) : (
        <Paragraph px="5" pb="5" textColor="grey">
          {empty}
        </Paragraph>
      )}
    </Block>
  );
}
