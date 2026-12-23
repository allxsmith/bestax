import { useState } from 'react';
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
  Link,
  Section,
  SegmentedControl,
  Select,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { ActivityFeed, type ActivityEvent } from '../blocks/activity-feed';
import { PageHeader } from '../blocks/fintech-kit';
import { TICK_MS, allTrades, news, type News } from '../data/trades.ts';
import { useLive } from '../blocks/live-data';
import { SectionBox } from '../blocks/section-box';
import { MarketLine, ResultTag } from '../composites/MarketCard.tsx';
import { titleOf, play } from '../composites/format.ts';
import { PersonMark, marketPath } from '../composites/marks.tsx';
import { tradeEvent } from '../composites/tradeEvents.tsx';
import { ago } from '../data/dates.ts';
import { OVER, TOPICS } from '../data/markets.ts';
import { PEOPLE } from '../data/people.ts';

const KINDS = {
  all: 'All',
  trades: 'Trades',
  opened: 'New',
  resolved: 'Results',
} as const;
type Kind = keyof typeof KINDS;

const SIZES = [
  { least: 0, label: 'Any size' },
  { least: 50, label: '$50 and up' },
  { least: 100, label: '$100 and up' },
];

function newsEvent({ id, market, kind, minutes }: News): ActivityEvent {
  const { label } = TOPICS[market.topic];
  return {
    id,
    icon: kind === 'opened' ? 'wand-magic-sparkles' : 'flag-checkered',
    color: kind === 'opened' ? 'info' : 'success',
    title:
      kind === 'opened' ? (
        <>
          <Strong>New market</Strong> in {label}
        </>
      ) : (
        <>
          <Strong>Resolved</Strong> <ResultTag market={market} />
        </>
      ),
    detail: (
      <Link as={RouterLink} to={marketPath(market)}>
        {titleOf(market)}
      </Link>
    ),
    time: ago(minutes),
  };
}

const PAGE = 12;

export function Activity() {
  const { tick } = useLive();
  const [kind, setKind] = useState<Kind>('all');
  const [least, setLeast] = useState(0);
  const [pages, setPages] = useState(1);
  const trades = allTrades(tick);
  const lag = (tick * TICK_MS) / 60_000;
  const events = [
    ...(kind === 'all' || kind === 'trades'
      ? trades
          .filter(({ amount }) => amount >= least)
          .map(trade => ({
            minutes: trade.minutes,
            event: tradeEvent(trade, true),
          }))
      : []),
    ...(kind === 'trades'
      ? []
      : news()
          .filter(item => kind === 'all' || item.kind === kind)
          .map(item => ({ ...item, minutes: item.minutes + lag }))
          .map(item => ({ minutes: item.minutes, event: newsEvent(item) }))),
  ]
    .sort((a, b) => a.minutes - b.minutes)
    .map(({ event }) => event);
  const biggest = trades
    .filter(({ minutes }) => minutes <= 1440)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 4);

  return (
    <Section py="5">
      <Container>
        <PageHeader
          title="Activity"
          description="Every trade, new market and result, as it happens. The traders are the demo's own."
          actions={
            <>
              <SegmentedControl
                aria-label="Kind of activity"
                value={kind}
                onChange={id => {
                  setKind(id as Kind);
                  setPages(1);
                }}
              >
                {Object.entries(KINDS).map(([id, label]) => (
                  <SegmentedControl.Segment key={id} value={id}>
                    {label}
                  </SegmentedControl.Segment>
                ))}
              </SegmentedControl>
              <Select
                aria-label="Size of the trades"
                value={least}
                disabled={kind === 'opened' || kind === 'resolved'}
                onChange={event => setLeast(Number(event.target.value))}
              >
                {SIZES.map(({ least: value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </>
          }
        />
        <Columns>
          <Column sizeDesktop="8">
            <Box p="0">
              <ActivityFeed
                variant="list"
                events={events.slice(0, pages * PAGE)}
                empty={
                  <EmptyState
                    icon="magnifying-glass"
                    title="No trades of that size yet"
                    titleAs="h2"
                    py="6"
                  />
                }
              />
              {events.length > pages * PAGE && (
                <Block textAlign="centered" py="3" mb="0">
                  <Button color="ghost" onClick={() => setPages(pages + 1)}>
                    Show older activity
                  </Button>
                </Block>
              )}
            </Box>
          </Column>
          <Column sizeDesktop="4">
            <SectionBox icon="fire" title="Biggest trades today" mb="4">
              <Flex as="ul" role="list" flexDirection="column" gap="1.5">
                {biggest.map(({ id, who, market, amount }) => (
                  <li key={id}>
                    <Flex alignItems="center" gap="1.5">
                      <PersonMark who={who} />
                      <Block mb="0" flexGrow="1">
                        <Strong display="block">{PEOPLE[who].name}</Strong>
                        <Span textSize="7">
                          <Link as={RouterLink} to={marketPath(market)}>
                            {titleOf(market)}
                          </Link>
                        </Span>
                      </Block>
                      <Strong>{play(amount * 100)}</Strong>
                    </Flex>
                  </li>
                ))}
              </Flex>
            </SectionBox>
            <SectionBox icon="flag-checkered" title="Just resolved">
              <Flex as="ul" role="list" flexDirection="column">
                {OVER.map(market => (
                  <MarketLine key={market.id} market={market}>
                    <ResultTag market={market} />
                  </MarketLine>
                ))}
              </Flex>
            </SectionBox>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
