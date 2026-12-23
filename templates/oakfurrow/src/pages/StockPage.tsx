import { useState } from 'react';
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Breadcrumb,
  Button,
  Column,
  Columns,
  Divider,
  Flex,
  Icon,
  Paragraph,
  SegmentedControl,
  Span,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart, Heatmap } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import {
  Callout,
  Figure,
  money,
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
  useCandles,
  useQuote,
} from '../blocks/market-data';
import { OrderTicket } from '../blocks/order-ticket';
import { brokerApi, type BrokerState, type Side } from '../api';
import { StockName } from '../composites/StockName';
import { onMarketDays } from '../data/days';
import {
  INDEX,
  STOCKS,
  stockOf,
  writeShares,
  type Stock,
} from '../data/stocks';

export async function stockLoader({ params }: LoaderFunctionArgs) {
  const stock = stockOf(params.symbol);
  if (!stock) throw data("That isn't listed here.", { status: 404 });
  return { symbol: stock.symbol, account: await brokerApi.account() };
}

const RANGES = [
  // The day the quote covers, so the chart opens where it does.
  { id: '1D', ...DAY },
  { id: '1M', count: 22, minutes: 1440 },
  { id: '3M', count: 66, minutes: 1440 },
  { id: '1Y', count: 252, minutes: 1440 },
];

/** One stock. Another is another page, with a new ticket. */
export function StockPage() {
  const { symbol, account } = useLoaderData<typeof stockLoader>();
  const stock = stockOf(symbol)!;
  return (
    <Block key={symbol}>
      <Header stock={stock} account={account} />
      <Columns>
        <Column sizeWidescreen="8" sizeDesktop="7">
          <Price stock={stock} />
        </Column>
        <Column sizeWidescreen="4" sizeDesktop="5">
          <Ticket stock={stock} account={account} />
        </Column>
      </Columns>
      <Sectors />
    </Block>
  );
}

function Header({ stock, account }: { stock: Stock; account: BrokerState }) {
  const {
    value: watched,
    choose: watch,
    error,
  } = useSavedChoice(account.watched.includes(stock.symbol), on =>
    brokerApi.watch(stock.symbol, on)
  );
  return (
    <>
      <Breadcrumb separator="arrow" size="small" mb="3">
        <li>
          <Link to="/app/stocks">Stocks</Link>
        </li>
        <li className="is-active">
          <a aria-current="page">{stock.symbol}</a>
        </li>
      </Breadcrumb>
      <Flex
        alignItems="flex-end"
        justifyContent="space-between"
        flexWrap="wrap"
        gap="4"
        mb="5"
      >
        <Block mb="0">
          <Title as="h1" textSize="3" mb="1">
            {stock.name}
          </Title>
          <Paragraph textColor="grey">
            {stock.symbol} · {stock.sector} · {stock.about}
          </Paragraph>
        </Block>
        <Button aria-pressed={watched} onClick={() => void watch(!watched)}>
          <Icon
            name={watched ? 'fas fa-star' : 'far fa-star'}
            textColor={watched ? 'warning' : undefined}
          />
          <Span>Watch</Span>
        </Button>
      </Flex>
      {error && (
        <Callout
          color="danger"
          icon="circle-exclamation"
          title={error}
          role="alert"
        />
      )}
    </>
  );
}

