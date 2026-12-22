import { useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  Box,
  Button,
  Column,
  Columns,
  Container,
  Icon,
  IconText,
  Paragraph,
  Section,
  Strong,
  Table,
  Tabs,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { ColumnHead } from '../blocks/standings';
import { Callout } from '../blocks/auth-kit';
import {
  Bracket,
  type BracketRound,
  type BracketSlot,
} from '../blocks/bracket';
import { TeamMark, TeamName } from '../blocks/league-kit';
import { SectionBox } from '../blocks/section-box';
import { Crumbs } from '../composites/Crumbs.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import {
  tournamentOf,
  type CupGroup,
  type CupSide,
  type Tournament as Cup,
} from '../data/content.ts';
import { addDays, daySpan, fullMonthDay, longDay } from '../data/dates.ts';
import {
  GROUPS,
  groupOf,
  teamOf,
  type GroupId,
  type TownId,
} from '../data/league.ts';
import { tableOf } from '../data/season.ts';
import { useGroup } from '../store.ts';
import { NotFound } from './NotFound.tsx';

/** The rounds of a group's bracket: played, or waiting for its teams. */
function roundsOf(cup: Cup, id: GroupId, bracket: CupGroup): BracketRound[] {
  const slot = (side: CupSide, other: CupSide): BracketSlot => ({
    team: teamOf(id, side.town as TownId),
    seed: side.seed,
    score: side.score,
    won:
      side.score === undefined || other.score === undefined
        ? undefined
        : side.score > other.score,
  });
  const semiDay = addDays(cup.last, -1);
  if (bracket.semifinals && bracket.final) {
    const [top, bottom, when] = bracket.final;
    return [
      {
        id: 'semifinals',
        name: 'Semifinals',
        when: longDay(semiDay),
        matches: bracket.semifinals.map(([first, second, note], m) => ({
          id: `semifinal-${m + 1}`,
          top: slot(first, second),
          bottom: slot(second, first),
          note,
        })),
      },
      {
        id: 'final',
        name: 'Final',
        when: longDay(cup.last),
        matches: [
          {
            id: 'final',
            top: slot(top, bottom),
            bottom: slot(bottom, top),
            note: when,
          },
        ],
      },
    ];
  }
  // Not played yet. The playoffs seed from the table as it stands, and a
  // cup with pools waits for them to finish.
  const table = cup.fromStandings ? tableOf(id) : null;
  const seeded = (place: number): BracketSlot =>
    table
      ? { team: teamOf(id, table[place - 1].town), seed: `${place}` }
      : {
          placeholder: [
            '',
            'Winner of Pool A',
            'Winner of Pool B',
            'Second in Pool B',
            'Second in Pool A',
          ][place],
        };
  return [
    {
      id: 'semifinals',
      name: 'Semifinals',
      when: longDay(table ? cup.first : cup.last),
      matches: [
        { id: 'semifinal-1', top: seeded(1), bottom: seeded(4) },
        { id: 'semifinal-2', top: seeded(2), bottom: seeded(3) },
      ],
    },
    {
      id: 'final',
      name: 'Final',
      when: longDay(table ? addDays(cup.first, 1) : cup.last),
      matches: [
        {
          id: 'final',
          top: { placeholder: 'Winner of semifinal 1' },
          bottom: { placeholder: 'Winner of semifinal 2' },
        },
      ],
    },
  ];
}

function Pools({ id, bracket }: { id: GroupId; bracket: CupGroup }) {
  return (
    <Columns mt="5">
      {bracket.pools?.map(pool => (
        <Column key={pool.name}>
          <SectionBox icon="table-cells" title={pool.name} level="h3" flush>
            <Table
              isResponsive
              isFullwidth
              mb="0"
              aria-label={`${groupOf(id).label} ${pool.name}`}
            >
              <Thead>
                <Tr>
                  <Th pl="5">Team</Th>
                  <Th isAligned="right" isNarrow>
                    <ColumnHead label="W–L–T" title="Wins, losses, ties" />
                  </Th>
                  <Th isAligned="right" pr="5">
                    <ColumnHead label="PTS" title="Points" />
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {pool.rows.map(row => (
                  <Tr key={row.town}>
                    <Td pl="5">
                      <TeamName team={teamOf(id, row.town as TownId)} />
                    </Td>
                    <Td isAligned="right" isVcentered isNarrow>
                      {row.record}
                    </Td>
                    <Td isAligned="right" isVcentered pr="5">
                      <Strong>{row.points}</Strong>
                    </Td>
                  </Tr>
                ))}
              </Tbody>
            </Table>
          </SectionBox>
        </Column>
      ))}
    </Columns>
  );
}

