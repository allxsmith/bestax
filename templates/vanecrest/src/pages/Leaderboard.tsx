import { useMemo, useState } from 'react';
import {
  Avatar,
  Box,
  Column,
  Columns,
  Container,
  Flex,
  Icon,
  Paragraph,
  Section,
  SegmentedControl,
  Span as Text,
  Strong,
  Tabs,
  Title,
} from '@allxsmith/bestax-bulma';
import { useAccount, useSummary } from '../account.ts';
import { useSession } from '../blocks/auth-kit';
import { Callout, PageHeader, StatusTag } from '../blocks/fintech-kit';
import { Leaderboard as Ranks } from '../blocks/leaderboard';
import { SectionBox } from '../blocks/section-box';
import { MarketLink } from '../composites/MarketCard.tsx';
import { play, price } from '../composites/format.ts';
import { Gain, InSide, PersonMark } from '../composites/marks.tsx';
import {
  SPANS,
  TRADERS,
  bestCall,
  figuresOf,
  ownFigures,
  rankOf,
  type Figures,
  type Measure,
  type Span,
} from '../data/leaders.ts';
import { PEOPLE } from '../data/people.ts';

const MEASURES: Record<
  Measure,
  { label: string; write: (figure: number) => string; of: string }
> = {
  profit: {
    label: 'Profit',
    write: cents => play(cents, true),
    of: "of the leader's profit",
  },
  volume: {
    label: 'Volume',
    write: cents => play(cents),
    of: "of the leader's volume",
  },
  accuracy: {
    label: 'Accuracy',
    write: share => `${Math.round(share * 100)}%`,
    of: "of the leader's accuracy",
  },
};

const note = ({ trades, accuracy }: Figures) =>
  `${trades.toLocaleString('en-US')} ${trades === 1 ? 'trade' : 'trades'} · ${Math.round(accuracy * 100)}% right`;