/** The price over a range, against the index set to start where it does. */
function Price({ stock }: { stock: Stock }) {
  const [rangeId, setRangeId] = useState('3M');
  const range = RANGES.find(({ id }) => id === rangeId) ?? RANGES[2];
  const candles = useCandles(stock, range);
  const points = range.minutes < 1440 ? candles : onMarketDays(candles);
  const market = useCandles(INDEX, range);
  const quote = useQuote(stock);
  const isIndex = stock.symbol === INDEX.symbol;
  const scale = points[0].open / market[0].open;
  const write = (price: number) => `$${formatPrice(stock, price)}`;
  return (
    <ChartPanel
      icon="chart-line"
      title="Price"
      note={
        isIndex
          ? 'Every company here, together'
          : "Against the Broad Market Demo Index, set to the stock's first price"
      }
      actions={
        <SegmentedControl
          aria-label="Range"
          size="small"
          value={rangeId}
          onChange={setRangeId}
        >
          {RANGES.map(({ id }) => (
            <SegmentedControl.Segment key={id} value={id}>
              {id}
            </SegmentedControl.Segment>
          ))}
        </SegmentedControl>
      }
      style={{ height: '100%' }}
    >
      <Flex alignItems="baseline" flexWrap="wrap" gap="3" mb="3">
        <Title as="p" size="3" mb="0">
          {write(quote.price)}
        </Title>
        <Change value={quote.change} suffix="today" />
      </Flex>
      <AreaChart
        label={`${stock.name}, its price over ${rangeId}`}
        data={points.map(({ time, close }, at) => ({
          time,
          close,
          index: Math.round(market[at].close * scale * 100) / 100,
        }))}
        dataKey="time"
        series={[
          { name: 'close', label: stock.symbol, color: 'primary' },
          ...(isIndex
            ? []
            : [{ name: 'index', label: 'BMDX, rebased', color: 'grey' }]),
        ]}
        height={300}
        grid="horizontal"
        hasGradient
        hasDots={false}
        hasLegend={!isIndex}
        valueFormatter={write}
        yAxisProps={{ domain: ['auto', 'auto'], width: 64 }}
        xAxisProps={{ minTickGap: 40 }}
      />
      <Divider />
      <Columns isMobile isMultiline>
        {(
          [
            ['Open', write(quote.open)],
            ['Day range', `${write(quote.low)} to ${write(quote.high)}`],
            ['Volume', quote.volume.toLocaleString('en-US')],
            ['Market cap', stock.cap],
            ['Price to earnings', stock.pe],
            ['Dividend', stock.dividend],
          ] as const
        ).map(([label, value]) => (
          <Column key={label} sizeMobile="half" sizeTablet="one-third">
            <Figure label={label} value={value} />
          </Column>
        ))}
      </Columns>
    </ChartPanel>
  );
}

const down = (value: number, scale: number) =>
  Math.floor(value * scale + 1e-6) / scale;

const lineText = ({ text }: { text: string }) => text;

