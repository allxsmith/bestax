import { useState } from 'react';
import {
  data,
  Link,
  useLoaderData,
  useNavigate,
  type LoaderFunctionArgs,
} from 'react-router';
import {
  Block,
  Box,
  Breadcrumb,
  Button,
  Cell,
  Column,
  Columns,
  Container,
  Flex,
  Grid,
  Icon,
  Paragraph,
  Section,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { useSession } from '../blocks/auth-kit';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { Figure, money, typedAmount } from '../blocks/fintech-kit';
import { LiveToggle } from '../blocks/live-data';
import {
  Change,
  DAY,
  candles,
  formatPrice,
  useCandles,
  useQuote,
} from '../blocks/market-data';
import { Band, IconTile, SectionHead, SoftTag } from '../blocks/marketing-kit';
import { OrderTicket } from '../blocks/order-ticket';
import { PriceHistory } from '../blocks/price-history';
import { CoinMark, CoinName } from '../composites/CoinMark';
import { useDatedCandles } from '../composites/useDatedCandles';
import { COINS, coinOf, type Coin } from '../data/coins';
import { FEE_TEXT, buying, selling } from '../data/costs';
import { lastMonths } from '../data/days';
import { storyOf } from '../data/stories';

export function coinLoader({ params }: LoaderFunctionArgs) {
  const coin = coinOf(params.symbol);
  if (!coin) throw data('That coin is not listed here.', { status: 404 });
  return { symbol: coin.symbol };
}

/** A coin's public page: its price, what an order costs, and its tale. */
export function CoinPage() {
  const { symbol } = useLoaderData<typeof coinLoader>();
  const coin = coinOf(symbol)!;
  const story = storyOf(coin);
  return (
    <Block key={symbol} mb="0">
      <Section pb="5">
        <Container>
          <Breadcrumb separator="arrow" size="small" mb="4">
            <li>
              <Link to="/#markets">Markets</Link>
            </li>
            <li className="is-active">
              <a aria-current="page">{coin.name}</a>
            </li>
          </Breadcrumb>
          <Flex alignItems="center" flexWrap="wrap" gap="4" mb="5">
            <CoinMark coin={coin} size={64} />
            {/* The words give way to the buttons, and wrap under the mark. */}
            <Block mb="0" flexGrow="1" style={{ flexBasis: '14rem' }}>
              <Flex alignItems="center" flexWrap="wrap" gap="3" mb="2">
                <Title
                  as="h1"
                  textSize="2"
                  mb="0"
                  style={{ wordBreak: 'normal' }}
                >
                  {coin.name}
                </Title>
                <SoftTag>{coin.symbol}</SoftTag>
              </Flex>
              <Paragraph textColor="grey">{story.tagline}</Paragraph>
            </Block>
            <Flex alignItems="center" flexWrap="wrap" gap="3">
              <LiveToggle />
              <Button
                as={Link}
                to={`/app/trade/${coin.symbol}`}
                color="primary"
              >
                <Span>Trade {coin.symbol}</Span>
                <Icon name="arrow-right" />
              </Button>
            </Flex>
          </Flex>
          <Columns isDesktop>
            <Column sizeDesktop="7" sizeWidescreen="8">
              <Price coin={coin} />
            </Column>
            <Column sizeDesktop="5" sizeWidescreen="4">
              <Ticket coin={coin} />
              <Box mt="5">
                <Flex gap="4" alignItems="flex-start">
                  <IconTile name="coins" />
                  <Block mb="0">
                    <Strong>Make it your cashback coin</Strong>
                    <Paragraph textSize="6">
                      The card pays 2% of every purchase back in {coin.name}, or
                      in any coin here.
                    </Paragraph>
                    <Link to="/#card">See the card</Link>
                  </Block>
                </Flex>
              </Box>
            </Column>
          </Columns>
        </Container>
      </Section>

      <Band tone="muted" aria-labelledby="story-title">
        <Columns isDesktop gap="6">
          <Column sizeDesktop="6">
            <SectionHead
              id="story-title"
              align="left"
              eyebrow="The story"
              title={`What ${coin.name} is for`}
            />
            {story.tale.map(paragraph => (
              <Paragraph key={paragraph} mb="4">
                {paragraph}
              </Paragraph>
            ))}
            <Paragraph mb="5">
              No such place, and no such coin. Its price comes from a number we
              picked, so it moves the same way for everyone who opens this demo.
            </Paragraph>
            <Grid isFixed fixedCols={2} gap={4}>
              <Cell>
                <Figure label="First listed here" value={story.listed} />
              </Cell>
              <Cell>
                <Figure label="New coins from" value={story.minted} />
              </Cell>
              <Cell>
                <Figure
                  label="In circulation"
                  value={`${story.circulating} ${coin.symbol}`}
                />
              </Cell>
              <Cell>
                <Figure
                  label="Most there can be"
                  value={`${story.most} ${coin.symbol}`}
                />
              </Cell>
            </Grid>
          </Column>
          <Column sizeDesktop="6">
            <MonthByMonth coin={coin} />
          </Column>
        </Columns>
      </Band>

      <Band aria-labelledby="more-title">
        <Flex
          alignItems="baseline"
          justifyContent="space-between"
          flexWrap="wrap"
          gap="3"
          mb="5"
        >
          <Title as="h2" id="more-title" textSize="3" mb="0">
            More invented coins
          </Title>
          <Link to="/#markets">All markets</Link>
        </Flex>
        <Columns isDesktop>
          {others(coin).map(other => (
            <Column key={other.symbol}>
              <CoinCard coin={other} />
            </Column>
          ))}
        </Columns>
      </Band>
    </Block>
  );
}

/** The three coins after this one in the list, starting over at its end. */
const others = (coin: Coin) => {
  const at = COINS.indexOf(coin);
  return [1, 2, 3].map(step => COINS[(at + step) % COINS.length]);
};

const RANGES = [
  // The day the figures under the chart cover.
  { id: '1D', label: '1D', note: 'The last 24 hours', ...DAY },
  { id: '1W', label: '1W', note: 'The last week', count: 84, minutes: 120 },
  { id: '1M', label: '1M', note: 'The last month', count: 30, minutes: 1440 },
  {
    id: '3M',
    label: '3M',
    note: 'The last three months',
    count: 90,
    minutes: 1440,
  },
  { id: '1Y', label: '1Y', note: 'The last year', count: 365, minutes: 1440 },
];

function Price({ coin }: { coin: Coin }) {
  const [rangeId, setRangeId] = useState('3M');
  const range = RANGES.find(({ id }) => id === rangeId) ?? RANGES[0];
  const points = useDatedCandles(coin, range);
  const quote = useQuote(coin);
  const dollars = (price: number) => `$${formatPrice(coin, price)}`;
  return (
    <PriceHistory
      label={`${coin.name} price in Demo Dollars`}
      note={`${range.note}, in Demo Dollars`}
      type="line"
      points={points}
      ranges={RANGES}
      range={rangeId}
      onRange={setRangeId}
      // The axis has room for a price of four figures without its sign.
      formatPrice={price => formatPrice(coin, price)}
      figure
      height={340}
    >
      {/* Three across, fewer where a price of four figures wouldn't fit. */}
      <Grid
        gap={4}
        mt="5"
        style={{
          gridTemplateColumns:
            'repeat(auto-fit, minmax(max(7.5rem, 30%), 1fr))',
        }}
      >
        <Cell>
          <Figure label="Today" value={<Change value={quote.change} />} />
        </Cell>
        <Cell>
          <Figure label="24h high" value={dollars(quote.high)} />
        </Cell>
        <Cell>
          <Figure label="24h low" value={dollars(quote.low)} />
        </Cell>
        <Cell>
          <Figure
            label="24h volume"
            value={`${quote.volume.toLocaleString('en-US')} ${coin.symbol}`}
          />
        </Cell>
        <Cell>
          <Figure label="Market cap" value={coin.cap} />
        </Cell>
        <Cell>
          <Figure label="Trades against" value="Demo Dollars" />
        </Cell>
      </Grid>
    </PriceHistory>
  );
}

/** What an amount buys or sells for. The order itself is placed in the app. */
function Ticket({ coin }: { coin: Coin }) {
  const navigate = useNavigate();
  const session = useSession();
  const { price } = useQuote(coin);
  const [side, setSide] = useState('buy');
  const [amount, setAmount] = useState('100');
  const asked = typedAmount(amount);
  const sum = asked > 0 ? asked : 0;
  const problem = amount && !(asked > 0) ? 'Enter an amount over zero.' : '';
  const bought = buying(sum, price);
  const sold = selling(sum, price);
  const coins = (count: number) =>
    `${count.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${coin.symbol}`;
  return (
    <OrderTicket
      label={`What ${coin.name} costs`}
      side={side}
      onSide={setSide}
      amountLabel={side === 'buy' ? 'You pay' : 'You sell, worth'}
      prefix="$"
      amount={amount}
      onAmount={setAmount}
      problem={problem || undefined}
      quick={['50', '100', '500'].map(value => ({
        label: `$${value}`,
        amount: value,
      }))}
      summary={[
        { label: 'Price', value: `$${formatPrice(coin, price)}` },
        {
          label: `Fee, ${FEE_TEXT}`,
          value: money(side === 'buy' ? bought.fee : sold.fee),
        },
        ...(side === 'sell'
          ? [{ label: 'Coins sold', value: coins(sold.coins) }]
          : []),
        {
          label: 'You get',
          value: side === 'buy' ? coins(bought.coins) : money(sold.left),
          strong: true,
        },
      ]}
      submit={session ? `Trade ${coin.symbol}` : 'Sign in to trade'}
      onSubmit={async () => {
        await navigate(`/app/trade/${coin.symbol}`);
      }}
      notice="The coin is invented, and nothing is bought here."
    />
  );
}

/** How far each month took the price, from its first day to its last. */
function MonthByMonth({ coin }: { coin: Coin }) {
  const days = candles(coin, { count: 366, minutes: 1440 });
  const months = lastMonths().map(({ name: month, first, last }) => {
    // Counted back from today, which the last candle is.
    const inIt = days.slice(
      Math.max(0, days.length - 1 - first),
      days.length - last
    );
    const move = inIt[inIt.length - 1].close / inIt[0].open - 1;
    const percent = Math.round(move * 1000) / 10;
    // A series for each way, so the legend and the table name them.
    return percent < 0
      ? { month, up: null, down: percent }
      : { month, up: percent, down: null };
  });
  return (
    <ChartPanel
      icon="chart-column"
      title="Month by month"
      note="How far each of the last twelve moved, first price to last"
      level="h3"
    >
      <BarChart
        label={`${coin.name}, how far each month moved, in percent`}
        data={months}
        dataKey="month"
        series={[
          { name: 'up', label: 'Rose', color: 'success', stackId: 'move' },
          { name: 'down', label: 'Fell', color: 'danger', stackId: 'move' },
        ]}
        grid="horizontal"
        unit="%"
        referenceLines={[{ y: 0 }]}
        xAxisProps={{ minTickGap: 4 }}
        height={320}
      />
    </ChartPanel>
  );
}

const WEEK = { count: 28, minutes: 360 };

function CoinCard({ coin }: { coin: Coin }) {
  const quote = useQuote(coin);
  const values = useCandles(coin, WEEK).map(({ close }) => close);
  return (
    <Box>
      <Flex justifyContent="space-between" alignItems="flex-start" gap="3">
        <Link to={`/coins/${coin.symbol}`}>
          <CoinName coin={coin} />
        </Link>
        <Change value={quote.change} />
      </Flex>
      <Paragraph
        textSize="4"
        textWeight="semibold"
        my="2"
        style={{ fontVariantNumeric: 'tabular-nums' }}
      >
        ${formatPrice(coin, quote.price)}
      </Paragraph>
      <Sparkline
        label={`${coin.name}, the last seven days`}
        values={values}
        color={values[values.length - 1] >= values[0] ? 'success' : 'danger'}
      />
    </Box>
  );
}
