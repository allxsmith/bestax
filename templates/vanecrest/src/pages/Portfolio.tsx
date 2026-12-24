import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Block,
  Box,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Grid,
  Icon,
  Input,
  Paragraph,
  RingProgress,
  Section,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Table,
  Tabs,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { AreaChart } from '@allxsmith/bestax-charts';
import { marketApi } from '../api.ts';
import { useAccount, useSummary } from '../account.ts';
import { Sparkline } from '../blocks/chart-panel';
import { saveFile } from '../blocks/file-save';
import { Callout, PageHeader, useChange } from '../blocks/fintech-kit';
import { KpiTile } from '../blocks/kpi-tile';
import { SectionBox } from '../blocks/section-box';
import { MarketLink } from '../composites/MarketCard.tsx';
import { count, percent, play, price, sideName } from '../composites/format.ts';
import { Gain, SideTag, TopicTile, marketPath } from '../composites/marks.tsx';
import { StartOver } from '../composites/StartOver.tsx';
import { useNextFocus } from '../composites/useNextFocus.ts';
import { useSay } from '../composites/useSay.tsx';
import {
  START,
  byTopic,
  totalAgo,
  type Account,
  type Entry,
  type Position,
  type Summary,
} from '../data/account.ts';
import { shortDate } from '../data/dates.ts';
import {
  TOPICS,
  TOPIC_IDS,
  marketOf,
  outcomeName,
  type Market,
} from '../data/markets.ts';

export function Portfolio() {
  const account = useAccount();
  const sums = useSummary();
  // The page is behind the sign-in, so there is always an account.
  if (!account || !sums) return null;
  return <Held account={account} sums={sums} />;
}

/** The value at the end of each day, and now, in dollars. */
function useValues(account: Account, total: number, days: number) {
  const past = useMemo(
    () =>
      Array.from({ length: Math.min(days, account.joined) }, (_, k) => {
        const ago = Math.min(days, account.joined) - k;
        return { day: shortDate(-ago), value: totalAgo(account, ago) / 100 };
      }),
    [account, days]
  );
  const rows = past.length ? past : [{ day: 'Opened', value: START / 100 }];
  return [...rows, { day: 'Now', value: total / 100 }];
}

function Held({ account, sums }: { account: Account; sums: Summary }) {
  const { total, cash, setAside, inPositions, positions } = sums;
  const traded = account.entries.length > 0;
  const yesterday = account.joined ? totalAgo(account, 1) : START;
  const today = total - yesterday;
  const all = total - START;
  const values = useValues(account, total, Infinity).map(({ value }) => value);
  const topics = new Set(positions.map(({ market }) => market.topic)).size;
  const { busy, error, run } = useChange();
  const [say, said] = useSay();
  const [asking, setAsking] = useState(false);
  const startOver = async () => {
    if (await run(() => marketApi.reset(true))) {
      say('Started over. Your play balance is $1,000.00.');
    }
  };

  return (
    <Section py="5">
      <Container>
        {said}
        <PageHeader
          title={
            <Span id={TITLE_ID} tabIndex={-1}>
              Portfolio
            </Span>
          }
          description="What you hold, what it's worth now, and what you've won. All of it is play money."
          actions={
            <>
              <Button isLoading={busy} onClick={() => setAsking(true)}>
                <Icon name="rotate-left" />
                <Span>Start over with $1,000</Span>
              </Button>
              {traded && (
                <Button onClick={() => exportCsv(account)}>
                  <Icon name="download" />
                  <Span>Export CSV</Span>
                </Button>
              )}
            </>
          }
        />
        <StartOver
          asking={asking}
          onClose={() => setAsking(false)}
          onStart={() => void startOver()}
        />
        {error && (
          <Callout
            color="danger"
            icon="circle-exclamation"
            title={error}
            role="alert"
          />
        )}
        <Grid isFixed fixedCols={2} fixedColsDesktop={4} gap={2} mb="5">
          <KpiTile
            icon="wallet"
            label="Portfolio value"
            value={play(total)}
            description={traded ? `${play(today, true)} today` : 'Your start'}
          >
            {traded && (
              <Sparkline label="The value since you joined" values={values} />
            )}
          </KpiTile>
          <KpiTile
            icon="coins"
            label="Play cash"
            value={play(cash)}
            description={
              setAside ? `and ${play(setAside)} set aside` : 'Ready to trade'
            }
          />
          <KpiTile
            icon="layer-group"
            label="In positions"
            value={play(inPositions)}
            description={
              positions.length
                ? `${positions.length} open in ${topics} ${topics === 1 ? 'topic' : 'topics'}`
                : 'Nothing open yet'
            }
          />
          <KpiTile
            icon="arrow-trend-up"
            label="All-time return"
            value={<Gain value={all}>{play(all, true)}</Gain>}
            description={
              traded
                ? `${percent(all / START)} since ${account.joined ? shortDate(-account.joined) : 'today'}`
                : 'Since you joined today'
            }
          />
        </Grid>
        <Claim sums={sums} say={say} />
        <Columns mb="3">
          <Column sizeDesktop="8">
            <Value account={account} total={total} traded={traded} />
          </Column>
          <Column sizeDesktop="4">
            <Allocation positions={positions} total={inPositions} />
          </Column>
        </Columns>
        <Lists account={account} positions={positions} say={say} />
      </Container>
    </Section>
  );
}