function Ticket({ stock, account }: { stock: Stock; account: BrokerState }) {
  const { price } = useQuote(stock);
  const { error, run } = useChange();
  const [side, setSide] = useState<Side>('buy');
  const [unit, setUnit] = useState('dollars');
  const [written, setWritten] = useState('');
  // Max stays the most there is while the price moves.
  const [isMost, setIsMost] = useState(false);
  const [checked, setChecked] = useState(false);
  const [said, setSaid] = useState('');
  const [spoken, setSpoken] = useState<{ id: string; text: string }[]>([]);
  // A new id each time, so the same words are read out again.
  const say = (text: string) =>
    setSpoken(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
  const inDollars = unit === 'dollars';
  const holds = account.holdings[stock.symbol]?.shares ?? 0;
  // The most shares the order can be, to the four decimals they're kept to.
  const most = side === 'buy' ? down(account.cash / price, 1e4) : holds;
  const max = inDollars
    ? side === 'buy'
      ? account.cash
      : down(holds * price, 100)
    : most;
  const write = (value: number) =>
    inDollars ? down(value, 100).toFixed(2) : String(down(value, 1e4));
  const amount = isMost ? write(max) : written;
  const asked = typedAmount(amount);
  // Every dollar of a sale's most means every share, whatever is left over.
  const shares = !(asked > 0)
    ? 0
    : asked >= max
      ? most
      : down(inDollars ? asked / price : asked, 1e4);
  const problem = !(asked > 0)
    ? 'Enter an amount over zero.'
    : asked > max
      ? `The most you can ${side} is ${
          inDollars ? money(max) : `${writeShares(max)} shares`
        }.`
      : shares === 0
        ? "That's less than the smallest part of a share."
        : shares * price < 0.01
          ? 'That comes to less than a cent.'
          : undefined;
  const change = (next: string) => {
    setWritten(next);
    setIsMost(next !== '' && next === write(max));
    setChecked(false);
    setSaid('');
  };
  const add = (step: number) =>
    write(Math.min(max, (asked > 0 ? asked : 0) + step));
  const word = side === 'buy' ? 'Buy' : 'Sell';
  return (
    <>
      <OrderTicket
        label={`Trade ${stock.name}`}
        side={side}
        onSide={next => {
          setSide(next as Side);
          change('');
        }}
        balance={
          side === 'buy'
            ? `Buying power ${money(account.cash)}`
            : `You hold ${writeShares(holds)}`
        }
        amount={amount}
        onAmount={change}
        problem={checked ? problem : undefined}
        prefix={inDollars ? '$' : undefined}
        suffix={inDollars ? undefined : 'shares'}
        quick={[
          ...(inDollars ? [10, 100, 500] : [1, 5, 10]).map(step => ({
            label: inDollars ? `+$${step}` : `+${step}`,
            amount: add(step),
          })),
          { label: 'Max', amount: write(max) },
        ]}
        share={
          max > 0 && asked > 0
            ? Math.min(100, Math.round((asked / max) * 100))
            : 0
        }
        onShare={share => change(write((max * share) / 100))}
        summary={[
          { label: 'Price', value: `$${formatPrice(stock, price)}` },
          { label: 'Shares', value: writeShares(shares) },
          { label: 'Fee', value: '$0.00' },
          { label: 'Total', value: money(shares * price), strong: true },
        ]}
        submit={`${word} ${stock.symbol}`}
        failure={error}
        submitColor={side === 'buy' ? 'primary' : 'danger'}
        onSubmit={async () => {
          setChecked(true);
          setSaid('');
          if (problem) {
            say(problem);
            return;
          }
          const made = await run(() =>
            brokerApi.trade({ symbol: stock.symbol, side, shares, price })
          );
          // The ticket says so in its own words when a promise rejects.
          if (!made) throw new Error('not traded');
          change('');
          const words = `${side === 'buy' ? 'Bought' : 'Sold'} ${writeShares(shares)} ${stock.symbol} at $${formatPrice(stock, price)}.`;
          setSaid(words);
          say(words);
        }}
        notice="The company is invented, and nothing is bought."
      >
        <Block mb="4">
          <StockName stock={stock} />
        </Block>
        <SegmentedControl
          aria-label="Amount in"
          size="small"
          mb="4"
          value={unit}
          onChange={next => {
            setUnit(next);
            change('');
          }}
        >
          <SegmentedControl.Segment value="dollars">
            Dollars
          </SegmentedControl.Segment>
          <SegmentedControl.Segment value="shares">
            Shares
          </SegmentedControl.Segment>
        </SegmentedControl>
      </OrderTicket>
      <StatusRegion items={spoken} describe={lineText} />
      {said && (
        <Block mt="4">
          <Callout color="success" icon="check" title={said} />
        </Block>
      )}
    </>
  );
}

const TWO_WEEKS = { count: 10, minutes: 1440 };

function Sectors() {
  const { tick } = useLive();
  const cells = STOCKS.flatMap(stock =>
    onMarketDays(candlesAt(stock, tick, TWO_WEEKS)).map(
      ({ time, open, close }) => ({
        sector: stock.sector,
        time,
        move: Math.round(((close - open) / open) * 1000) / 10,
      })
    )
  );
  return (
    <ChartPanel
      icon="table-cells"
      title="Sectors, the last ten trading days"
      note="Each day's move, in percent, by invented sector"
      mt="5"
    >
      <Heatmap
        label="Each sector's move by day, in percent"
        data={cells}
        dataKey={{ x: 'time', y: 'sector', value: 'move' }}
        colorScale="diverging"
        lowColor="danger"
        highColor="success"
        domain={[-6, 0, 6]}
        showLabels
        valueLabel="Move"
        valueFormatter={value => `${value > 0 ? '+' : ''}${value.toFixed(1)}`}
        height={280}
      />
    </ChartPanel>
  );
}
