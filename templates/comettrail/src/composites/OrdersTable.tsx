// Orders as a table: the open ones with a button that cancels each.
import { useEffect, useRef, useState } from 'react';
import { useRevalidator } from 'react-router';
import {
  Block,
  Flex,
  IconButton,
  Paragraph,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Callout, StatusTag, useChange } from '../blocks/fintech-kit';
import { formatPrice } from '../blocks/market-data';
import { exchangeApi, type Order, type Side } from '../api';
import { coinOf, writeCoins } from '../data/coins';
import { writeDate } from '../data/days';

const STATUS = {
  open: { label: 'Open', color: 'info' },
  filled: { label: 'Filled', color: 'success' },
  canceled: { label: 'Canceled', color: undefined },
} as const;

function SideTag({ side }: { side: Side }) {
  return (
    <StatusTag color={side === 'buy' ? 'success' : 'danger'}>
      {side === 'buy' ? 'Buy' : 'Sell'}
    </StatusTag>
  );
}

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
  const { error, run } = useChange();
  const cancelingRef = useRef(new Set<string>());
  const [said, setSaid] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const { revalidate } = useRevalidator();
  // The button of a cancel that was refused, which goes if its order has.
  const refusedRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!refusedRef.current || refusedRef.current.isConnected) return;
    refusedRef.current = null;
    if (document.activeElement === document.body) boxRef.current?.focus();
  }, [orders]);
  const cancel = async (
    { id, side, amount, symbol }: Order,
    button: HTMLElement
  ) => {
    // Left enabled while it saves, so the focus stays on it.
    if (cancelingRef.current.has(id)) return;
    cancelingRef.current.add(id);
    setSaid('');
    const done = await run(() => exchangeApi.cancel(id));
    cancelingRef.current.delete(id);
    if (!done) {
      // An order that filled first shows as it is now.
      refusedRef.current = button;
      await revalidate();
      return;
    }
    setSaid(`Canceled the order to ${side} ${writeCoins(amount)} ${symbol}.`);
    // Its button goes, so the focus it had goes to the orders that are left.
    const at = document.activeElement;
    if (at === button || at === document.body) boxRef.current?.focus();
  };
  return (
    <div ref={boxRef} role="group" aria-label={label} tabIndex={-1}>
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
              {history && (
                <Th scope="col" displayMobile="none">
                  Day
                </Th>
              )}
              <Th scope="col">Pair</Th>
              <Th scope="col" displayMobile="none">
                Side
              </Th>
              {history && (
                <Th scope="col" displayMobile="none">
                  Type
                </Th>
              )}
              <Th scope="col" textAlign="right" displayMobile="none">
                Price
              </Th>
              <Th scope="col" textAlign="right">
                Amount
              </Th>
              {history && (
                <Th scope="col" displayMobile="none">
                  Status
                </Th>
              )}
              <Th scope="col">
                <Span visibility="sr-only">Cancel</Span>
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {orders.map(order => {
              const coin = coinOf(order.symbol);
              const price = coin ? formatPrice(coin, order.price) : order.price;
              const { label: status, color } = STATUS[order.status];
              return (
                <Tr key={order.id}>
                  {history && (
                    <Td displayMobile="none" style={{ whiteSpace: 'nowrap' }}>
                      {writeDate(order.when)}
                    </Td>
                  )}
                  <Th scope="row" style={{ whiteSpace: 'nowrap' }}>
                    {order.symbol} / DDLR
                    {/* What the columns a phone has no room for say. */}
                    <Block mb="0" displayTablet="none">
                      {history && (
                        <Paragraph
                          textSize="7"
                          textColor="grey"
                          textWeight="normal"
                        >
                          {writeDate(order.when)}, {order.type}
                        </Paragraph>
                      )}
                      <Flex flexWrap="wrap" gap="1" mt="1">
                        <SideTag side={order.side} />
                        {history && (
                          <StatusTag color={color}>{status}</StatusTag>
                        )}
                      </Flex>
                    </Block>
                  </Th>
                  <Td displayMobile="none">
                    <SideTag side={order.side} />
                  </Td>
                  {history && <Td displayMobile="none">{order.type}</Td>}
                  <Td textAlign="right" displayMobile="none">
                    {price}
                  </Td>
                  <Td textAlign="right" pl="0">
                    {writeCoins(order.amount)}
                    <Paragraph
                      displayTablet="none"
                      textSize="7"
                      textColor="grey"
                      style={{ whiteSpace: 'nowrap' }}
                    >
                      at {price}
                    </Paragraph>
                  </Td>
                  {history && (
                    <Td displayMobile="none">
                      <StatusTag color={color}>{status}</StatusTag>
                    </Td>
                  )}
                  <Td>
                    {order.status === 'open' && (
                      <IconButton
                        icon="xmark"
                        size="small"
                        aria-label={`Cancel the order to ${order.side} ${writeCoins(order.amount)} ${order.symbol}`}
                        onClick={event =>
                          void cancel(order, event.currentTarget)
                        }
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
    </div>
  );
}