/** Where the focus goes once the winnings are claimed. */
const TITLE_ID = 'portfolio-title';
/** And once the last open order is canceled. */
const ORDERS_TAB_ID = 'open-orders';

/** Says what a change did, from a region the change doesn't take away. */
type Say = (text: string) => void;

/** What resolved the person's way and hasn't been claimed. */
function Claim({ sums, say }: { sums: Summary; say: Say }) {
  const { busy, error, run } = useChange();
  const focusNext = useNextFocus();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const claim = async () => {
    let cents = 0;
    focusNext(() =>
      buttonRef.current ? undefined : document.getElementById(TITLE_ID)
    );
    const done = await run(async () => {
      ({ cents } = await marketApi.claim());
    });
    // Another tab may have claimed it first.
    if (done)
      say(
        cents
          ? `Claimed ${play(cents)}. It went to your play cash.`
          : 'That was claimed already.'
      );
  };
  const won = sums.settled.filter(({ value }) => value > 0);
  if (!won.length) return null;
  return (
    <Callout
      color="success"
      icon="trophy"
      title={
        won.length === 1
          ? 'A market resolved your way'
          : `${won.length} markets resolved your way`
      }
      action={
        <Button
          ref={buttonRef}
          color="primary"
          isLoading={busy}
          onClick={() => void claim()}
        >
          <Icon name="coins" />
          <Span>Claim {play(sums.toClaim)}</Span>
        </Button>
      }
    >
      {won.map(({ key, market }) => (
        <Paragraph key={key}>
          <Strong textColor="inherit">
            <MarketLink market={market} />
          </Strong>{' '}
          {market.found}
        </Paragraph>
      ))}
      {error && <Paragraph role="alert">{error}</Paragraph>}
    </Callout>
  );
}

const RANGES = [
  { id: '1W', days: 7 },
  { id: 'All', days: Infinity },
];

function Value({
  account,
  total,
  traded,
}: {
  account: Account;
  total: number;
  traded: boolean;
}) {
  const [range, setRange] = useState('All');
  const { days } = RANGES.find(({ id }) => id === range) ?? RANGES[1];
  const rows = useValues(account, total, days);
  const values = rows.map(({ value }) => value);
  // The axis is the hundreds round the values, so a small move can be seen.
  const low = Math.floor((Math.min(...values) - 20) / 100) * 100;
  const high = Math.ceil((Math.max(...values) + 20) / 100) * 100;
  const step = Math.ceil((high - low) / 500) * 100;
  const ticks = Array.from(
    { length: Math.ceil((high - low) / step) + 1 },
    (_, k) => low + k * step
  );
  return (
    <SectionBox
      icon="chart-area"
      title="Value over time"
      note="Your cash, and what your positions are worth"
      mb="0"
      style={{ height: '100%' }}
      actions={
        traded &&
        account.joined > 7 && (
          <SegmentedControl
            aria-label="Range"
            size="small"
            value={range}
            onChange={setRange}
          >
            {RANGES.map(({ id }) => (
              <SegmentedControl.Segment key={id} value={id}>
                {id}
              </SegmentedControl.Segment>
            ))}
          </SegmentedControl>
        )
      }
    >
      {traded ? (
        <AreaChart
          label="The value of your portfolio over time"
          data={rows}
          dataKey="day"
          series={[{ name: 'value', label: 'Value', color: 'primary' }]}
          height={330}
          hasDots={false}
          grid="horizontal"
          valueFormatter={value => play(Number(value) * 100)}
          xAxisProps={{ minTickGap: 48 }}
          yAxisProps={{
            orientation: 'right',
            domain: [low, ticks[ticks.length - 1]],
            ticks,
            width: 64,
            tickFormatter: value => `$${Number(value).toLocaleString('en-US')}`,
          }}
        />
      ) : (
        <EmptyState
          icon="chart-area"
          title="Nothing to chart yet"
          description="Your value shows here after your first trade."
          titleAs="h3"
          size="small"
          py="6"
        />
      )}
    </SectionBox>
  );
}

