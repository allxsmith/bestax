import { useState } from 'react';
import {
  data,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Column,
  Columns,
  Flex,
  IconButton,
  Input,
  Paragraph,
  Select,
  Title,
} from '@allxsmith/bestax-bulma';
import { Heatmap } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import {
  Callout,
  Figure,
  typedAmount,
  useChange,
  useSavedChoice,
} from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import {
  Change,
  DAY,
  candlesAt,
  formatPrice,
  useBook,
  useQuote,
} from '../blocks/market-data';
import { OrderBook } from '../blocks/order-book';
import { OrderTicket } from '../blocks/order-ticket';
import { PriceHistory } from '../blocks/price-history';
import { SectionBox } from '../blocks/section-box';
import { WholeAmount } from '../composites/WholeAmount';
import { useSay } from '../composites/useSay';
import { datedCandles, useDatedCandles } from '../composites/useDatedCandles';
import { exchangeApi, type ExchangeState, type Side } from '../api';
import { CoinMark } from '../composites/CoinMark';
import { OrdersTable } from '../composites/OrdersTable';
import {
  COINS,
  FEE,
  coinOf,
  onStep,
  wholeCoins,
  writeCoins,
  type Coin,
} from '../data/coins';
import { freeCash, freeCoins } from '../data/funds';

export async function tradeLoader({ params }: LoaderFunctionArgs) {
  const coin = coinOf(params.symbol);
  if (!coin) throw data('That coin is not listed here.', { status: 404 });
  return { symbol: coin.symbol, account: await exchangeApi.account() };
}

const RANGES = [
  // The day the figures over the chart cover.
  { id: '15m', label: '15m', ...DAY },
  { id: '1h', label: '1h', count: 48, minutes: 60 },
  { id: '4h', label: '4h', count: 42, minutes: 240 },
  { id: '1D', label: '1D', count: 60, minutes: 1440 },
];

/**
 * One coin's market. Another coin is another market, with a new ticket; the
 * header stays, so the list that picked it keeps the focus.
 */
export function Trade() {
  const { symbol, account } = useLoaderData<typeof tradeLoader>();
  const coin = coinOf(symbol)!;
  return (
    <>
      <Header coin={coin} account={account} />
      <Market key={symbol} coin={coin} account={account} />
    </>
  );
}

function Market({ coin, account }: { coin: Coin; account: ExchangeState }) {
  const [rangeId, setRangeId] = useState('15m');
  const range = RANGES.find(({ id }) => id === rangeId) ?? RANGES[0];
  const points = useDatedCandles(coin, range);
  const quote = useQuote(coin);
  const book = useBook(coin);
  const [limit, setLimit] = useState(() => quote.price.toFixed(coin.decimals));
  const write = (price: number) => formatPrice(coin, price);
  const mine = account.orders.filter(({ status }) => status === 'open');
  return (
    <>
      <Columns>
        <Column sizeWidescreen="8" sizeDesktop="7">
          <PriceHistory
            label={`${coin.name} price in Demo Dollars`}
            note={`Candles, ${range.label} each, with volume`}
            points={points}
            ranges={RANGES}
            range={rangeId}
            onRange={setRangeId}
            formatPrice={write}
            referenceLines={mine
              .filter(({ symbol }) => symbol === coin.symbol)
              .map(({ price, side }) => ({
                y: price,
                label: side === 'buy' ? 'Buy' : 'Sell',
                color: side === 'buy' ? 'success' : 'danger',
                // In reach, the chart makes room for it. One far away would
                // flatten the candles, and the table below has it.
                ifOverflow:
                  Math.abs(price / quote.price - 1) < 0.1
                    ? 'extendDomain'
                    : 'discard',
              }))}
            height={430}
            style={{ height: '100%' }}
          />
        </Column>
        <Column sizeWidescreen="4" sizeDesktop="5">
          <Ticket
            coin={coin}
            account={account}
            market={quote.price}
            limit={limit}
            onLimit={setLimit}
          />
        </Column>
      </Columns>
      <Columns>
        <Column sizeWidescreen="4" sizeDesktop="5">
          <OrderBook
            note="Pick a price for a limit order"
            asks={book.asks}
            bids={book.bids}
            last={write(quote.price)}
            spread={write(book.spread)}
            formatPrice={write}
            onPick={({ price }) => setLimit(price.toFixed(coin.decimals))}
          />
        </Column>
        <Column sizeWidescreen="8" sizeDesktop="7">
          <MarketHeat />
          <SectionBox
            icon="list"
            title="Open orders"
            note={`${mine.length} waiting`}
            flush
            pb="4"
            mt="5"
          >
            <OrdersTable
              label="Open orders"
              orders={mine}
              empty="Nothing waiting. A limit order shows here until it fills."
            />
          </SectionBox>
        </Column>
      </Columns>
    </>
  );
}

