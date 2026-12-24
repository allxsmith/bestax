// Every coin with its live price: the public home's table, and the app's.
import { useState } from 'react';
import { Link } from 'react-router';
import {
  Block,
  Box,
  Button,
  Flex,
  Paragraph,
  SegmentedControl,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  Span,
} from '@allxsmith/bestax-bulma';
import { Sparkline } from '../blocks/chart-panel';
import { useLive } from '../blocks/live-data';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import { COINS, type Coin } from '../data/coins';
import { CoinName } from './CoinMark';

const WEEK = { count: 28, minutes: 360 };

export function MarketsTable({
  watched,
  coinPage = '/app/trade',
}: {
  /** The coins the visitor watches, for a filter of their own. */
  watched?: string[];
  /** Where a coin's name leads, its symbol after it. */
  coinPage?: '/app/trade' | '/coins';
}) {
  const { tick } = useLive();
  const [show, setShow] = useState('all');
  const filters = [
    ['all', 'All'],
    ['up', 'Gainers'],
    ['down', 'Losers'],
    ...(watched ? [['watched', 'Watched']] : []),
  ];
  const rows = COINS.map((coin, at) => ({
    coin,
    rank: at + 1,
    quote: quoteAt(coin, tick),
  })).filter(({ coin, quote }) =>
    show === 'up'
      ? quote.change > 0
      : show === 'down'
        ? quote.change < 0
        : show !== 'watched' || watched?.includes(coin.symbol)
  );
  return (
    <>
      <Flex justifyContent="flex-end" mb="4">
        <SegmentedControl
          aria-label="Which coins"
          size="small"
          value={show}
          onChange={setShow}
        >
          {filters.map(([id, label]) => (
            <SegmentedControl.Segment key={id} value={id}>
              {label}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      </Flex>
      <Box p="0" overflow="hidden">
        {rows.length ? (
          <Table isResponsive isFullwidth aria-label="Invented coins" mb="0">
            <Thead>
              <Tr>
                <Th scope="col" displayMobile="none">
                  #
                </Th>
                <Th scope="col">Coin</Th>
                <Th scope="col" textAlign="right">
                  Price
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  24h
                </Th>
                <Th scope="col" displayMobile="none">
                  Last 7 days
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Market cap
                </Th>
                <Th scope="col" displayMobile="none">
                  Trade
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {rows.map(({ coin, rank, quote }) => (
                <Tr key={coin.symbol}>
                  <Td isVcentered displayMobile="none">
                    <Span textColor="grey">{rank}</Span>
                  </Td>
                  <Th scope="row">
                    <Link to={`${coinPage}/${coin.symbol}`}>
                      <CoinName coin={coin} />
                    </Link>
                  </Th>
                  <Td
                    isVcentered
                    textAlign="right"
                    textWeight="semibold"
                    pl="0"
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  >
                    {`$${formatPrice(coin, quote.price)}`}
                    <Block mb="0" displayTablet="none">
                      <Change value={quote.change} />
                    </Block>
                  </Td>
                  <Td isVcentered textAlign="right" displayMobile="none">
                    <Change value={quote.change} />
                  </Td>
                  <Td
                    isVcentered
                    displayMobile="none"
                    style={{ minWidth: '8rem' }}
                  >
                    <Week coin={coin} tick={tick} />
                  </Td>
                  <Td isVcentered textAlign="right" displayMobile="none">
                    <Span textColor="grey">{coin.cap}</Span>
                  </Td>
                  <Td isVcentered displayMobile="none">
                    <Button
                      as={Link}
                      to={`/app/trade/${coin.symbol}`}
                      size="small"
                      aria-label={`Trade ${coin.name}`}
                    >
                      Trade
                    </Button>
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        ) : (
          <Paragraph p="5" textAlign="centered" textColor="grey">
            {show === 'watched'
              ? "Nothing watched yet. The star on a coin's page adds it."
              : 'No coin has moved that way today.'}
          </Paragraph>
        )}
      </Box>
    </>
  );
}

function Week({ coin, tick }: { coin: Coin; tick: number }) {
  const values = candlesAt(coin, tick, WEEK).map(({ close }) => close);
  return (
    <Sparkline
      label={`${coin.name}, the last seven days`}
      values={values}
      color={values[values.length - 1] >= values[0] ? 'success' : 'danger'}
    />
  );
}
