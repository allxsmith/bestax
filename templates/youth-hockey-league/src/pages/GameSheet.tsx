import { Link, useParams } from 'react-router';
import {
  Block,
  Column,
  Columns,
  Container,
  Divider,
  Flex,
  Paragraph,
  Section,
  Span,
  Strong,
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import { BarChart } from '@allxsmith/bestax-charts';
import { PaleTag } from '../blocks/pale-tones';
import { ColumnHead } from '../blocks/standings';
import { ChartPanel } from '../blocks/chart-panel';
import { TeamMark } from '../blocks/league-kit';
import { Scoreboard } from '../blocks/scoreboard';
import { SectionBox } from '../blocks/section-box';
import { Crumbs } from '../composites/Crumbs.tsx';
import { Jersey } from '../composites/Jersey.tsx';
import { NoScores } from '../composites/NoScores.tsx';
import { PageHead } from '../composites/PageHead.tsx';
import { longDay } from '../data/dates.ts';
import {
  SEASON,
  groupOf,
  isGroup,
  rinkOf,
  teamOf,
  townOf,
} from '../data/league.ts';
import {
  PERIODS,
  assistsLine,
  gameOf,
  named,
  placeOf,
  recordLine,
  saveRate,
  statusOf,
  type Period,
  type Side,
} from '../data/season.ts';
import { NotFound } from './NotFound.tsx';

const PERIOD_NAMES: Record<Period, string> = {
  '1st': '1st period',
  '2nd': '2nd period',
  '3rd': '3rd period',
  OT: 'Overtime',
};

const sum = (numbers: number[]) => numbers.reduce((all, n) => all + n, 0);

export function GameSheet() {
  const params = useParams();
  if (!isGroup(params.group)) return <NotFound what="game" />;
  const id = params.group;
  const group = groupOf(id);
  // The youngest group has no game sheets: its games keep no score.
  if (!group.scored) {
    return (
      <Section>
        <Container>
          <PageHead
            eyebrow={`${SEASON} · ${group.label}`}
            icon="flag-checkered"
            title="Game sheet"
            text={`${group.label} games keep no score, so they have no game sheet.`}
          />
          <NoScores group={group} />
        </Container>
      </Section>
    );
  }
  const game = gameOf(id, params.game);
  if (!game?.sheet) return <NotFound what="game" />;
  const { sheet } = game;
  const home = teamOf(id, game.home);
  const away = teamOf(id, game.away);
  const nick = (side: Side) => townOf(side.town).nick;
  const periods = PERIODS.slice(0, sheet.overtime ? 4 : 3);
  const heads = [...periods, 'T'];
  const status = statusOf(sheet);
  const note = (side: Side, where: string) => {
    const place = placeOf(id, side.town)!;
    return `${where} · ${recordLine(place.row)}`;
  };
  const sides = [sheet.home, sheet.away];
  return (
    <Section>
      <Container>
        <Crumbs
          items={[
            ['Results', `/results/${id}`],
            [group.label, `/results/${id}`],
            [`${nick(sheet.away)} at ${nick(sheet.home)}`],
          ]}
        />
        <Scoreboard
          title={`${away.name} at ${home.name}, ${longDay(game.date)}`}
          level="h1"
          home={home}
          away={away}
          homeScore={sheet.home.score}
          awayScore={sheet.away.score}
          homeNote={note(sheet.home, 'Home')}
          awayNote={note(sheet.away, 'Visitors')}
          status={
            <PaleTag color={sheet.overtime ? 'danger' : undefined}>
              {status}
            </PaleTag>
          }
          facts={[
            { icon: 'calendar', text: `${longDay(game.date)}, ${game.time}` },
            {
              icon: 'location-dot',
              text: (
                <Link to={`/rinks#${game.rink}`}>
                  {[rinkOf(game.rink).name, game.rinkDetail]
                    .filter(Boolean)
                    .join(', ')}
                </Link>
              ),
            },
            {
              icon: 'hockey-puck',
              text: `${group.label} · game ${game.number}`,
            },
            { icon: 'stopwatch', text: 'Three 15-minute periods' },
          ]}
          label="Goals by period"
          lineHeads={heads}
          lineRows={sides.map(side => ({
            team: teamOf(id, side.town),
            cells: [...side.goals, side.score],
            won: side.score > Math.min(sheet.home.score, sheet.away.score),
          }))}
        />
        <Columns mt="5">
          <Column sizeDesktop="three-fifths">
            <SectionBox
              icon="list-ol"
              title="Scoring"
              note="Players by first name, last initial and number"
              flush
            >
              {periods.map(period => {
                const goals = sheet.goals.filter(
                  goal => goal.period === period
                );
                return (
                  <Block key={period} mb="0">
                    <Title
                      as="h3"
                      textSize="6"
                      style={{ background: 'var(--bulma-scheme-main-bis)' }}
                      px="5"
                      py="2"
                      mb="0"
                    >
                      {PERIOD_NAMES[period]}
                    </Title>
                    {goals.length === 0 && (
                      <Paragraph textSize="7" textColor="grey" px="5" py="3">
                        No scoring
                      </Paragraph>
                    )}
                    {goals.map((goal, g) => (
                      <Block key={goal.time} mb="0">
                        {g > 0 && <Divider my="0" />}
                        <Flex alignItems="center" gap="3" px="5" py="2">
                          <Span
                            textSize="7"
                            textWeight="semibold"
                            textColor="grey"
                          >
                            {goal.time}
                          </Span>
                          <TeamMark team={teamOf(id, goal.team)} size="small" />
                          <Block mb="0">
                            <Flex alignItems="center" flexWrap="wrap" gap="2">
                              <Strong>{named(goal.scorer)}</Strong>
                              <Span visibility="sr-only">
                                , {townOf(goal.team).nick}
                              </Span>
                              {goal.tag && (
                                <PaleTag
                                  color={
                                    goal.tag === 'Game winner'
                                      ? 'success'
                                      : 'info'
                                  }
                                >
                                  {goal.tag}
                                </PaleTag>
                              )}
                            </Flex>
                            <Paragraph textSize="7" textColor="grey">
                              {assistsLine(goal)}
                            </Paragraph>
                          </Block>
                        </Flex>
                      </Block>
                    ))}
                  </Block>
                );
              })}
            </SectionBox>
            <ChartPanel
              icon="chart-column"
              title="Shots by period"
              note="Shots on goal for each team"
              mt="5"
            >
              <BarChart
                label={`Shots on goal by period, ${nick(sheet.home)} and ${nick(sheet.away)}`}
                data={periods.map((period, p) => ({
                  period: period === 'OT' ? 'OT' : period,
                  home: sheet.home.shots[p],
                  away: sheet.away.shots[p],
                }))}
                dataKey="period"
                series={[
                  {
                    name: 'home',
                    label: nick(sheet.home),
                    color: 'primary',
                  },
                  { name: 'away', label: nick(sheet.away), color: 'warning' },
                ]}
                hasLegend
                height={240}
              />
            </ChartPanel>
          </Column>
          <Column>
            <SectionBox icon="bullseye" title="Shots on goal" flush>
              <Table
                isResponsive
                isFullwidth
                mb="0"
                aria-label="Shots on goal by period"
              >
                <Thead>
                  <Tr>
                    <Th pl="5">Team</Th>
                    {heads.map((head, h) => (
                      <Th
                        key={head}
                        isAligned="centered"
                        pr={h === heads.length - 1 ? '5' : undefined}
                      >
                        {head === 'T' ? (
                          <ColumnHead label="T" title="Total" />
                        ) : (
                          head
                        )}
                      </Th>
                    ))}
                  </Tr>
                </Thead>
                <Tbody>
                  {sides.map(side => (
                    <Tr key={side.town}>
                      <Th scope="row" pl="5">
                        {nick(side)}
                      </Th>
                      {side.shots.map((shots, p) => (
                        <Td key={periods[p]} isAligned="centered">
                          {shots}
                        </Td>
                      ))}
                      <Td isAligned="centered" pr="5">
                        <Strong>{sum(side.shots)}</Strong>
                      </Td>
                    </Tr>
                  ))}
                </Tbody>
              </Table>
            </SectionBox>
            <SectionBox icon="shield-halved" title="Goalies" mt="5">
              {sides.map((side, s) => {
                const faced = sum(sides[1 - s].shots);
                const saves = faced - sides[1 - s].score;
                return (
                  <Flex key={side.town} alignItems="center" gap="3" py="2">
                    <Jersey
                      number={side.goalie.number}
                      tone={townOf(side.town).tone}
                    />
                    <Block mb="0" flexGrow="1">
                      <Paragraph textWeight="semibold">
                        {named(side.goalie)}
                        <Span visibility="sr-only">, {nick(side)}</Span>
                      </Paragraph>
                      <Paragraph textSize="7" textColor="grey">
                        {saves} saves on {faced} shots
                      </Paragraph>
                    </Block>
                    <Title as="p" textSize="4" mb="0">
                      {saveRate(saves, faced)}
                    </Title>
                  </Flex>
                );
              })}
            </SectionBox>
            <SectionBox icon="flag" title="Penalties" mt="5" flush>
              {sheet.penalties.length === 0 && (
                <Paragraph textSize="7" textColor="grey" px="5" pb="4">
                  No penalties in this game.
                </Paragraph>
              )}
              {sheet.penalties.map((penalty, p) => (
                <Block key={`${penalty.period} ${penalty.time} ${p}`} mb="0">
                  {p > 0 && <Divider my="0" />}
                  <Flex alignItems="center" gap="3" px="5" py="2">
                    <Span textSize="7" textColor="grey">
                      {penalty.period} {penalty.time}
                    </Span>
                    <TeamMark team={teamOf(id, penalty.team)} size="small" />
                    <Block mb="0">
                      <Paragraph textWeight="semibold">
                        {named(penalty.player)}
                        <Span visibility="sr-only">
                          , {townOf(penalty.team).nick}
                        </Span>
                      </Paragraph>
                      <Paragraph textSize="7" textColor="grey">
                        {penalty.call}, {penalty.minutes} min
                      </Paragraph>
                    </Block>
                  </Flex>
                </Block>
              ))}
            </SectionBox>
          </Column>
        </Columns>
      </Container>
    </Section>
  );
}
