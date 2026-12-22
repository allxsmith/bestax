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
  Tr,
} from '@allxsmith/bestax-bulma';
import { PieChart, type ChartSlice } from '@allxsmith/bestax-charts';
import { ChartPanel } from '../blocks/chart-panel';
import { PageHeader, money } from '../blocks/fintech-kit';
import { KpiTile } from '../blocks/kpi-tile';
import { useLive } from '../blocks/live-data';
import { Change, formatPrice, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { CoinName } from '../composites/CoinMark';
import { OrdersTable } from '../composites/OrdersTable';
import { COINS, writeCoins } from '../data/coins';
import { boughtToday, freeCash, spentToday } from '../data/funds';

export async function dashboardLoader() {
  return exchangeApi.account();
}

const CENTS = { style: 'currency', currency: 'USD' } as const;
const COLORS = ['primary', 'info', 'success', 'warning', 'danger', 'grey'];

/** What the customer holds, at the clock's prices. */
export function Dashboard() {
  const account = useLoaderData<typeof dashboardLoader>();
  const { tick } = useLive();
  const coins = COINS.map((coin, at) => {
    const quote = quoteAt(coin, tick);
    const amount = account.coins[coin.symbol] ?? 0;
    return {
      coin,
      quote,
      amount,
      color: COLORS[at],
      worth: amount * quote.price,
    };
  });
  const held = coins.filter(({ amount }) => amount > 0);
  const inCoins = held.reduce((sum, { worth }) => sum + worth, 0);
  // The coins the day began with, at the prices it began at.
  const opened = coins.reduce(
    (sum, { coin, quote, amount }) =>
      sum + (amount - boughtToday(account, coin.symbol)) * quote.open,
    0
  );
  const free = freeCash(account);
  const open = account.orders.filter(({ status }) => status === 'open');
  const slices: ChartSlice[] = [
    ...held.map(({ coin, worth, color }) => ({
      name: coin.symbol,
      value: Math.round(worth * 100) / 100,
      color,
    })),
    {
      name: 'DDLR',
      value: Math.round(account.cash * 100) / 100,
      color: 'link-light',
    },
  ];
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="What the demo account holds, at prices that move."
        actions={
          <Button as={Link} to="/app/trade/BMTH" color="primary">
            <Icon name="right-left" />
            <Span>Trade</Span>
          </Button>
        }
      />
      <Columns isMultiline>
        <Column sizeTablet="half" sizeDesktop="one-quarter">
          <KpiTile
            label="Total balance"
            value={account.cash + inCoins}
            format={CENTS}
            locale="en-US"
            change={inCoins - opened - spentToday(account)}
            changeFormat={CENTS}
            description="today"
            icon="wallet"
            color="primary"
          />
        </Column>
        <Column sizeTablet="half" sizeDesktop="one-quarter">
          <KpiTile
            label="In coins"
            value={inCoins}
            format={CENTS}
            locale="en-US"
            description={`${held.length} of ${COINS.length} coins`}
            icon="coins"
            color="success"
          />
        </Column>
        <Column sizeTablet="half" sizeDesktop="one-quarter">
          <KpiTile
            label="Demo dollars free"
            value={free}
            format={CENTS}
            locale="en-US"
            description={`${money(account.cash - free)} held by open orders`}
            icon="money-bill-1"
            color="info"
          />
        </Column>
        <Column sizeTablet="half" sizeDesktop="one-quarter">
          <KpiTile
            label="Open orders"
            value={open.length}
            locale="en-US"
            description="waiting for their price"
            icon="list-check"
            color="warning"
          />
        </Column>
      </Columns>
      <Columns isMultiline>
        <Column sizeTablet="full" sizeWidescreen="7">
          <SectionBox
            icon="wallet"
            title="Holdings"
            flush
            pb="4"
            style={{ height: '100%' }}
          >
            {held.length ? (
              <Table isResponsive isFullwidth aria-label="Holdings" mb="0">
                <Thead>
                  <Tr>
                    <Th scope="col">Coin</Th>
                    <Th scope="col" textAlign="right" displayMobile="none">
                      Amount
                    </Th>
                    <Th scope="col" textAlign="right" displayMobile="none">
                      Price
                    </Th>
                    <Th scope="col" textAlign="right">
                      Worth
                    </Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {held.map(({ coin, quote, amount, worth }) => (
                    <Tr key={coin.symbol}>
                      <Th scope="row">
                        <Link to={`/app/trade/${coin.symbol}`}>
                          <CoinName coin={coin} />
                        </Link>
                      </Th>
                      <Td textAlign="right" isVcentered displayMobile="none">
                        {writeCoins(amount)}
                      </Td>
                      <Td textAlign="right" isVcentered displayMobile="none">
                        <Paragraph>{formatPrice(coin, quote.price)}</Paragraph>
                        <Change value={quote.change} />
                      </Td>
                      <Td
                        textAlign="right"
                        isVcentered
                        textWeight="semibold"
                        pl="0"
                      >
                        {money(worth)}
                        <Block mb="0" displayTablet="none" textWeight="normal">
                          <Change value={quote.change} />
                          <Paragraph textSize="7" textColor="grey">
                            {writeCoins(amount)} {coin.symbol}
                          </Paragraph>
                        </Block>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            ) : (
              <Paragraph px="5" pb="4" textColor="grey">
                No coins yet. Buy some on the Trade page.
              </Paragraph>
            )}
          </SectionBox>
        </Column>
        <Column sizeTablet="full" sizeWidescreen="5">
          <ChartPanel
            icon="chart-pie"
            title="How it's split"
            note="Coins and demo dollars, by what they're worth"
            style={{ height: '100%' }}
          >
            <PieChart
              isDonut
              hasLegend
              label="The account's balance by coin"
              data={slices}
              valueFormatter={value => money(value)}
              height={300}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <SectionBox
        icon="list-check"
        title="Open orders"
        flush
        pb="4"
        actions={
          <Button as={Link} to="/app/orders" size="small" color="ghost">
            Every order
          </Button>
        }
      >
        <OrdersTable
          label="Open orders"
          orders={open}
          empty="Nothing waiting. A limit order shows here until it fills."
        />
      </SectionBox>
    </>
  );
}