function Allocation({
  positions,
  total,
}: {
  positions: Position[];
  total: number;
}) {
  const parts = byTopic(positions);
  // Neighbors in the ring get colors of their own: a topic's tile may share one.
  const colors = [
    'link',
    'warning',
    'primary',
    'danger',
    'info',
    'success',
    'dark',
  ] as const;
  return (
    <SectionBox
      icon="chart-pie"
      title="Where it sits"
      note="Value in positions, by topic"
      mb="0"
      style={{ height: '100%' }}
    >
      {parts.length ? (
        <>
          <Flex justifyContent="center" mb="4">
            <RingProgress
              size="large"
              label="Value in positions, by topic"
              max={total}
              sections={parts.map(({ topic, cents }, k) => ({
                value: cents,
                color: colors[k],
                label: TOPICS[topic].label,
              }))}
            >
              <Strong textSize="6">{play(total)}</Strong>
            </RingProgress>
          </Flex>
          <Flex as="ul" role="list" flexDirection="column" gap="0.5">
            {parts.map(({ topic, cents }, k) => (
              <li key={topic}>
                <Flex justifyContent="space-between">
                  <Span>
                    <Icon
                      name="square"
                      size="small"
                      textColor={colors[k]}
                      mr="2"
                    />
                    {TOPICS[topic].label}
                  </Span>
                  <Strong>{((cents / total) * 100).toFixed(1)}%</Strong>
                </Flex>
              </li>
            ))}
          </Flex>
        </>
      ) : (
        <EmptyState
          icon="chart-pie"
          title="No positions"
          titleAs="h3"
          size="small"
          py="6"
        />
      )}
    </SectionBox>
  );
}

/** The market, and which side of which answer, in a table's first cell. */
function Which({
  market,
  outcome,
  side,
}: {
  market: Market;
  outcome: string;
  side: 'yes' | 'no';
}) {
  const name = outcomeName(market, outcome);
  return (
    <Flex gap="1.5" alignItems="flex-start">
      <Block mb="0" displayMobile="none">
        <TopicTile market={market} />
      </Block>
      <Block mb="0">
        <Span display="block" mb="1" textWeight="medium">
          <MarketLink market={market} />
        </Span>
        <SideTag side={side} />{' '}
        {name && (
          <Span textSize="7" textColor="grey">
            {name}
          </Span>
        )}
      </Block>
    </Flex>
  );
}

const Figure = ({ children }: { children: ReactNode }) => (
  <Td
    textAlign="right"
    isVcentered
    style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
  >
    {children}
  </Td>
);