function Festival({ label }: { label: string }) {
  return (
    <Callout icon="seedling" tone="success" title={`${label} plays a festival`}>
      Half-ice games all weekend with every team mixed in, and no bracket, no
      scores and no champion. Every player goes home with a medal.
    </Callout>
  );
}

export function Tournament() {
  const cup = tournamentOf(useParams().id);
  const stored = useGroup();
  const tabs = GROUPS.filter(group => cup?.groups.includes(group.label));
  const [shown, setShown] = useState(
    Math.max(
      0,
      tabs.findIndex(group => group.id === stored)
    )
  );
  if (!cup) return <NotFound what="tournament" />;
  const one = cup.first.getTime() === cup.last.getTime();
  const dates = one ? fullMonthDay(cup.first) : daySpan(cup.first, cup.last);
  const played = cup.state === 'played';
  return (
    <Section>
      <Container>
        <Crumbs items={[['Tournaments', '/tournaments'], [cup.name]]} />
        <PageHead
          eyebrow={`${dates}${played ? ' · played' : ''}`}
          icon="trophy"
          title={cup.name}
          text={cup.intro}
          actions={
            <Button onClick={() => window.print()}>
              <Icon name="print" />
              <span>{played ? 'Print results' : 'Print this page'}</span>
            </Button>
          }
        />
        {cup.facts && (
          <Box>
            <Columns isMultiline>
              {cup.facts.map(([icon, text]) => (
                <Column key={text} sizeTablet="half" sizeDesktop="one-quarter">
                  <IconText
                    display="inline-flex"
                    flexWrap="nowrap"
                    iconProps={{
                      name: icon,
                      textColor: 'primary',
                      colorShade: 'on-scheme',
                    }}
                  >
                    {text}
                  </IconText>
                </Column>
              ))}
            </Columns>
          </Box>
        )}
        {tabs.length > 0 && (
          <Tabs value={shown} onChange={setShown}>
            <Tabs.List aria-label={`${cup.name} by age group`}>
              {tabs.map((group, g) => (
                <Tabs.Tab key={group.id} index={g}>
                  {group.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
            <Tabs.Content className="frostmere-panels">
              {tabs.map((group, g) => {
                const bracket = cup.brackets?.[group.id];
                if (!group.scored || !bracket) {
                  return (
                    <Tabs.Content.Item key={group.id} index={g}>
                      <Festival label={group.label} />
                    </Tabs.Content.Item>
                  );
                }
                const rounds = roundsOf(cup, group.id, bracket);
                const winner = bracket.final
                  ? bracket.final[0].score! > bracket.final[1].score!
                    ? bracket.final[0]
                    : bracket.final[1]
                  : null;
                const champion =
                  winner && teamOf(group.id, winner.town as TownId);
                return (
                  <Tabs.Content.Item key={group.id} index={g}>
                    <Box>
                      <Title as="h2" visibility="sr-only">
                        {group.label} bracket
                      </Title>
                      <Bracket
                        label={`${cup.name} ${group.label} bracket`}
                        rounds={rounds}
                        defaultRound="final"
                        level={3}
                        champion={
                          champion ? (
                            <Box
                              shadow="shadowless"
                              bgColor="scheme-main-bis"
                              textAlign="centered"
                              mb="0"
                            >
                              <Icon
                                name="trophy"
                                size="large"
                                textSize="4"
                                textColor="warning"
                                colorShade="on-scheme"
                              />
                              <Title as="p" textSize="5" mt="2" mb="1">
                                <Link to={`/teams/${champion.id}`}>
                                  {champion.name}
                                </Link>
                              </Title>
                              <Paragraph textSize="7">
                                {cup.name} {group.label} champions
                              </Paragraph>
                            </Box>
                          ) : (
                            <Box
                              shadow="shadowless"
                              bgColor="scheme-main-bis"
                              textAlign="centered"
                              mb="0"
                            >
                              <TeamMark
                                team={{ short: '?', tone: 'primary-soft' }}
                                size="large"
                              />
                              <Paragraph textSize="7" mt="2">
                                Decided on {longDay(cup.last)}
                              </Paragraph>
                            </Box>
                          )
                        }
                      />
                    </Box>
                    <Pools id={group.id} bracket={bracket} />
                  </Tabs.Content.Item>
                );
              })}
            </Tabs.Content>
          </Tabs>
        )}
      </Container>
    </Section>
  );
}
