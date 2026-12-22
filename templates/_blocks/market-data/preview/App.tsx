import {
  Column,
  Columns,
  Container,
  Flex,
  Paragraph,
  Section,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { LiveProvider, LiveToggle, useLive } from './blocks/live-data';
import {
  Change,
  candles,
  formatPrice,
  useBook,
  useCandles,
  useQuote,
  type Instrument,
} from './blocks/market-data';

// The block on its own: six invented coins, their prices moving with the
// clock, and the book and latest candles of the first. `?every=` sets the
// clock's pace in milliseconds, for the tests.
const COINS: Instrument[] = [
  { symbol: 'BMTH', name: 'Brightmoth', seed: 11, price: 4.562, decimals: 3 },
  { symbol: 'FNNL', name: 'Fennel', seed: 24, price: 182.4, decimals: 2 },
  { symbol: 'SRRL', name: 'Sorrel', seed: 37, price: 0.6812, decimals: 4 },
  { symbol: 'MPTL', name: 'Mapletide', seed: 10, price: 61.07, decimals: 2 },
  { symbol: 'PDLS', name: 'Puddlestone', seed: 53, price: 12.35, decimals: 2 },
  {
    symbol: 'SLLT',
    name: 'Sallet',
    seed: 67,
    price: 2410.5,
    decimals: 1,
    volatility: 0.012,
  },
];

// Two coins the table leaves out, cheap enough to test the sums' edges: one
// whose moves are smaller than its last decimal, and one a few steps from
// nothing.
const SMALL: Instrument = {
  symbol: 'TNSY',
  name: 'Tansy',
  seed: 71,
  price: 4,
  decimals: 2,
};
const DUST: Instrument = {
  symbol: 'DSTM',
  name: 'Dustmote',
  seed: 83,
  price: 0.0004,
  decimals: 4,
};

function Row({ coin }: { coin: Instrument }) {
  const quote = useQuote(coin);
  return (
    <Tr data-symbol={coin.symbol}>
      <Th scope="row">
        {coin.name} ({coin.symbol})
      </Th>
      <Td textAlign="right" data-cell="price">
        {formatPrice(coin, quote.price)}
      </Td>
      <Td textAlign="right" data-cell="change">
        <Change value={quote.change} suffix="today" />
      </Td>
      <Td textAlign="right" data-cell="high">
        {formatPrice(coin, quote.high)}
      </Td>
      <Td textAlign="right" data-cell="low">
        {formatPrice(coin, quote.low)}
      </Td>
    </Tr>
  );
}

function Detail({ coin }: { coin: Instrument }) {
  const { tick } = useLive();
  const quote = useQuote(coin);
  const book = useBook(coin);
  const day = useCandles(coin);
  const hours = useCandles(coin, { count: 24, minutes: 60 });
  const days = candles(coin, { count: 30, minutes: 1440 });
  // A step finer than the price's last decimal.
  const fine = useBook(coin, { step: 0.0004 });
  const last = day[day.length - 1];
  const small = useQuote(SMALL);
  const dust = useBook(DUST);
  return (
    <Paragraph id="detail">
      Tick <output id="tick">{tick}</output>. {coin.name} trades at{' '}
      <output id="price">{formatPrice(coin, quote.price)}</output>, between a
      best bid of{' '}
      <output id="bid">{formatPrice(coin, book.bids[0].price)}</output> and a
      best ask of{' '}
      <output id="ask">
        {formatPrice(coin, book.asks[book.asks.length - 1].price)}
      </output>
      . Its latest candle, at <output id="time">{last.time}</output>, closes at{' '}
      <output id="close">{formatPrice(coin, last.close)}</output>, the hour's at{' '}
      <output id="hour">{formatPrice(coin, hours[23].close)}</output>, and the
      thirty days from <output id="first-day">{days[0].time}</output> to{' '}
      <output id="last-day">{days[29].time}</output> end at{' '}
      <output id="day-close">{formatPrice(coin, days[29].close)}</output>. Tansy
      is at <output id="small">{formatPrice(SMALL, small.price)}</output>, and
      Dustmote has <output id="dust-bids">{dust.bids.length}</output> bids, the
      lowest at{' '}
      <output id="dust-low">
        {formatPrice(DUST, dust.bids[dust.bids.length - 1]?.price ?? 0)}
      </output>
      . Asked for a finer step, {coin.name}'s book still starts at{' '}
      <output id="fine-bid">{formatPrice(coin, fine.bids[0].price)}</output> and{' '}
      <output id="fine-ask">
        {formatPrice(coin, fine.asks[fine.asks.length - 1].price)}
      </output>
      . A move too small to show reads{' '}
      <output id="flat">
        <Change value={-0.004} />
      </output>
      .
    </Paragraph>
  );
}

export default function App() {
  const every = Number(
    new URLSearchParams(window.location.search).get('every') ?? 3000
  );
  return (
    <LiveProvider every={every}>
      <Section>
        <Container>
          <Flex justifyContent="space-between" alignItems="center" mb="4">
            <Title as="h1" textSize="4" mb="0">
              Invented coins
            </Title>
            <LiveToggle />
          </Flex>
          <Columns>
            <Column>
              <Table isFullwidth isResponsive aria-label="Invented coins">
                <Thead>
                  <Tr>
                    <Th>Coin</Th>
                    <Th textAlign="right">Price</Th>
                    <Th textAlign="right">Change</Th>
                    <Th textAlign="right">High</Th>
                    <Th textAlign="right">Low</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {COINS.map(coin => (
                    <Row key={coin.symbol} coin={coin} />
                  ))}
                </Tbody>
              </Table>
              <Detail coin={COINS[0]} />
            </Column>
          </Columns>
        </Container>
      </Section>
    </LiveProvider>
  );
}