function Lists({
  account,
  positions,
  say,
}: {
  account: Account;
  positions: Position[];
  say: Say;
}) {
  const [words, setWords] = useState('');
  const [topic, setTopic] = useState('');
  // Out here, since canceling the last order takes the list away.
  const focusNext = useNextFocus();
  const fits = (market: Market) =>
    (!topic || market.topic === topic) &&
    market.title.toLowerCase().includes(words.trim().toLowerCase());
  const { entries, orders } = account;
  const none = (
    <EmptyState
      icon="magnifying-glass"
      title="Nothing matches that filter"
      titleAs="h3"
      size="small"
      py="6"
    >
      <Button
        size="small"
        onClick={() => {
          setWords('');
          setTopic('');
        }}
      >
        Clear the filter
      </Button>
    </EmptyState>
  );
  const heldRows = positions.filter(({ market }) => fits(market));
  const orderRows = orders.filter(({ market }) => fits(marketOf(market)!));
  const pastRows = entries
    .filter(({ market }) => fits(marketOf(market)!))
    .reverse();

  return (
    <Box p="0">
      {(entries.length > 0 || orders.length > 0) && (
        <Flex gap="1.5" flexWrap="wrap" px="4" pt="4">
          <Block mb="0" flexGrow="1">
            <Input
              type="search"
              aria-label="Filter by market"
              placeholder="Filter by market"
              iconLeftName="magnifying-glass"
              value={words}
              onChange={event => setWords(event.target.value)}
            />
          </Block>
          <Select
            aria-label="Topic"
            value={topic}
            onChange={event => setTopic(event.target.value)}
          >
            <option value="">All topics</option>
            {TOPIC_IDS.map(id => (
              <option key={id} value={id}>
                {TOPICS[id].label}
              </option>
            ))}
          </Select>
        </Flex>
      )}
      <Tabs mb="0">
        <Tabs.List>
          <Tabs.Tab index={0}>
            Positions
            <Span ml="1" textSize="7">
              {positions.length}
            </Span>
          </Tabs.Tab>
          <Tabs.Tab index={1} id={ORDERS_TAB_ID}>
            Open orders
            <Span ml="1" textSize="7">
              {orders.length}
            </Span>
          </Tabs.Tab>
          <Tabs.Tab index={2}>History</Tabs.Tab>
        </Tabs.List>
        <Tabs.Content>
          <Tabs.Content.Item index={0}>
            {!positions.length ? (
              <EmptyState
                icon="seedling"
                color="success"
                title="No positions yet"
                titleAs="h2"
                description="Pick a market and buy Yes or No. You start with $1,000.00 of play money, and starting over puts it back."
                py="6"
              >
                <Button as={RouterLink} to="/" color="primary">
                  Browse markets
                </Button>
                <Button as={RouterLink} to="/how-it-works">
                  How it works
                </Button>
              </EmptyState>
            ) : heldRows.length ? (
              <Positions rows={heldRows} />
            ) : (
              none
            )}
          </Tabs.Content.Item>
          <Tabs.Content.Item index={1}>
            {!orders.length ? (
              <EmptyState
                icon="hourglass-half"
                title="No open orders"
                titleAs="h2"
                description="A limit order waits here until its price comes."
                py="6"
              />
            ) : orderRows.length ? (
              <Orders rows={orderRows} say={say} focusNext={focusNext} />
            ) : (
              none
            )}
          </Tabs.Content.Item>
          <Tabs.Content.Item index={2}>
            {!entries.length ? (
              <EmptyState
                icon="clock-rotate-left"
                title="No trades yet"
                titleAs="h2"
                py="6"
              />
            ) : pastRows.length ? (
              <History rows={pastRows} />
            ) : (
              none
            )}
          </Tabs.Content.Item>
        </Tabs.Content>
      </Tabs>
    </Box>
  );
}

/** A phone has room for the market and two figures, so the rest go. */
function Positions({ rows }: { rows: Position[] }) {
  return (
    <Table isFullwidth aria-label="Positions" mb="0">
      <Thead>
        <Tr>
          <Th>Market</Th>
          <Th textAlign="right" displayTouch="none">
            Shares
          </Th>
          <Th textAlign="right" displayTouch="none">
            Average
          </Th>
          <Th textAlign="right" displayMobile="none">
            Now
          </Th>
          <Th textAlign="right">Value</Th>
          <Th displayMobile="none">
            <Span visibility="sr-only">Sell</Span>
          </Th>
        </Tr>
      </Thead>
      <Tbody>
        {rows.map(position => {
          const { key, market, outcome, side, shares, cost, now } = position;
          const { id } = market.outcomes[outcome];
          const to = marketPath(market, { side, outcome: id, action: 'sell' });
          return (
            <Tr key={key}>
              <Td>
                <Which market={market} outcome={id} side={side} />
                <Span
                  display="block"
                  displayDesktop="none"
                  textSize="7"
                  textColor="grey"
                  mt="1"
                >
                  {count(shares)} at {price(cost / shares)}
                </Span>
                <Block mt="2" mb="0" displayTablet="none">
                  <Button as={RouterLink} to={to} size="small">
                    Sell
                  </Button>
                </Block>
              </Td>
              <Td textAlign="right" displayTouch="none" isVcentered>
                {count(shares)}
              </Td>
              <Td textAlign="right" displayTouch="none" isVcentered>
                {price(cost / shares)}
              </Td>
              <Td textAlign="right" displayMobile="none" isVcentered>
                <Strong>{price(now)}</Strong>
              </Td>
              <Figure>
                <Strong display="block">{play(position.value)}</Strong>
                <Gain value={position.gain}>{play(position.gain, true)}</Gain>
                <Span display="block" textSize="7" textColor="grey">
                  {percent(position.gain / cost)}
                </Span>
              </Figure>
              <Td textAlign="right" displayMobile="none" isVcentered>
                <Button as={RouterLink} to={to} size="small">
                  Sell
                </Button>
              </Td>
            </Tr>
          );
        })}
      </Tbody>
    </Table>
  );
}

