import { Link, useLoaderData } from 'react-router';
import {
  Block,
  Button,
  Column,
  Columns,
  Icon,
  Paragraph,
  Span,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { AreaChart, PieChart, type ChartSlice } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { PageHeader, dollars, money } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { Change, candlesAt, formatPrice, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { brokerApi } from '../api';
import { buyingPower } from '../data/seed';
import { StockName } from '../composites/StockName';
import { StocksTable } from '../composites/StocksTable';
import { onMarketDays } from '../data/days';
import { LISTED, stockOf, writeShares } from '../data/stocks';

export async function portfolioLoader() {
  return brokerApi.account();
}

// One for each listing. The theme makes `link` the same green as `primary`.
const COLORS = [
  'primary',
  'info',
  'warning',
  'success',
  'danger',
  'info-40',
  'grey',
  'danger-80',
  'warning-40',
  'info-80',
  'success-80',
  'danger-30',
];
const SEASON = { count: 66, minutes: 1440 };
const cents = (value: number) => Math.round(value * 100) / 100;

/** What the customer holds, at the clock's prices. */
export function Portfolio() {
  const account = useLoaderData<typeof portfolioLoader>();
  const { tick } = useLive();
  const held = LISTED.flatMap((stock, at) => {
    const holding = account.holdings[stock.symbol];
    if (!holding) return [];
    const quote = quoteAt(stock, tick);
    const worth = holding.shares * quote.price;
    return [
      {
        stock,
        quote,
        ...holding,
        worth,
        gain: ((worth - holding.cost) / holding.cost) * 100,
        color: COLORS[at],
        days: onMarketDays(candlesAt(stock, tick, SEASON)),
      },
    ];
  });
  const invested = held.reduce((sum, { worth }) => sum + worth, 0);
  const opened = held.reduce(
    (sum, { shares, quote }) => sum + shares * quote.open,
    0
  );
  const slices: ChartSlice[] = held.map(({ stock, worth, color }) => ({
    name: stock.symbol,
    value: cents(worth),
    color,
  }));
  const season = (held[0]?.days ?? []).map(({ time }, day) => ({
    time,
    worth: cents(
      held.reduce((sum, { shares, days }) => sum + shares * days[day].close, 0)
    ),
  }));
  const [watching] = account.lists;
  const aside = account.cash - buyingPower(account);
  return (
    <>
      <PageHeader
        title="Portfolio"
        description="What the demo account holds, at prices that move."
        actions={
          <Button as={Link} to="/app/stocks" color="primary">
            <Icon name="chart-line" />
            <Span>See the stocks</Span>
          </Button>
        }
      />
      <Columns>
        <Column sizeDesktop="8">
          <ChartPanel
            icon="chart-area"
            title="Shares"
            note="What today's shares were worth on each of the last 66 trading days"
            style={{ height: '100%' }}
          >
            <Title as="p" size="3" mb="1">
              {money(invested)}
            </Title>
            <Paragraph mb="4">
              <Change
                value={opened ? ((invested - opened) / opened) * 100 : 0}
                suffix="today"
              />
              <Span textColor="grey">
                {' '}
                · {money(buyingPower(account))} to invest
                {aside > 0 && `, ${money(aside)} set aside for waiting orders`}
              </Span>
            </Paragraph>
            {season.length > 0 && (
              <AreaChart
                label="What today's shares were worth, day by day"
                data={season}
                dataKey="time"
                series={[{ name: 'worth', label: 'Shares', color: 'primary' }]}
                height={260}
                grid="horizontal"
                hasGradient
                hasDots={false}
                hasLegend={false}
                valueFormatter={value => dollars(value)}
                yAxisProps={{ domain: ['auto', 'auto'], width: 64 }}
                xAxisProps={{ minTickGap: 40 }}
              />
            )}
          </ChartPanel>
        </Column>
        <Column sizeDesktop="4">
          <ChartPanel
            icon="chart-pie"
            title="How it's split"
            note="By what the shares are worth"
            style={{ height: '100%' }}
          >
            {slices.length ? (
              <PieChart
                isDonut
                hasLegend
                label="The shares by company"
                data={slices}
                valueFormatter={value => money(value)}
                height={300}
              />
            ) : (
              <Paragraph textColor="grey">No shares yet.</Paragraph>
            )}
          </ChartPanel>
        </Column>
      </Columns>
      <SectionBox icon="seedling" title="Holdings" flush pb="4" mb="5">
        {held.length ? (
          <Table isResponsive isFullwidth aria-label="Holdings" mb="0">
            <Thead>
              <Tr>
                <Th scope="col">Stock</Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Shares
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Price
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Cost
                </Th>
                <Th scope="col" textAlign="right">
                  Worth
                </Th>
                <Th scope="col" textAlign="right" displayMobile="none">
                  Since bought
                </Th>
              </Tr>
            </Thead>
            <Tbody>
              {held.map(({ stock, quote, shares, cost, worth, gain }) => (
                <Tr key={stock.symbol}>
                  <Th scope="row">
                    <Link to={`/app/stocks/${stock.symbol}`}>
                      <StockName stock={stock} />
                    </Link>
                  </Th>
                  <Td textAlign="right" isVcentered displayMobile="none">
                    {writeShares(shares)}
                  </Td>
                  <Td textAlign="right" isVcentered displayMobile="none">
                    ${formatPrice(stock, quote.price)}
                  </Td>
                  <Td textAlign="right" isVcentered displayMobile="none">
                    {money(cost)}
                  </Td>
                  <Td textAlign="right" isVcentered textWeight="semibold">
                    {money(worth)}
                    <Block mb="0" displayTablet="none" textWeight="normal">
                      <Change value={gain} />
                      <Paragraph textSize="7" textColor="grey">
                        {writeShares(shares)} shares
                      </Paragraph>
                    </Block>
                  </Td>
                  <Td textAlign="right" isVcentered displayMobile="none">
                    <Change value={gain} />
                  </Td>
                </Tr>
              ))}
            </Tbody>
          </Table>
        ) : (
          <Paragraph px="5" textColor="grey">
            No shares yet. Buy some on a stock&apos;s page.
          </Paragraph>
        )}
      </SectionBox>
      <StocksTable
        title={watching.name}
        icon="star"
        label={watching.name}
        stocks={watching.symbols.flatMap(symbol => stockOf(symbol) ?? [])}
        empty="Nothing in this list yet. Watch a stock from its page."
      />
      <Button as={Link} to="/app/watchlists" mt="4">
        <Icon name="star" />
        <Span>All your watchlists</Span>
      </Button>
    </>
  );
}