function Header({ coin, account }: { coin: Coin; account: ExchangeState }) {
  const navigate = useNavigate();
  const quote = useQuote(coin);
  const { spread } = useBook(coin);
  return (
    <Flex alignItems="center" flexWrap="wrap" columnGap="6" rowGap="3" mb="5">
      <Flex alignItems="center" gap="3">
        <CoinMark coin={coin} size={40} />
        <Block mb="0">
          <Title as="h1" textSize="4" mb="0">
            {coin.symbol} / DDLR
          </Title>
          <Paragraph textSize="7" textColor="grey">
            {coin.name}
          </Paragraph>
        </Block>
      </Flex>
      <Select
        aria-label="Coin"
        value={coin.symbol}
        onChange={event => navigate(`/app/trade/${event.target.value}`)}
      >
        {COINS.map(({ symbol, name }) => (
          <option key={symbol} value={symbol}>
            {name}
          </option>
        ))}
      </Select>
      <Figure label="Price" value={formatPrice(coin, quote.price)} size="4" />
      <Figure label="Today" value={<Change value={quote.change} />} />
      <Figure label="24h high" value={formatPrice(coin, quote.high)} />
      <Figure label="24h low" value={formatPrice(coin, quote.low)} />
      <Figure
        label="24h volume"
        value={`${quote.volume.toLocaleString('en-US')} ${coin.symbol}`}
      />
      <Figure label="Spread" value={formatPrice(coin, spread)} />
      <Watch
        key={coin.symbol}
        coin={coin}
        saved={account.watched.includes(coin.symbol)}
      />
    </Flex>
  );
}

/** The star that puts a coin on the watchlist, for one coin at a time. */
function Watch({ coin, saved }: { coin: Coin; saved: boolean }) {
  const {
    value: watched,
    choose: watch,
    error,
  } = useSavedChoice(saved, on => exchangeApi.watch(coin.symbol, on));
  return (
    <Block mb="0">
      <IconButton
        icon={watched ? 'fas fa-star' : 'far fa-star'}
        color={watched ? 'warning' : undefined}
        aria-label={`Watch ${coin.name}`}
        aria-pressed={watched}
        onClick={() => void watch(!watched)}
      />
      {error && (
        <Paragraph
          role="alert"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
        >
          {error}
        </Paragraph>
      )}
    </Block>
  );
}

