import { useState } from 'react';
import {
  Link,
  data,
  useLoaderData,
  type LoaderFunctionArgs,
  useOutletContext,
} from 'react-router';
import {
  Block,
  Breadcrumb,
  Button,
  Column,
  Columns,
  Control,
  Divider,
  Field,
  Flex,
  Input,
  Paragraph,
  SegmentedControl,
  StatusRegion,
  Title,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { Figure, money, typedAmount, useChange } from '../blocks/fintech-kit';
import {
  Change,
  DAY,
  formatPrice,
  useCandles,
  useQuote,
} from '../blocks/market-data';
import { OrderTicket } from '../blocks/order-ticket';
import { brokerApi, type BrokerState, type Side } from '../api';
import { Sectors } from '../composites/Sectors';
import { WatchButton } from '../composites/WatchButton';
import { StockName } from '../composites/StockName';
import { onMarketDays, onMarketTimes } from '../data/days';
import { buyingPower, freeShares, isReached } from '../data/seed';
import {
  INDEX,
  stockOf,
  writeCost,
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
      <Sectors mt="5" />
    </Block>
  );
}

function Header({ stock, account }: { stock: Stock; account: BrokerState }) {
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
        <WatchButton symbol={stock.symbol} lists={account.lists} />
      </Flex>
    </>
  );
}

/** The price over a range, against the index set to start where it does. */
function Price({ stock }: { stock: Stock }) {
  const [rangeId, setRangeId] = useState('3M');
  const range = RANGES.find(({ id }) => id === rangeId) ?? RANGES[2];
  const candles = useCandles(stock, range);
  const points =
    range.minutes < 1440
      ? onMarketTimes(candles, range)
      : onMarketDays(candles);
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
          : `Against the Broad Market Demo Index, set to the ${stock.fund ? 'fund' : 'stock'}'s first price`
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
            ...(stock.fund
              ? ([
                  ['In the fund', stock.cap],
                  ['Cost a year', writeCost(stock.fund.cost)],
                ] as const)
              : ([
                  ['Market cap', stock.cap],
                  ['Price to earnings', stock.pe],
                ] as const)),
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

// When the order goes in, as the ticket's select has it.
const NOW = 'At the price now';
const LATER = 'At a price I set';

const lineText = ({ text }: { text: string }) => text;

function Ticket({ stock, account }: { stock: Stock; account: BrokerState }) {
  const { price: now } = useQuote(stock);
  const { error, run } = useChange();
  const [side, setSide] = useState<Side>('buy');
  const [type, setType] = useState(NOW);
  const [limitText, setLimitText] = useState('');
  const [unit, setUnit] = useState('dollars');
  const [written, setWritten] = useState('');
  // Max stays the most there is while the price moves.
  const [isMost, setIsMost] = useState(false);
  const [checked, setChecked] = useState(false);
  // The layout shows it, wherever the page is scrolled.
  const showResult = useOutletContext<(text: string) => void>();
  const [spoken, setSpoken] = useState<{ id: string; text: string }[]>([]);
  // A new id each time, so the same words are read out again.
  const say = (text: string) =>
    setSpoken(([last]) => [{ id: `${Number(last?.id ?? 0) + 1}`, text }]);
  const inDollars = unit === 'dollars';
  const isWaiting = type === LATER;
  const limit = Math.round(typedAmount(limitText) * 100) / 100;
  const limitProblem =
    isWaiting && !(limit > 0) ? 'Enter a price over zero.' : undefined;
  // What the order counts its dollars at: the price now, or the one it's for.
  const price = isWaiting && limit > 0 ? limit : now;
  const cash = buyingPower(account);
  const holds = freeShares(account, stock.symbol);
  // The most shares the order can be, to the four decimals they're kept to.
  const most = side === 'buy' ? down(cash / price, 1e4) : holds;
  const max = inDollars
    ? side === 'buy'
      ? cash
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
  };
  const add = (step: number) =>
    write(Math.min(max, (asked > 0 ? asked : 0) + step));
  const word = side === 'buy' ? 'Buy' : 'Sell';
  return (
    <>
      <OrderTicket
        label={`Trade ${stock.name}`}
        side={side}
        types={[NOW, LATER]}
        type={type}
        onType={next => {
          setType(next);
          setLimitText(next === LATER ? now.toFixed(2) : '');
          change('');
        }}
        onSide={next => {
          setSide(next as Side);
          change('');
        }}
        balance={
          side === 'buy'
            ? `Buying power ${money(cash)}`
            : `${writeShares(holds)} to sell`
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
          { label: 'Price now', value: `$${formatPrice(stock, now)}` },
          { label: 'Shares', value: writeShares(shares) },
          { label: 'Fee', value: '$0.00' },
          {
            label: isWaiting && side === 'buy' ? 'Set aside' : 'Total',
            value: money(shares * price),
            strong: true,
          },
        ]}
        submit={isWaiting ? 'Place the order' : `${word} ${stock.symbol}`}
        failure={error}
        submitColor={side === 'buy' ? 'primary' : 'danger'}
        onSubmit={async () => {
          setChecked(true);
          const wrong = limitProblem ?? problem;
          if (wrong) {
            say(wrong);
            return;
          }
          const order = { symbol: stock.symbol, side, shares, price: now };
          const made = await run(() =>
            isWaiting
              ? brokerApi.wait({ ...order, limit })
              : brokerApi.trade(order)
          );
          // The ticket says so in its own words when a promise rejects.
          if (!made) throw new Error('not placed');
          change('');
          const what = `${writeShares(shares)} ${stock.symbol}`;
          const words = !isWaiting
            ? `${side === 'buy' ? 'Bought' : 'Sold'} ${what} at $${formatPrice(stock, now)}.`
            : isReached({ side, limit }, now)
              ? `The price is there already, so your order for ${what} fills right away.`
              : `Your order for ${what} waits for ${money(limit)}.`;
          showResult(words);
        }}
        notice={
          isWaiting
            ? 'It waits until the mock price gets there, while the app is open.'
            : `The ${stock.fund ? 'fund' : 'company'} is invented, and nothing is bought.`
        }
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
        {isWaiting && (
          <Field
            label={
              side === 'buy' ? 'Buy when it falls to' : 'Sell when it rises to'
            }
            labelProps={{ htmlFor: 'limit' }}
          >
            <Field hasAddons>
              <Control>
                <Button isStatic tabIndex={-1}>
                  $
                </Button>
              </Control>
              <Control isExpanded>
                <Input
                  id="limit"
                  inputMode="decimal"
                  autoComplete="off"
                  textAlign="right"
                  value={limitText}
                  color={checked && limitProblem ? 'danger' : undefined}
                  aria-invalid={checked && limitProblem ? true : undefined}
                  aria-describedby={
                    checked && limitProblem ? 'limit-problem' : undefined
                  }
                  onChange={event => {
                    setLimitText(event.target.value);
                  }}
                />
              </Control>
            </Field>
            {checked && limitProblem && (
              <Paragraph
                id="limit-problem"
                textSize="7"
                textColor="danger"
                colorShade="on-scheme"
              >
                {limitProblem}
              </Paragraph>
            )}
          </Field>
        )}
      </OrderTicket>
      <StatusRegion items={spoken} describe={lineText} />
    </>
  );
}