function Orders({
  rows,
  say,
  focusNext,
}: {
  rows: Account['orders'];
  say: Say;
  focusNext: ReturnType<typeof useNextFocus>;
}) {
  const { busy, error, run } = useChange();
  const [canceling, setCanceling] = useState<string>();
  const cancel = async (id: string, title: string) => {
    if (busy) return;
    setCanceling(id);
    const at = rows.findIndex(order => order.id === id);
    // To the order that takes its place, the one before, or the tab over the
    // empty list.
    focusNext(() => {
      if (document.getElementById(`cancel-${id}`)) return undefined;
      const left = document.querySelectorAll<HTMLElement>(
        'button[id^="cancel-"]'
      );
      return (
        left[Math.min(at, left.length - 1)] ??
        document.getElementById(ORDERS_TAB_ID)
      );
    });
    if (await run(() => marketApi.cancel(id))) {
      say(`Order canceled: ${title}`);
    }
  };
  return (
    <>
      {error && (
        <Paragraph
          role="alert"
          px="4"
          textColor="danger"
          colorShade="on-scheme"
        >
          {error}
        </Paragraph>
      )}
      <Table isFullwidth aria-label="Open orders" mb="0">
        <Thead>
          <Tr>
            <Th>Market</Th>
            <Th textAlign="right" displayMobile="none">
              Shares
            </Th>
            <Th textAlign="right">Waits for</Th>
            <Th textAlign="right" displayMobile="none">
              Set aside
            </Th>
            <Th>
              <Span visibility="sr-only">Cancel</Span>
            </Th>
          </Tr>
        </Thead>
        <Tbody>
          {rows.map(order => {
            const { id, action, side, outcome, limit, shares, cents } = order;
            const market = marketOf(order.market)!;
            const verb = action === 'buy' ? 'Buy' : 'Sell';
            return (
              <Tr key={id}>
                <Td>
                  <Which market={market} outcome={outcome} side={side} />
                </Td>
                <Td textAlign="right" displayMobile="none" isVcentered>
                  {count(shares)}
                </Td>
                <Td textAlign="right" isVcentered>
                  {verb} at {price(limit)} or{' '}
                  {action === 'buy' ? 'less' : 'more'}
                </Td>
                <Td textAlign="right" displayMobile="none" isVcentered>
                  {cents ? play(cents) : `${count(shares)} shares`}
                </Td>
                <Td textAlign="right" isVcentered>
                  <Button
                    size="small"
                    isLoading={busy && canceling === id}
                    // `disabled` would take the focus off it.
                    aria-disabled={busy || undefined}
                    id={`cancel-${id}`}
                    aria-label={`Cancel: ${verb} ${sideName(side)}, ${market.title}`}
                    onClick={() => void cancel(id, market.title)}
                  >
                    Cancel
                  </Button>
                </Td>
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </>
  );
}

const DID = { buy: 'Bought', sell: 'Sold', claim: 'Claimed' } as const;
const when = (day: number) => (day ? shortDate(-day) : 'Today');

function History({ rows }: { rows: Entry[] }) {
  return (
    <Table isFullwidth aria-label="History" mb="0">
      <Thead>
        <Tr>
          <Th>Market</Th>
          <Th displayMobile="none">Day</Th>
          <Th textAlign="right">What</Th>
          <Th textAlign="right">Amount</Th>
        </Tr>
      </Thead>
      <Tbody>
        {rows.map(({ id, kind, market, outcome, side, shares, cents, day }) => (
          <Tr key={id}>
            <Td>
              <Which market={marketOf(market)!} outcome={outcome} side={side} />
              <Span
                display="block"
                displayTablet="none"
                textSize="7"
                textColor="grey"
                mt="1"
              >
                {when(day)}
              </Span>
            </Td>
            <Td displayMobile="none" isVcentered>
              {when(day)}
            </Td>
            <Td textAlign="right" isVcentered>
              {DID[kind]} {count(shares)}{' '}
              {kind !== 'claim' && `at ${price(cents / shares)}`}
            </Td>
            <Figure>
              <Strong>{play(kind === 'buy' ? -cents : cents, true)}</Strong>
            </Figure>
          </Tr>
        ))}
      </Tbody>
    </Table>
  );
}

const quoted = (value: string | number) =>
  `"${String(value).replace(/"/g, '""')}"`;

/** Every entry as a spreadsheet's rows. */
function exportCsv({ entries }: Account) {
  const rows = [
    ['Day', 'What', 'Market', 'Answer', 'Side', 'Shares', 'Play dollars'],
    ...entries.map(({ kind, market, outcome, side, shares, cents, day }) => [
      shortDate(-day),
      DID[kind],
      marketOf(market)!.title,
      outcomeName(marketOf(market)!, outcome) ?? '',
      sideName(side),
      shares,
      ((kind === 'buy' ? -cents : cents) / 100).toFixed(2),
    ]),
  ];
  saveFile(
    'vanecrest-history.csv',
    rows.map(row => row.map(quoted).join(',')).join('\r\n'),
    'text/csv'
  );
}
