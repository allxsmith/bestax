// The orders that wait for a price: where each is set, where the price is
// now, and how far it has to go.
import { Link } from 'react-router';
import {
  Block,
  Button,
  Flex,
  Paragraph,
  Progress,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { Callout, money, useChange } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { formatPrice, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { brokerApi, type WaitingOrder } from '../api';
import { stockOf, writeShares } from '../data/stocks';

export function WaitingOrders({ orders }: { orders: WaitingOrder[] }) {
  const { tick } = useLive();
  const { busy, error, run } = useChange();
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
      <SectionBox flush overflow="hidden">
        {orders.length ? (
          <Table
            isResponsive
            isFullwidth
            aria-label="Orders waiting for a price"
            mb="0"
          >
            <Thead>
              <Tr>
                <Th scope="col">Order</Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  At
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Now
                </Th>
                <Th scope="col" displayMobile="none">
                  To go
                </Th>
                <Th scope="col">
                  <Span visibility="sr-only">Cancel</Span>
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {orders.map(({ id, symbol, side, shares, limit, from, when }) => {
                // One kept from before the app stopped listing its stock has
                // no price, and can still be canceled.
                const stock = stockOf(symbol);
                const price = stock ? quoteAt(stock, tick).price : from;
                const word = side === 'buy' ? 'Buy' : 'Sell';
                const order = `${word} ${writeShares(shares)} ${symbol}`;
                const now = stock
                  ? `$${formatPrice(stock, price)}`
                  : 'not listed';
                const away = `${((Math.abs(limit - price) / price) * 100).toFixed(1)}% away`;
                // How much of the way from where it was placed is done.
                const way =
                  from === limit ? 1 : (from - price) / (from - limit);
                return (
                  <Tr key={id}>
                    <Th scope="row">
                      <Link to={`/app/stocks/${symbol}`}>{order}</Link>
                      <Paragraph
                        textSize="7"
                        textWeight="normal"
                        textColor="grey"
                      >
                        Placed {when}
                      </Paragraph>
                      <Block
                        mb="0"
                        displayTablet="none"
                        textSize="7"
                        textWeight="normal"
                      >
                        At {money(limit)}, now {now}
                        <br />
                        {away}
                      </Block>
                    </Th>
                    <Td
                      isVcentered
                      textAlign="right"
                      textWeight="semibold"
                      displayMobile="none"
                    >
                      {money(limit)}
                    </Td>
                    <Td isVcentered textAlign="right" displayMobile="none">
                      {now}
                    </Td>
                    <Td isVcentered displayMobile="none">
                      <Paragraph textSize="7" mb="1">
                        {away}
                      </Paragraph>
                      <Progress
                        aria-label={`${order}, how far the price has come`}
                        size="small"
                        color="primary"
                        max={100}
                        value={Math.round(Math.min(1, Math.max(0, way)) * 100)}
                        style={{ minWidth: '6rem' }}
                      />
                    </Td>
                    <Td isVcentered textAlign="right">
                      <Button
                        size="small"
                        aria-label={`Cancel: ${order}`}
                        disabled={busy}
                        onClick={() =>
                          void run(() => brokerApi.cancelOrder(id))
                        }
                      >
                        Cancel
                      </Button>
                    </Td>
                  </Tr>
                );
              })}
            </Tbody>
          </Table>
        ) : (
          <Flex p="5" justifyContent="center">
            <Paragraph textColor="grey">
              Nothing is waiting. Set a price on a stock&apos;s ticket.
            </Paragraph>
          </Flex>
        )}
      </SectionBox>
    </>
  );
}
