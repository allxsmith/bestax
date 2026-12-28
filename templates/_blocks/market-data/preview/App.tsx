import {
  Column,
  Columns,
  Container,
  Flex,
  Paragraph,
  Section,
  Span,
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
  marketCalendar,
  todaysDate,
  useBook,
  useCandles,
  useQuote,
  writeDate,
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

// Two markets' calendars: one that never shuts, and one that shuts at weekends.
const EVERY_DAY = marketCalendar();
const WEEKDAYS = marketCalendar({
  isOpen: day => ![0, 6].includes(day.getDay()),
});

/** Each calendar's last days, and the times on its hourly candles. */
function Calendars({ coin }: { coin: Instrument }) {
  // Read, so the page is drawn again as the clock ticks.
  useLive();
  const span = { count: 30, minutes: 60 };
  const hours = candles(coin, span);
  // Not whole steps of 15 minutes, so its candles are cut to one each.
  const uneven = { count: 3, minutes: 20 };
  return (
    <Paragraph id="calendars">
      Today is <Span id="today">{writeDate(todaysDate())}</Span>, and candles
      asked for at 20 minutes open at{' '}
      <Span id="uneven">
        {EVERY_DAY.onMarketTimes(candles(coin, uneven), uneven)
          .map(({ time }) => time)
          .join('; ')}
      </Span>
      .
      {[EVERY_DAY, WEEKDAYS].map((calendar, at) => (
        <Span key={at} data-calendar={at ? 'weekdays' : 'every-day'}>
          {' '}
          A market open {at ? 'on weekdays' : 'every day'} last opened on{' '}
          <Span data-days>{calendar.marketDays(4).join(', ')}</Span>, and its
          hours were{' '}
          <Span data-hours>
            {calendar
              .onMarketTimes(hours, span)
              .map(({ time }) => time)
              .join('; ')}
          </Span>
          .
        </Span>
      ))}
    </Paragraph>
  );
}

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
  // The same day three ways: as the quote has it, in hours, and as one candle.
  const [whole] = useCandles(coin, { count: 1, minutes: 1440 });
  const ways = [
    [quote.open, quote.high, quote.low],
    [
      hours[0].open,
      Math.max(...hours.map(({ high }) => high)),
      Math.min(...hours.map(({ low }) => low)),
    ],
    [whole.open, whole.high, whole.low],
  ];
  const small = useQuote(SMALL);
  const dust = useBook(DUST);
  return (
    <Paragraph id="detail">
      Tick <Span id="tick">{tick}</Span>. {coin.name} trades at{' '}
      <Span id="price">{formatPrice(coin, quote.price)}</Span>, between a best
      bid of <Span id="bid">{formatPrice(coin, book.bids[0].price)}</Span> and a
      best ask of{' '}
      <Span id="ask">
        {formatPrice(coin, book.asks[book.asks.length - 1].price)}
      </Span>
      . Its latest candle, at <Span id="time">{last.time}</Span>, closes at{' '}
      <Span id="close">{formatPrice(coin, last.close)}</Span>, the hour's at{' '}
      <Span id="hour">{formatPrice(coin, hours[23].close)}</Span>, and the
      thirty days from <Span id="first-day">{days[0].time}</Span> to{' '}
      <Span id="last-day">{days[29].time}</Span> end at{' '}
      <Span id="day-close">{formatPrice(coin, days[29].close)}</Span>. Tansy is
      at <Span id="small">{formatPrice(SMALL, small.price)}</Span>, and Dustmote
      has <Span id="dust-bids">{dust.bids.length}</Span> bids, the lowest at{' '}
      <Span id="dust-low">
        {formatPrice(DUST, dust.bids[dust.bids.length - 1]?.price ?? 0)}
      </Span>
      . Asked for a finer step, {coin.name}'s book still starts at{' '}
      <Span id="fine-bid">{formatPrice(coin, fine.bids[0].price)}</Span> and{' '}
      <Span id="fine-ask">
        {formatPrice(coin, fine.asks[fine.asks.length - 1].price)}
      </Span>
      . A move too small to show reads{' '}
      <Span id="flat">
        <Change value={-0.004} />
      </Span>
      . Its day opened, peaked and dipped at{' '}
      <Span id="day">
        {ways[0].map(price => formatPrice(coin, price)).join(', ')}
      </Span>
      , which its hours put at{' '}
      <Span id="day-by-hours">
        {ways[1].map(price => formatPrice(coin, price)).join(', ')}
      </Span>{' '}
      and its one-day candle at{' '}
      <Span id="day-whole">
        {ways[2].map(price => formatPrice(coin, price)).join(', ')}
      </Span>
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
              <Calendars coin={COINS[0]} />
            </Column>
          </Columns>
        </Container>
      </Section>
    </LiveProvider>
  );
}
