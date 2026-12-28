import { Link, useLoaderData } from 'react-router';
import {
  Block,
  Box,
  Button,
  Buttons,
  Cell,
  Column,
  Columns,
  Divider,
  Grid,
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
import { PieChart } from '@allxsmith/bestax-charts';
import { ChartPanel, Sparkline } from '../blocks/chart-panel';
import { Figure, PageHeader, money } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { Change, candlesAt, quoteAt } from '../blocks/market-data';
import { SectionBox } from '../blocks/section-box';
import { exchangeApi } from '../api';
import { CoinName } from '../composites/CoinMark';
import { COINS, DOLLAR, writeCoins, type Coin } from '../data/coins';
import { freeCash, freeCoins } from '../data/funds';
import { DDLR } from '../data/moves';

export async function walletsLoader() {
  return exchangeApi.account();
}

const WEEK = { count: 28, minutes: 360 };
const COLORS = ['primary', 'info', 'success', 'warning', 'danger', 'grey'];

interface Wallet {
  coin: Coin | typeof DOLLAR;
  amount: number;
  held: number;
  worth: number;
  change?: number;
  week?: number[];
  color: string;
}

/** Every coin and the demo dollars: what's there, and what orders hold. */
export function Wallets() {
  const account = useLoaderData<typeof walletsLoader>();
  const { tick } = useLive();
  const cashFree = freeCash(account);
  const wallets: Wallet[] = [
    {
      coin: DOLLAR,
      amount: account.cash,
      held: account.cash - cashFree,
      worth: account.cash,
      color: 'link-light',
    },
    ...COINS.map((coin, at) => {
      const quote = quoteAt(coin, tick);
      const amount = account.coins[coin.symbol] ?? 0;
      return {
        coin,
        amount,
        held: amount - freeCoins(account, coin.symbol),
        worth: amount * quote.price,
        change: quote.change,
        week: candlesAt(coin, tick, WEEK).map(({ close }) => close),
        color: COLORS[at],
      };
    }),
  ];
  const inUse = wallets.filter(({ amount }) => amount > 0);
  const total = wallets.reduce((sum, { worth }) => sum + worth, 0);
  const held = wallets.reduce(
    (sum, { worth, amount, held: part }) =>
      sum + (amount > 0 ? (worth * part) / amount : 0),
    0
  );
  return (
    <>
      <PageHeader
        title="Wallets"
        description="Every coin you hold, and your demo dollars."
        actions={
          <Buttons mb="0">
            <Button as={Link} to="/app/withdraw">
              <Icon name="arrow-up" />
              <Span>Withdraw</Span>
            </Button>
            <Button as={Link} to="/app/deposit" color="primary">
              <Icon name="arrow-down" />
              <Span>Deposit</Span>
            </Button>
          </Buttons>
        }
      />
      <Columns isDesktop>
        <Column sizeDesktop="7">
          <Box p="5" style={{ height: '100%' }}>
            <Figure
              label="Everything, at today's prices"
              value={money(total)}
              size="3"
            />
            <Divider my="4" />
            {/* Two across, or one where a long figure wouldn't fit. */}
            <Grid
              gap={4}
              style={{
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(max(7.5rem, 40%), 1fr))',
              }}
            >
              <Cell>
                <Figure label="Demo dollars" value={money(account.cash)} />
              </Cell>
              <Cell>
                <Figure label="In coins" value={money(total - account.cash)} />
              </Cell>
              <Cell>
                <Figure label="Held by open orders" value={money(held)} />
              </Cell>
              <Cell>
                <Figure label="Free to move" value={money(total - held)} />
              </Cell>
            </Grid>
          </Box>
        </Column>
        <Column>
          <ChartPanel
            icon="chart-pie"
            title="How it's split"
            note={`${inUse.length} ${inUse.length === 1 ? 'wallet' : 'wallets'} in use, by worth`}
            style={{ height: '100%' }}
          >
            <PieChart
              isDonut
              hasLegend
              label="Each wallet's share, by worth"
              data={inUse.map(({ coin, worth, color }) => ({
                name: coin.name,
                value: Math.round(worth * 100) / 100,
                color: color as 'primary',
              }))}
              valueFormatter={value => money(value)}
              height={230}
            />
          </ChartPanel>
        </Column>
      </Columns>
      <SectionBox icon="wallet" title="Your wallets" flush pb="4">
        <Table isResponsive isFullwidth aria-label="Your wallets" mb="0">
          <Thead>
            <Tr>
              <Th scope="col">Coin</Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                You have
              </Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                Held by orders
              </Th>
              <Th scope="col" textAlign="right">
                Worth
              </Th>
              <Th scope="col" textAlign="right" displayMobile="none">
                Today
              </Th>
              <Th scope="col" displayTouch="none" displayDesktopOnly="none">
                Last 7 days
              </Th>
              <Th scope="col" displayMobile="none">
                <Span visibility="sr-only">Move it</Span>
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {wallets.map(wallet => (
              <Row key={wallet.coin.symbol} {...wallet} />
            ))}
          </Tbody>
        </Table>
      </SectionBox>
    </>
  );
}

function Row({ coin, amount, held, worth, change, week }: Wallet) {
  const isCash = coin.symbol === DDLR;
  const write = (count: number) =>
    isCash
      ? count.toLocaleString('en-US', { maximumFractionDigits: 2 })
      : writeCoins(count);
  const heldText = held > 0 ? write(held) : 'None';
  const buttons = (
    <Buttons mb="0">
      {[
        ['Deposit', 'deposit'],
        ['Withdraw', 'withdraw'],
      ].map(([word, page]) => (
        <Button
          key={page}
          as={Link}
          to={`/app/${page}${isCash ? '?of=dollars' : `?coin=${coin.symbol}`}`}
          size="small"
          aria-label={`${word} ${coin.name}`}
        >
          {word}
        </Button>
      ))}
    </Buttons>
  );
  return (
    <Tr>
      <Th scope="row">
        <CoinName coin={coin} />
        {/* What the columns a phone has no room for say. */}
        <Block mb="0" mt="2" displayTablet="none">
          {held > 0 && (
            <Paragraph textSize="7" textWeight="normal" mb="2">
              {heldText} held by orders
            </Paragraph>
          )}
          {buttons}
        </Block>
      </Th>
      <Td textAlign="right" isVcentered displayMobile="none">
        {write(amount)}
      </Td>
      <Td textAlign="right" isVcentered displayMobile="none">
        {heldText}
      </Td>
      <Td textAlign="right" isVcentered textWeight="semibold" pl="0">
        {money(worth)}
        <Block mb="0" displayTablet="none" textWeight="normal">
          {change !== undefined && <Change value={change} />}
          <Paragraph textSize="7">
            {write(amount)} {coin.symbol}
          </Paragraph>
        </Block>
      </Td>
      <Td textAlign="right" isVcentered displayMobile="none">
        {change === undefined ? 'Never moves' : <Change value={change} />}
      </Td>
      <Td isVcentered displayTouch="none" displayDesktopOnly="none">
        {week && (
          <Block mb="0" style={{ width: '7rem' }}>
            <Sparkline
              label={`${coin.name}, the last seven days`}
              values={week}
              height={32}
              color={week[week.length - 1] >= week[0] ? 'success' : 'danger'}
            />
          </Block>
        )}
      </Td>
      <Td isVcentered displayMobile="none" style={{ whiteSpace: 'nowrap' }}>
        {buttons}
      </Td>
    </Tr>
  );
}
