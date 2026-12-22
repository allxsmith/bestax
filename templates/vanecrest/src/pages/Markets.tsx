import { useMemo, useState, type ReactNode } from 'react';
import { Link as RouterLink, useSearchParams } from 'react-router';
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
  IconButton,
  Input,
  Progress,
  Section,
  SegmentedControl,
  Select,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useAccount, useChances } from '../account.ts';
import { StatusTag } from '../blocks/fintech-kit';
import { useLive } from '../blocks/live-data';
import { SectionBox } from '../blocks/section-box';
import { ChanceChart, firstRange } from '../composites/ChanceChart.tsx';
import {
  LineChance,
  MarketCard,
  MarketLine,
  MarketRow,
} from '../composites/MarketCard.tsx';
import { titleOf, price, sideName, volume } from '../composites/format.ts';
import {
  Fact,
  OUTCOME_COLORS,
  OutcomeTile,
  YesNo,
  marketPath,
} from '../composites/marks.tsx';
import { ago, longDate, until } from '../data/dates.ts';
import { moved } from '../data/engine.ts';
import {
  MARKETS,
  OPEN,
  OVER,
  TOPICS,
  TOPIC_IDS,
  isGroup,
  marketOf,
  outcomeName,
  volumeOf,
  type Market,
  type TopicId,
} from '../data/markets.ts';
import { tradesOf } from '../data/trades.ts';

const FEATURED = [
  'fenwhistle-cup',
  'port-wrenna-snow',
  'lanternfall-best-picture',
  'brindlemoor-library-levy',
].map(id => marketOf(id)!);

/** Four markets in turn, each with its chart. The visitor turns them. */
function Featured() {
  const { tick } = useLive();
  const [at, setAt] = useState(0);
  const market = FEATURED[at];
  const chances = useChances(market);
  const [last] = tradesOf(market, tick);
  const { label, icon, color } = TOPICS[market.topic];
  const turn = (by: number) =>
    setAt((at + by + FEATURED.length) % FEATURED.length);
  const lastName =
    last && outcomeName(market, market.outcomes[last.outcome].id);
  const { source } = market;
  return (
    <Box
      role="region"
      aria-label="Featured market"
      p="0"
      mb="0"
      display="flex"
      flexDirection="column"
      style={{ height: '100%' }}
    >
      <Flex alignItems="center" gap="1.5" px="5" pt="4">
        <StatusTag color={color} icon={icon}>
          {label}
        </StatusTag>
        <Span textColor="grey" textSize="7" flexGrow="1" displayMobile="none">
          {market.place}
        </Span>
        <Span textColor="grey" textSize="7" ml="auto" aria-live="polite">
          {at + 1} of {FEATURED.length}
        </Span>
        <Flex gap="0.5">
          <IconButton
            size="small"
            icon="chevron-left"
            aria-label="Previous featured market"
            onClick={() => turn(-1)}
          />
          <IconButton
            size="small"
            icon="chevron-right"
            aria-label="Next featured market"
            onClick={() => turn(1)}
          />
        </Flex>
      </Flex>
      <Columns px="5" pt="4" pb="4" mb="0" mt="0" mx="0">
        <Column pl="0">
          <Title as="h2" textSize="3" mb="1">
            {titleOf(market)}
          </Title>
          <Span textColor="grey" textSize="7">
            {volume(volumeOf(market))} vol ·{' '}
            {market.traders.toLocaleString('en-US')} traders · closes{' '}
            {longDate(market.closes)}
          </Span>
          <Flex as="ul" role="list" flexDirection="column" gap="1.5" mt="4">
            {market.outcomes.map(({ id, name, short }, k) => (
              <li key={id}>
                <Flex alignItems="center" gap="1.5">
                  {isGroup(market) && <OutcomeTile short={short} at={k} />}
                  <Block mb="0" flexGrow="1">
                    <Flex justifyContent="space-between" mb="1" gap="1">
                      <Span textWeight="medium">
                        {isGroup(market) ? name : 'Chance of Yes'}
                      </Span>
                      <Strong>{chances[k]}%</Strong>
                    </Flex>
                    <Progress
                      value={chances[k]}
                      max={100}
                      size="small"
                      color={OUTCOME_COLORS[k]}
                      mb="0"
                      aria-label={`${name}, the chance`}
                    />
                  </Block>
                  <Block mb="0" displayMobile="none">
                    <YesNo
                      size="small"
                      chance={chances[k]}
                      about={isGroup(market) ? name : market.title}
                      to={side => marketPath(market, { side, outcome: id })}
                    />
                  </Block>
                </Flex>
              </li>
            ))}
          </Flex>
        </Column>
        <Column sizeTablet="half" sizeDesktop="5" pr="0">
          <ChanceChart
            market={market}
            range={firstRange(market)}
            height={380}
          />
        </Column>
      </Columns>
      <Flex
        alignItems="center"
        flexWrap="wrap"
        gap="2.5"
        px="5"
        py="4"
        mt="auto"
        style={{
          background: 'var(--bulma-scheme-main-bis)',
          borderRadius: '0 0 var(--bulma-box-radius) var(--bulma-box-radius)',
        }}
      >
        <Fact label="Resolves by">{source}</Fact>
        {last && (
          <Fact label="Last trade">
            {[lastName, sideName(last.side)].filter(Boolean).join(' ')} at{' '}
            {price(last.price)}, {ago(last.minutes)}
          </Fact>
        )}
        <Button
          as={RouterLink}
          to={marketPath(market)}
          color="primary"
          ml="auto"
        >
          <Span>Open the market</Span>
          <Icon name="arrow-right" />
        </Button>
      </Flex>
    </Box>
  );
}

