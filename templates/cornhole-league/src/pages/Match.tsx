import { useState } from 'react';
import { Link as RouterLink, useParams } from 'react-router';
import {
  Block,
  Button,
  Cell,
  EmptyState,
  Flex,
  Grid,
  Icon,
  IconText,
  Span,
  Table,
  Tabs,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from '@allxsmith/bestax-bulma';
import { LineChart } from '@allxsmith/bestax-charts';
import { ColumnHead } from '../blocks/standings';
import { ChartPanel } from '../blocks/chart-panel';
import { Scoreboard } from '../blocks/scoreboard';
import { SectionBox } from '../blocks/section-box';
import { BagLegend, SIDE_COLOR } from '../composites/Bags';
import { FrameTable } from '../composites/FrameTable';
import { Page } from '../composites/Page';
import { Crumbs } from '../composites/PageHead';
import { PlayerLink } from '../composites/People';
import { longDate } from '../data/dates';
import { VENUES } from '../data/league';
import {
  gameScore,
  gameWinner,
  lineOf,
  matchById,
  matchLine,
} from '../data/season';

/** One match: the scoreboard, each game frame by frame with its race to 21, and what each thrower did. */
export function Match() {
  const { matchId = '' } = useParams();
  const match = matchById(matchId);
  const [game, setGame] = useState(0);
  if (!match) {
    return (
      <Page>
        <EmptyState
          icon="calendar-xmark"
          title="We can't find that match"
          description="It may have been moved. Every league night is on the schedule."
        >
          <Button as={RouterLink} to="/schedule" color="primary">
            Open the schedule
          </Button>
        </EmptyState>
      </Page>
    );
  }
  const { home, away } = match;
  const frames = match.games[Math.min(game, match.games.length - 1)];
  const number = Math.min(game, match.games.length - 1) + 1;
  const record = (team: typeof home) => {
    const line = lineOf(team);
    return `${line.w}–${line.l}`;
  };
  const race = [
    { frame: '0', [home.id]: 0, [away.id]: 0 },
    ...frames.map(frame => ({
      frame: String(frame.n),
      [home.id]: frame.redTotal,
      [away.id]: frame.blueTotal,
    })),
  ];
  const throwers = [
    ...home.players.map(player => ({ player, team: home })),
    ...away.players.map(player => ({ player, team: away })),
  ].map(row => ({ ...row, line: matchLine(match, row.player) }));
  return (
    <Page>
      <Crumbs
        crumbs={[
          { label: 'Schedule', to: '/schedule' },
          { label: match.label },
          { label: `${home.name} vs ${away.name}` },
        ]}
      />
      <Scoreboard
        title={`${home.name} vs ${away.name}, ${match.label}`}
        level="h1"
        home={home}
        away={away}
        homeScore={match.homeGames}
        awayScore={match.awayGames}
        scoreLabel="Games"
        homeNote={
          <Flex gap="2" alignItems="center" justifyContent="center">
            <Tag color="danger" isLight>
              Red bags
            </Tag>
            <span>{record(home)}</span>
          </Flex>
        }
        awayNote={
          <Flex gap="2" alignItems="center" justifyContent="center">
            <Tag color="link" isLight>
              Blue bags
            </Tag>
            <span>{record(away)}</span>
          </Flex>
        }
        status={
          <Tag color="success" isLight isRounded>
            <Icon name="check" size="small" />
            <span>Final</span>
          </Tag>
        }
        facts={[
          {
            icon: 'calendar',
            text: match.note ?? `${longDate(match.date)}, ${match.time}`,
          },
          { icon: 'location-dot', text: VENUES[match.venue].name },
          { icon: 'table-cells-large', text: match.boards },
          { icon: 'flag-checkered', text: 'Best of three, games to 21' },
        ]}
        label="Score by game"
        lineHeads={[...match.games.map((_, k) => `Game ${k + 1}`), 'Games']}
        lineRows={[
          {
            team: home,
            won: match.homeGames > match.awayGames,
            cells: [
              ...match.games.map(g => g[g.length - 1].redTotal),
              match.homeGames,
            ],
          },
          {
            team: away,
            won: match.awayGames > match.homeGames,
            cells: [
              ...match.games.map(g => g[g.length - 1].blueTotal),
              match.awayGames,
            ],
          },
        ]}
      />

      <Tabs value={number - 1} onChange={setGame} mt="5">
        <Tabs.List aria-label="Games">
          {match.games.map((g, k) => (
            <Tabs.Tab key={k} index={k}>
              <span>Game {k + 1}</span>
              <Tag
                ml="2"
                isRounded
                isLight
                color={gameWinner(g) === 'red' ? 'danger' : 'link'}
              >
                {gameScore(g)}
              </Tag>
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <Tabs.Content className="clovermead-panels">
          {match.games.map((_, k) => (
            <Tabs.Content.Item key={k} index={k}>
              {k === number - 1 && (
                <Grid isFixed fixedCols={1} fixedColsDesktop={2} gap={5}>
                  <Cell>
                    <SectionBox
                      title={`Game ${number}, frame by frame`}
                      note={`${frames.length} frames · partners throw from opposite ends`}
                      icon="list-ol"
                      flush
                    >
                      <FrameTable
                        label={`Game ${number} frames`}
                        frames={frames}
                      />
                      <Block px="5" py="4">
                        <BagLegend />
                      </Block>
                    </SectionBox>
                  </Cell>
                  <Cell>
                    <Grid isFixed fixedCols={1} gap={5}>
                      <Cell>
                        <ChartPanel
                          title="Race to 21"
                          note="The score after each frame"
                          icon="chart-line"
                        >
                          <LineChart
                            label={`Game ${number}: the score after each frame`}
                            description={`${home.name}, throwing red, against ${away.name}, throwing blue. The game ends when a team has 21 or more at the end of a frame.`}
                            data={race}
                            dataKey="frame"
                            series={[
                              {
                                name: home.id,
                                label: home.name,
                                color: 'danger',
                              },
                              {
                                name: away.id,
                                label: away.name,
                                color: 'link',
                                strokeDasharray: '6 3',
                              },
                            ]}
                            curveType="stepAfter"
                            referenceLines={[
                              { y: 21, label: '21', color: 'grey' },
                            ]}
                            xAxisLabel="Frame"
                            yAxisProps={{
                              domain: [0, 28],
                              ticks: [0, 7, 14, 21, 28],
                            }}
                            height={260}
                          />
                        </ChartPanel>
                      </Cell>
                      <Cell>
                        <SectionBox
                          title="Throwers, whole match"
                          icon="people-group"
                          flush
                        >
                          <Table
                            isResponsive
                            isFullwidth
                            isNarrow
                            aria-label="Throwers, whole match"
                            mb="0"
                          >
                            <Thead>
                              <Tr>
                                <Th pl="5">Player</Th>
                                <Th textAlign="right">
                                  <ColumnHead
                                    label="Fr"
                                    title="Frames thrown"
                                  />
                                </Th>
                                <Th textAlign="right">In</Th>
                                <Th textAlign="right">On</Th>
                                <Th textAlign="right">
                                  <ColumnHead label="4B" title="Four-baggers" />
                                </Th>
                                <Th textAlign="right" pr="5">
                                  <ColumnHead
                                    label="PPF"
                                    title="Points per frame"
                                  />
                                </Th>
                              </Tr>
                            </Thead>
                            <Tbody>
                              {throwers.map(({ player, team, line }) => (
                                <Tr key={player.id}>
                                  <Th scope="row" pl="5" textWeight="normal">
                                    <Flex alignItems="center" gap="1">
                                      <Icon
                                        name="circle"
                                        size="small"
                                        textColor={
                                          SIDE_COLOR[
                                            team === home ? 'red' : 'blue'
                                          ]
                                        }
                                      />
                                      <PlayerLink player={player} />
                                    </Flex>
                                    <Span visibility="sr-only">
                                      , {team.name}
                                    </Span>
                                  </Th>
                                  <Td isVcentered textAlign="right">
                                    {line.frames}
                                  </Td>
                                  <Td isVcentered textAlign="right">
                                    {line.holes}
                                  </Td>
                                  <Td isVcentered textAlign="right">
                                    {line.boards}
                                  </Td>
                                  <Td isVcentered textAlign="right">
                                    {line.fours}
                                  </Td>
                                  <Td
                                    isVcentered
                                    textAlign="right"
                                    pr="5"
                                    textWeight="semibold"
                                  >
                                    {line.ppf.toFixed(1)}
                                  </Td>
                                </Tr>
                              ))}
                            </Tbody>
                          </Table>
                        </SectionBox>
                      </Cell>
                    </Grid>
                  </Cell>
                </Grid>
              )}
            </Tabs.Content.Item>
          ))}
        </Tabs.Content>
      </Tabs>
      <IconText
        mt="5"
        textSize="7"
        textColor="grey"
        iconProps={{ name: 'user-check' }}
        display="inline-flex"
        flexWrap="nowrap"
      >
        <span>
          Entered by the league admin on the night and confirmed by both
          captains.
        </span>
      </IconText>
    </Page>
  );
}