function Ticket({
  coin,
  account,
  market,
  limit,
  onLimit,
}: {
  coin: Coin;
  account: ExchangeState;
  market: number;
  limit: string;
  onLimit: (price: string) => void;
}) {
  const { error, run } = useChange();
  const [side, setSide] = useState<Side>('buy');
  const [type, setType] = useState('Limit');
  const [written, setWritten] = useState('');
  // Max stays the most there is while the price moves.
  const [isMost, setIsMost] = useState(false);
  const [checked, setChecked] = useState(false);
  const [said, setSaid] = useState('');
  const { say, stop, region } = useSay();
  const price = type === 'Limit' ? typedAmount(limit) : market;
  const badPrice = !(price > 0)
    ? 'Enter a price over zero.'
    : type === 'Limit' && !onStep(coin, price)
      ? `Use ${coin.decimals} decimals at most.`
      : undefined;
  const free =
    side === 'buy' ? freeCash(account) : freeCoins(account, coin.symbol);
  // The most of the coin the free balance covers, fee included.
  const most =
    side === 'sell'
      ? free
      : badPrice
        ? 0
        : free / (Math.max(price, 0) * (1 + FEE));
  // Four decimals, rounded down so a whole share never comes to more.
  const part = (share: number) =>
    String(Math.max(0, Math.floor(((most * share) / 100) * 1e4 + 1e-6) / 1e4));
  const amount = isMost ? part(100) : written;
  const count = wholeCoins(typedAmount(amount));
  const total = count > 0 && !badPrice ? count * price : 0;
  const fee = total * FEE;
  const problem = !(count > 0)
    ? 'Enter an amount over zero.'
    : count > most
      ? `The most you can ${side} is ${part(100)} ${coin.symbol}.`
      : undefined;
  const setAmount = (next: string) => {
    setWritten(next);
    setIsMost(next !== '' && next === part(100));
    reset();
  };
  const reset = () => {
    setChecked(false);
    setSaid('');
  };
  const word = side === 'buy' ? 'Buy' : 'Sell';
  const ddlr = (value: number) =>
    `${value.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} DDLR`;
  return (
    <>
      <OrderTicket
        label={`Trade ${coin.name}`}
        side={side}
        onSide={next => {
          setSide(next as Side);
          setAmount('');
        }}
        types={['Limit', 'Market']}
        type={type}
        onType={next => {
          setType(next);
          reset();
        }}
        balance={
          side === 'buy'
            ? `Free ${ddlr(free)}`
            : `Free ${writeCoins(free)} ${coin.symbol}`
        }
        amount={amount}
        onAmount={setAmount}
        problem={checked ? problem : undefined}
        suffix={coin.symbol}
        quick={[
          { label: '25%', amount: part(25) },
          { label: '50%', amount: part(50) },
          { label: '75%', amount: part(75) },
          { label: 'Max', amount: part(100) },
        ]}
        share={
          most > 0 && count > 0
            ? Math.min(100, Math.round((count / most) * 100))
            : 0
        }
        onShare={share => setAmount(part(share))}
        summary={[
          {
            label: 'Price',
            value: badPrice ? '0' : `${formatPrice(coin, price)} DDLR`,
          },
          {
            label: 'Fee, 0.10%',
            value: <WholeAmount>{ddlr(fee)}</WholeAmount>,
          },
          {
            label: 'Total',
            value: (
              <WholeAmount>
                {ddlr(side === 'buy' ? total + fee : total - fee)}
              </WholeAmount>
            ),
            strong: true,
          },
        ]}
        submit={`${word} ${count > 0 ? writeCoins(count) : ''} ${coin.symbol}`.replace(
          /\s+/g,
          ' '
        )}
        failure={error}
        submitColor={side === 'buy' ? 'success' : 'danger'}
        onSubmit={async () => {
          setChecked(true);
          setSaid('');
          if (problem || badPrice) {
            stop([badPrice, problem].filter(Boolean).join(' '));
            return;
          }
          let words = '';
          const placed = await run(async () => {
            const { order } = await exchangeApi.place({
              symbol: coin.symbol,
              side,
              type: type === 'Limit' ? 'Limit' : 'Market',
              amount: count,
              price,
              market,
            });
            words =
              order.status === 'filled'
                ? `Filled at ${formatPrice(coin, order.price)} DDLR.`
                : `Waiting for ${formatPrice(coin, order.price)} DDLR.`;
          });
          // The ticket says so in its own words when a promise rejects.
          if (!placed) throw new Error('not placed');
          setAmount('');
          setSaid(words);
          say(words);
        }}
        notice="Orders fill against the demo's own prices, and the coins are invented."
      >
        {type === 'Limit' && (
          <Input
            label="Limit price, in DDLR"
            inputMode="decimal"
            autoComplete="off"
            value={limit}
            color={checked && badPrice ? 'danger' : undefined}
            aria-invalid={(checked && Boolean(badPrice)) || undefined}
            message={checked ? badPrice : undefined}
            onChange={event => {
              onLimit(event.target.value);
              reset();
            }}
          />
        )}
      </OrderTicket>
      {region}
      {said && (
        <Block mt="4">
          <Callout color="success" icon="check" title={said} />
        </Block>
      )}
    </>
  );
}

const TWO_HOURS = { count: 12, minutes: 120 };

function MarketHeat() {
  const { tick } = useLive();
  const rows = COINS.flatMap(coin =>
    datedCandles(candlesAt(coin, tick, TWO_HOURS), TWO_HOURS).map(
      ({ time, open, close }) => ({
        coin: coin.symbol,
        time,
        move: Math.round(((close - open) / open) * 1000) / 10,
      })
    )
  );
  return (
    <ChartPanel
      icon="table-cells"
      title="Market heatmap"
      note="Each coin's move, in percent, every two hours"
    >
      <Heatmap
        label="Each coin's move every two hours, in percent"
        data={rows}
        dataKey={{ x: 'time', y: 'coin', value: 'move' }}
        colorScale="diverging"
        lowColor="danger"
        highColor="success"
        domain={[-3, 0, 3]}
        showLabels
        valueLabel="Move"
        valueFormatter={value => `${value > 0 ? '+' : ''}${value.toFixed(1)}`}
        height={280}
      />
    </ChartPanel>
  );
}