const biggest = (market: Market, tick: number) =>
  Math.max(...moved(market, tick).map(Math.abs));

function Side() {
  const { tick } = useLive();
  // The ones that moved most, as the day stands every few minutes.
  const slow = Math.floor(tick / 40) * 40;
  const movers = useMemo(
    () =>
      OPEN.filter(market => !isGroup(market))
        .sort((a, b) => biggest(b, slow) - biggest(a, slow))
        .slice(0, 3),
    [slow]
  );
  const closing = [...OPEN].sort((a, b) => a.closes - b.closes).slice(0, 3);
  return (
    <Flex flexDirection="column" gap="2" style={{ height: '100%' }}>
      <SectionBox
        icon="arrow-trend-up"
        title="Big movers"
        note="Since yesterday, in points"
        mb="0"
        flexGrow="1"
      >
        <Flex as="ul" role="list" flexDirection="column">
          {movers.map(market => (
            <MarketLine key={market.id} market={market}>
              <LineChance market={market} withMove />
            </MarketLine>
          ))}
        </Flex>
      </SectionBox>
      <SectionBox
        icon="hourglass-half"
        title="Closing soon"
        mb="0"
        flexGrow="1"
      >
        <Flex as="ul" role="list" flexDirection="column">
          {closing.map(market => (
            <MarketLine key={market.id} market={market}>
              <StatusTag color={market.closes < 1 ? 'danger' : undefined}>
                {until(market.closes)}
              </StatusTag>
            </MarketLine>
          ))}
        </Flex>
      </SectionBox>
    </Flex>
  );
}

const SORTS = {
  trending: 'Trending',
  new: 'New',
  closing: 'Closing soon',
  volume: 'Most traded',
  movers: 'Big movers',
} as const;
type Sort = keyof typeof SORTS;
const isSort = (value: string | null): value is Sort =>
  value !== null && Object.hasOwn(SORTS, value);

const STATUSES = {
  open: 'Open',
  resolved: 'Resolved',
  watched: 'Watched',
} as const;
type Status = keyof typeof STATUSES;
const isStatus = (value: string | null): value is Status =>
  value !== null && Object.hasOwn(STATUSES, value);

const isTopic = (value: string | null): value is TopicId =>
  TOPIC_IDS.includes(value as TopicId);

/** What is being traded most for its age, and anything happening now first. */
const heat = (market: Market) =>
  (volumeOf(market) / (market.opened + 5)) * (market.live ? 3 : 1);

const byStatus: Record<Status, (watched: string[]) => Market[]> = {
  open: () => OPEN,
  resolved: () => OVER,
  watched: watched => MARKETS.filter(({ id }) => watched.includes(id)),
};

function sorted(markets: Market[], sort: Sort) {
  const order: Record<Sort, (a: Market, b: Market) => number> = {
    trending: (a, b) => heat(b) - heat(a),
    new: (a, b) => a.opened - b.opened,
    closing: (a, b) => a.closes - b.closes,
    volume: (a, b) => volumeOf(b) - volumeOf(a),
    movers: (a, b) => biggest(b, 0) - biggest(a, 0),
  };
  return [...markets].sort(order[sort]);
}

/** Whether every word is somewhere in the market. */
function matches(market: Market, words: string) {
  const text = [
    market.title,
    market.place,
    TOPICS[market.topic].label,
    ...market.outcomes.map(({ name }) => name),
  ]
    .join(' ')
    .toLowerCase();
  return words
    .toLowerCase()
    .split(/\s+/)
    .every(word => text.includes(word));
}

const Cards = ({ children }: { children: ReactNode }) => (
  <Grid
    isFixed
    fixedColsMobile={1}
    fixedColsTablet={2}
    fixedColsDesktop={3}
    gap={2}
  >
    {children}
  </Grid>
);

const PAGE = 9;