export function Leaderboard() {
  const [span, setSpan] = useState<Span>('month');
  const [measure, setMeasure] = useState<Measure>('profit');
  const { write, of } = MEASURES[measure];
  const rows = useMemo(
    () =>
      PEOPLE.map((person, who) => ({
        who,
        ...person,
        figures: figuresOf(who, span),
      })).sort((a, b) => b.figures[measure] - a.figures[measure]),
    [span, measure]
  );
  const best = rows[0].figures[measure];
  const call = useMemo(() => {
    const month = PEOPLE.map((_, who) => figuresOf(who, 'month').profit);
    return bestCall(month.indexOf(Math.max(...month)));
  }, []);

  return (
    <Section py="5">
      <Container>
        <PageHeader
          title="Leaderboard"
          description="The demo's traders, ranked by play money. Every one of them is invented."
          actions={
            <SegmentedControl
              aria-label="Over"
              value={span}
              onChange={id => setSpan(id as Span)}
            >
              {Object.entries(SPANS).map(([id, { label }]) => (
                <SegmentedControl.Segment key={id} value={id}>
                  {label}
                </SegmentedControl.Segment>
              ))}
            </SegmentedControl>
          }
        />
        <Columns>
          <Column sizeDesktop="8">
            <Tabs
              mb="0"
              value={Object.keys(MEASURES).indexOf(measure)}
              onChange={at => setMeasure(Object.keys(MEASURES)[at] as Measure)}
            >
              <Tabs.List>
                {Object.values(MEASURES).map(({ label }, at) => (
                  <Tabs.Tab key={label} index={at}>
                    {label}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
              <Tabs.Content style={{ paddingInline: 0 }}>
                {Object.keys(MEASURES).map((id, at) => (
                  <Tabs.Content.Item key={id} index={at}>
                    {id === measure && (
                      <>
                        <Columns role="list" gap="3" mb="2">
                          {rows.slice(0, 3).map((row, place) => (
                            <Podium
                              key={row.name}
                              place={place + 1}
                              name={row.name}
                              color={row.color}
                              figure={write(row.figures[measure])}
                              detail={note(row.figures)}
                            />
                          ))}
                        </Columns>
                        <Box p="0">
                          <Ranks
                            label={`${MEASURES[measure].label}, from fourth place`}
                            start={4}
                            goalLabel={of}
                            progressColor={() => 'success'}
                            entries={rows.slice(3).map(row => ({
                              id: row.name,
                              name: row.name,
                              avatar: <PersonMark who={row.who} />,
                              detail: (
                                <>
                                  <Strong displayTablet="none">
                                    {write(row.figures[measure])} ·{' '}
                                  </Strong>
                                  {note(row.figures)}
                                </>
                              ),
                              value: write(row.figures[measure]),
                              progress: Math.round(
                                (row.figures[measure] / best) * 100
                              ),
                            }))}
                          />
                        </Box>
                        <Own
                          span={span}
                          measure={measure}
                          named={rows.map(({ figures }) => figures[measure])}
                        />
                      </>
                    )}
                  </Tabs.Content.Item>
                ))}
              </Tabs.Content>
            </Tabs>
          </Column>
          <Column sizeDesktop="4">
            <SectionBox icon="circle-info" title="How the ranking works" mb="4">
              <Flex as="ul" role="list" flexDirection="column" gap="1.5">
                {[
                  [
                    'coins',
                    'Profit is what your play money has grown by over the time you pick.',
                  ],
                  [
                    'scale-balanced',
                    "Open positions count at today's price, so ranks move as prices do.",
                  ],
                  [
                    'bullseye',
                    'Accuracy is the share of closed trades that made something.',
                  ],
                  ['rotate-left', 'Starting over starts your own count again.'],
                ].map(([icon, text]) => (
                  <li key={icon}>
                    <Flex gap="1">
                      <Icon name={icon} textColor="grey" />
                      <Text>{text}</Text>
                    </Flex>
                  </li>
                ))}
              </Flex>
            </SectionBox>
            <SectionBox icon="star" title="Best call this month">
              <Flex gap="1.5">
                <PersonMark who={call.who} />
                <Paragraph>
                  <Strong>{PEOPLE[call.who].name}</Strong> bought{' '}
                  <InSide side={call.side}>
                    {call.shares.toLocaleString('en-US')}{' '}
                    {call.side === 'yes' ? 'Yes' : 'No'}
                  </InSide>{' '}
                  at {price(call.price)}: <MarketLink market={call.market} />{' '}
                  <Gain value={1}>{play(call.profit, true)}</Gain> when it
                  resolved {call.side === 'yes' ? 'Yes' : 'No'}.
                </Paragraph>
              </Flex>
            </SectionBox>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}

function Podium({
  place,
  name,
  color,
  figure,
  detail,
}: {
  place: number;
  name: string;
  color: (typeof PEOPLE)[number]['color'];
  figure: string;
  detail: string;
}) {
  return (
    <Column role="listitem">
      <Box
        mb="0"
        p="4"
        display="flex"
        flexDirection="column"
        alignItems="center"
        textAlign="centered"
        style={{ height: '100%' }}
      >
        <Icon
          name={place === 1 ? 'crown' : 'medal'}
          textColor={place === 1 ? 'warning' : 'grey'}
          colorShade={place === 1 ? 'on-scheme' : undefined}
        />
        <Avatar
          name={name}
          color={color}
          size={place === 1 ? '64x64' : '48x48'}
          aria-hidden
          my="2"
        />
        <Strong>
          <Text visibility="sr-only">Place {place}: </Text>
          {name}
        </Strong>
        <Title
          as="p"
          textSize={place === 1 ? '4' : '5'}
          my="1"
          textColor={figure.startsWith('+') ? 'success' : undefined}
          colorShade={figure.startsWith('+') ? 'on-scheme' : undefined}
        >
          {figure}
        </Title>
        <Text textSize="7" textColor="grey">
          {detail}
        </Text>
      </Box>
    </Column>
  );
}

/** The signed-in person's own place, under everyone else's. */
function Own({
  span,
  measure,
  named,
}: {
  span: Span;
  measure: Measure;
  named: number[];
}) {
  const account = useAccount();
  const sums = useSummary();
  const session = useSession();
  if (!account || !sums) {
    return (
      <Callout color="info" icon="user" title="Where do you stand?">
        Sign in, and your own place shows here.
      </Callout>
    );
  }
  const own = ownFigures(account, sums.total, span);
  // Someone who hasn't closed a trade has no accuracy to rank.
  const ranked =
    measure === 'accuracy' ? own.closed > 0 : account.entries.length > 0;
  const { write } = MEASURES[measure];
  return (
    <Box
      display="flex"
      alignItems="center"
      flexWrap="wrap"
      gap="1.5"
      bgColor="primary"
      backgroundColorShade="soft"
    >
      <Strong textColor="primary" colorShade="bold">
        {ranked
          ? `#${rankOf(own[measure], named).toLocaleString('en-US')}`
          : 'No rank'}
      </Strong>
      <Text flexGrow="1" textColor="primary" colorShade="bold">
        <Strong textColor="primary" colorShade="bold">
          {session?.user.name}
        </Strong>{' '}
        <StatusTag color="link">You</StatusTag>
        <Text display="block" textSize="7">
          {own.trades} {own.trades === 1 ? 'trade' : 'trades'} ·{' '}
          {own.closed
            ? `${Math.round(own.accuracy * 100)}% right`
            : 'none closed yet'}{' '}
          · of {TRADERS.toLocaleString('en-US')} traders
        </Text>
      </Text>
      <Strong textSize="5" textColor="primary" colorShade="bold">
        {measure === 'accuracy' && !own.closed ? '0%' : write(own[measure])}
      </Strong>
    </Box>
  );
}