export function Markets() {
  const [query, setQuery] = useSearchParams();
  const account = useAccount();
  const [more, setMore] = useState(false);
  const askedTopic = query.get('topic');
  const askedSort = query.get('sort');
  const askedStatus = query.get('status');
  const topic = isTopic(askedTopic) ? askedTopic : undefined;
  const sort = isSort(askedSort) ? askedSort : 'trending';
  const status = isStatus(askedStatus) ? askedStatus : 'open';
  const words = query.get('q')?.trim() ?? '';
  const list = query.get('view') === 'list';

  const set = (name: string, value: string) =>
    setQuery(
      was => {
        const next = new URLSearchParams(was);
        if (value) next.set(name, value);
        else next.delete(name);
        return next;
      },
      { replace: true, preventScrollReset: true }
    );

  const found = sorted(
    byStatus[status](account?.watched ?? []).filter(
      market =>
        (!topic || market.topic === topic) && (!words || matches(market, words))
    ),
    sort
  );
  const shown = more ? found : found.slice(0, PAGE);
  // The front of the page is for a visitor who hasn't asked for anything yet.
  const front = !topic && !words && status === 'open' && sort === 'trending';
  const heading = topic
    ? `${TOPICS[topic].label} markets`
    : status === 'open'
      ? `${SORTS[sort]} markets`
      : `${STATUSES[status]} markets`;

  return (
    <Section py="5">
      <Container>
        {/* The front opens on the featured market, whose question is a
            heading, so the page's own is for a screen reader there. */}
        {front && (
          <>
            <Title as="h1" visibility="sr-only">
              Vanecrest: markets on what happens next
            </Title>
            <Columns mb="5">
              <Column sizeDesktop="8">
                <Featured />
              </Column>
              <Column sizeDesktop="4">
                <Side />
              </Column>
            </Columns>
          </>
        )}
        <Flex alignItems="center" flexWrap="wrap" gap="1.5" mb="4">
          <Flex alignItems="baseline" gap="1" flexGrow="1">
            <Title as={front ? 'h2' : 'h1'} textSize={front ? '4' : '3'} mb="0">
              {heading}
            </Title>
            <Span textColor="grey" textSize="7" role="status">
              {found.length} {found.length === 1 ? 'market' : 'markets'}
            </Span>
          </Flex>
          <Input
            type="search"
            aria-label="Search markets"
            placeholder="A place, a team, a topic"
            iconLeftName="magnifying-glass"
            value={query.get('q') ?? ''}
            onChange={event => set('q', event.target.value)}
          />
          <Select
            aria-label="Sort by"
            value={sort}
            onChange={event =>
              set(
                'sort',
                event.target.value === 'trending' ? '' : event.target.value
              )
            }
          >
            {Object.entries(SORTS).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
          <Select
            aria-label="Show"
            value={status}
            onChange={event =>
              set(
                'status',
                event.target.value === 'open' ? '' : event.target.value
              )
            }
          >
            {Object.entries(STATUSES).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </Select>
          <SegmentedControl
            aria-label="View"
            value={list ? 'list' : 'grid'}
            onChange={id => set('view', id === 'list' ? id : '')}
          >
            <SegmentedControl.Segment value="grid" aria-label="Grid">
              <Icon name="grip" />
            </SegmentedControl.Segment>
            <SegmentedControl.Segment value="list" aria-label="List">
              <Icon name="list" />
            </SegmentedControl.Segment>
          </SegmentedControl>
        </Flex>

        {!found.length ? (
          <Nothing
            words={words}
            watched={status === 'watched'}
            onClear={() => setQuery({}, { replace: true })}
          />
        ) : list ? (
          <Box p="0">
            <Flex as="ul" role="list" flexDirection="column">
              {shown.map(market => (
                <MarketRow key={market.id} market={market} />
              ))}
            </Flex>
          </Box>
        ) : (
          <Cards>
            {shown.map(market => (
              <MarketCard key={market.id} market={market} />
            ))}
          </Cards>
        )}
        {found.length > PAGE && (
          <Block textAlign="centered" mt="5">
            <Button aria-expanded={more} onClick={() => setMore(!more)}>
              <Span>{more ? 'Show fewer markets' : 'Show more markets'}</Span>
              <Icon name={more ? 'chevron-up' : 'chevron-down'} />
            </Button>
          </Block>
        )}
      </Container>
    </Section>
  );
}

/** A search or a filter with nothing in it, and what is popular instead. */
function Nothing({
  words,
  watched,
  onClear,
}: {
  words: string;
  watched: boolean;
  onClear: () => void;
}) {
  return (
    <>
      <Box mb="6">
        <EmptyState
          icon={words ? 'magnifying-glass' : 'bookmark'}
          color="link"
          titleAs="h2"
          title={
            words
              ? `No markets match “${words}”`
              : watched
                ? "You aren't watching any markets here"
                : 'No markets here'
          }
          description={
            words
              ? "Try a place, a team or a topic, such as Port Wrenna, the Gulls or weather. Every market here is invented, so real-world events won't turn up."
              : 'Press the bookmark on a market to keep it here.'
          }
          py="6"
        >
          <Button onClick={onClear}>
            <Icon name="xmark" />
            <Span>{words ? 'Clear the search' : 'Show every market'}</Span>
          </Button>
        </EmptyState>
      </Box>
      <Title as="h2" textSize="4" mb="4">
        Popular right now
      </Title>
      <Cards>
        {sorted(OPEN, 'trending')
          .slice(0, 3)
          .map(market => (
            <MarketCard key={market.id} market={market} />
          ))}
      </Cards>
    </>
  );
}
