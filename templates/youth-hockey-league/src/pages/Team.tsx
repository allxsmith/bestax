import { Link, useParams } from 'react-router';
import {
  Avatar,
  Block,
  Button,
  Column,
  Columns,
  Container,
  EmptyState,
  Flex,
  Icon,
  Paragraph,
  Section,
  Span,
  Strong,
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
import { PaleTag } from '../blocks/pale-tones';
import { ColumnHead } from '../blocks/standings';
import { Callout } from '../blocks/auth-kit';
import { ChartPanel } from '../blocks/chart-panel';
import { SectionBox } from '../blocks/section-box';
import { TeamHeader } from '../blocks/team-header';
import { Crumbs } from '../composites/Crumbs.tsx';
import { GameDays } from '../composites/Games.tsx';
import { Jersey } from '../composites/Jersey.tsx';
import { HOLIDAY_CUP } from '../data/content.ts';
import { shortDay, weekday } from '../data/dates.ts';
import {
  LEAGUE,
  POSITIONS,
  groupOf,
  homeOf,
  isGroup,
  isTown,
  rinkOf,
  rosterOf,
  staffOf,
  teamOf,
  townOf,
} from '../data/league.ts';
import {
  gamesOf,
  linesOf,
  isPlayed,
  nextGameOf,
  placeOf,
  recordLine,
  upcomingOf,
} from '../data/season.ts';
import { NotFound } from './NotFound.tsx';

/** The letter a captain or an alternate wears, as a Tag. */
function Letter({ letter }: { letter: 'C' | 'A' }) {
  const captain = letter === 'C';
  return (
    <PaleTag color="warning" title={captain ? 'Captain' : 'Alternate captain'}>
      {letter}
      <Span visibility="sr-only">
        {captain ? ', captain' : ', alternate captain'}
      </Span>
    </PaleTag>
  );
}

export function Team() {
  const params = useParams();
  if (!isGroup(params.group) || !isTown(params.town)) return <NotFound />;
  const id = params.group;
  const group = groupOf(id);
  const town = townOf(params.town);
  const team = teamOf(id, town.id);
  const roster = rosterOf(id, town.id);
  const goalies = roster.filter(player => player.position === 'G').length;
  const place = placeOf(id, town.id);
  const lines = linesOf(id);
  const mine = (game: { home: string; away: string }) =>
    game.home === town.id || game.away === town.id;
  const games = gamesOf(id).filter(mine);
  const next = nextGameOf(id, town.id);
  const coming = upcomingOf(id).filter(mine).slice(0, 2);
  const staff = staffOf(id, town.id);
  // A filled band takes its color's own text color, which a link doesn't follow.
  const onBand = { textColor: town.tone, colorShade: 'invert' } as const;

  const rosterBox = (
    <SectionBox
      icon="users"
      title="Roster"
      note={`${roster.length - goalies} skaters and ${goalies} goalies`}
      flush
    >
      <Table
        isFullwidth
        isHoverable
        isResponsive
        mb="0"
        aria-label={`${team.name} roster`}
        className="frostmere-roster"
      >
        <Thead>
          <Tr>
            <Th pl="5">
              <ColumnHead label="#" title="Jersey number" />
            </Th>
            <Th>Player</Th>
            <Th displayMobile={lines ? 'none' : undefined}>
              <ColumnHead label="Pos" title="Position" />
            </Th>
            {lines && (
              <>
                <Th isAligned="right" displayMobile="none">
                  <ColumnHead label="GP" title="Games played" />
                </Th>
                <Th isAligned="right">
                  <ColumnHead label="G" title="Goals" />
                </Th>
                <Th isAligned="right">
                  <ColumnHead label="A" title="Assists" />
                </Th>
                <Th isAligned="right" className="is-phone-edge">
                  <ColumnHead label="PTS" title="Points" />
                </Th>
                <Th isAligned="right" displayMobile="none" pr="5">
                  <ColumnHead label="PIM" title="Penalty minutes" />
                </Th>
              </>
            )}
          </Tr>
        </Thead>
        <Tbody>
          {roster.map(player => {
            const skater = lines?.skaters.find(line => line.player === player);
            const goalie = lines?.goalies.find(line => line.player === player);
            return (
              <Tr key={player.number}>
                <Td pl="5" isVcentered>
                  <Flex alignItems="center" gap="2">
                    <Jersey
                      number={player.number}
                      tone={player.position === 'G' ? 'dark' : town.tone}
                    />
                    <Span visibility="sr-only">{player.number}</Span>
                  </Flex>
                </Td>
                <Th scope="row" isVcentered>
                  <Flex alignItems="center" gap="2">
                    <span>{player.name}</span>
                    {player.letter && (
                      <Span displayMobile={lines ? 'none' : undefined}>
                        <Letter letter={player.letter} />
                      </Span>
                    )}
                  </Flex>
                  {/* On a phone the position and the letter go under the name. */}
                  {lines && (
                    <Span
                      display="block"
                      displayTablet="none"
                      textSize="7"
                      textWeight="normal"
                      textColor="grey"
                    >
                      {POSITIONS[player.position]}{' '}
                      {player.letter && <Letter letter={player.letter} />}
                    </Span>
                  )}
                </Th>
                <Td isVcentered displayMobile={lines ? 'none' : undefined}>
                  <Span textColor="grey">{POSITIONS[player.position]}</Span>
                </Td>
                {lines && (
                  <>
                    <Td isAligned="right" isVcentered displayMobile="none">
                      {skater?.games ?? goalie?.games}
                    </Td>
                    <Td isAligned="right" isVcentered>
                      {skater ? skater.goals : '–'}
                    </Td>
                    <Td isAligned="right" isVcentered>
                      {skater ? skater.assists : '–'}
                    </Td>
                    <Td isAligned="right" isVcentered className="is-phone-edge">
                      <Strong>{skater ? skater.points : '–'}</Strong>
                    </Td>
                    <Td
                      isAligned="right"
                      isVcentered
                      displayMobile="none"
                      pr="5"
                    >
                      {skater ? skater.penaltyMinutes : '–'}
                    </Td>
                  </>
                )}
              </Tr>
            );
          })}
        </Tbody>
      </Table>
    </SectionBox>
  );

  return (
    <>
      <TeamHeader
        banded
        team={team}
        title={town.nick}
        eyebrow={`${town.name} · ${group.label}`}
        crumbs={
          <Crumbs
            on={town.tone}
            items={[
              ['Teams', `/teams/${id}`],
              [group.label, `/teams/${id}`],
              [town.nick],
            ]}
          />
        }
        tags={
          place ? (
            <>
              <Tag color="dark">
                {place.place} in {group.label}
              </Tag>
              <Tag color="dark">
                {recordLine(place.row)} · {place.row.points} pts
              </Tag>
            </>
          ) : (
            <Tag color="dark">{group.note}</Tag>
          )
        }
        facts={[
          { icon: 'users', text: `${roster.length} players` },
          {
            icon: 'location-dot',
            text: (
              <Link to={`/rinks#${town.rink}`}>
                <Span {...onBand} textTransform="underlined">
                  {homeOf(town)}
                </Span>
              </Link>
            ),
          },
          { icon: 'clipboard-user', text: `Coach ${town.coaches[id]}` },
        ]}
        next={
          next && {
            label: 'Next game',
            lead: next.home === town.id ? 'vs' : 'at',
            opponent: teamOf(id, next.home === town.id ? next.away : next.home),
            when: `${weekday(next.date)}, ${next.time}`,
            venue: [rinkOf(next.rink).name, next.rinkDetail?.split(' · ')[0]]
              .filter(Boolean)
              .join(', '),
          }
        }
        renderVenue={venue => <Link to={`/rinks#${next?.rink}`}>{venue}</Link>}
      />
      <Section pt="5">
        <Container>
          <Tabs>
            <Tabs.List aria-label={`${team.name}: roster, schedule and stats`}>
              <Tabs.Tab index={0}>
                <Icon name="users" />
                <span>Roster</span>
              </Tabs.Tab>
              <Tabs.Tab index={1}>
                <Icon name="calendar-days" />
                <span>Schedule</span>
              </Tabs.Tab>
              {group.scored && (
                <Tabs.Tab index={2}>
                  <Icon name="chart-simple" />
                  <span>Stats</span>
                </Tabs.Tab>
              )}
            </Tabs.List>
            <Tabs.Content className="frostmere-panels">
              <Tabs.Content.Item index={0}>
                <Columns>
                  <Column sizeDesktop="two-thirds">
                    {rosterBox}
                    <Callout icon="shield-heart" tone="primary" mt="5" mb="0">
                      Players show as a first name and last initial, with no
                      photos. A family can ask the league office to leave a name
                      off the site altogether, and the roster shows the number
                      alone.
                      {!group.scored &&
                        ` ${group.label} keeps no scores or stats, so its roster has none.`}
                    </Callout>
                  </Column>
                  <Column>
                    <SectionBox icon="clipboard-user" title="Coaches and staff">
                      {staff.map(person => (
                        <Flex
                          key={person.name}
                          alignItems="center"
                          gap="3"
                          mb="3"
                        >
                          <Avatar
                            color="primary"
                            name={person.name}
                            size={40}
                            aria-hidden
                          />
                          <Block mb="0">
                            <Paragraph textWeight="semibold">
                              {person.name}
                            </Paragraph>
                            <Paragraph textSize="7" textColor="grey">
                              {person.role}
                            </Paragraph>
                          </Block>
                        </Flex>
                      ))}
                      <Button
                        as="a"
                        href={`mailto:${town.id}@frostmere.example?subject=${group.label} ${town.nick}`}
                        isFullwidth
                        mt="2"
                      >
                        <Icon name="envelope" />
                        <span>Message the team manager</span>
                      </Button>
                    </SectionBox>
                    <SectionBox
                      icon="calendar-days"
                      title="Coming up"
                      mt="5"
                      flush
                    >
                      {[
                        ...coming.slice(0, 1).map(game => ({
                          key: game.id,
                          date: shortDay(game.date),
                          time: game.time,
                          what: `${game.home === town.id ? 'vs' : 'at'} ${teamOf(id, game.home === town.id ? game.away : game.home).name}`,
                          where: rinkOf(game.rink).name,
                        })),
                        {
                          key: 'cup',
                          date: shortDay(HOLIDAY_CUP.first),
                          time: 'Three days',
                          what: group.scored
                            ? 'Holiday Cup, pool games'
                            : 'Holiday Cup festival',
                          where: rinkOf(HOLIDAY_CUP.rink).name,
                        },
                        ...coming.slice(1).map(game => ({
                          key: game.id,
                          date: shortDay(game.date),
                          time: game.time,
                          what: `${game.home === town.id ? 'vs' : 'at'} ${teamOf(id, game.home === town.id ? game.away : game.home).name}`,
                          where: rinkOf(game.rink).name,
                        })),
                      ].map((item, i) => (
                        <Flex
                          key={item.key}
                          gap="4"
                          px="5"
                          py="3"
                          style={{
                            background:
                              i % 2
                                ? 'var(--bulma-scheme-main-bis)'
                                : undefined,
                          }}
                        >
                          <Block mb="0" flexShrink="0">
                            <Paragraph textSize="7" textWeight="semibold">
                              {item.date}
                            </Paragraph>
                            <Paragraph textSize="7" textColor="grey">
                              {item.time}
                            </Paragraph>
                          </Block>
                          <Block mb="0">
                            <Paragraph textSize="7" textWeight="medium">
                              {item.what}
                            </Paragraph>
                            <Paragraph textSize="7" textColor="grey">
                              {item.where}
                            </Paragraph>
                          </Block>
                        </Flex>
                      ))}
                    </SectionBox>
                  </Column>
                </Columns>
              </Tabs.Content.Item>
              <Tabs.Content.Item index={1}>
                <GameDays
                  games={[...games].sort(
                    (a, b) =>
                      // What is still to play first, soonest first, then
                      // what is played, newest first.
                      Number(isPlayed(a)) - Number(isPlayed(b)) ||
                      (isPlayed(a) ? b.number - a.number : a.number - b.number)
                  )}
                />
              </Tabs.Content.Item>
              {group.scored && place && (
                <Tabs.Content.Item index={2}>
                  <Columns>
                    <Column sizeDesktop="two-thirds">
                      <ChartPanel
                        icon="chart-line"
                        title="Points over the season"
                        note="Two for a win, one for a tie"
                        figure={place.row.points}
                        figureLabel={`points after ${place.row.played} of ${LEAGUE.rounds} games`}
                      >
                        <LineChart
                          label={`${team.name}: points after each game`}
                          data={place.row.climb.map((points, g) => ({
                            game: `${g + 1}`,
                            points,
                          }))}
                          dataKey="game"
                          series={[
                            {
                              name: 'points',
                              label: 'Points',
                              color: 'primary',
                            },
                          ]}
                          height={280}
                        />
                      </ChartPanel>
                    </Column>
                    <Column>
                      <SectionBox icon="chart-simple" title="The season so far">
                        {[
                          [
                            'Record',
                            recordLine(place.row),
                            'wins, losses, ties',
                          ],
                          ['Goals for', place.row.goalsFor, ''],
                          ['Goals against', place.row.goalsAgainst, ''],
                          [
                            'Penalty minutes a game',
                            (
                              place.row.penaltyMinutes / place.row.played
                            ).toFixed(1),
                            '',
                          ],
                        ].map(([label, value, hint]) => (
                          <Flex
                            key={label}
                            justifyContent="space-between"
                            alignItems="baseline"
                            py="2"
                          >
                            <Span>
                              {label}
                              {hint && (
                                <Span textSize="7" textColor="grey">
                                  {' '}
                                  ({hint})
                                </Span>
                              )}
                            </Span>
                            <Strong>{value}</Strong>
                          </Flex>
                        ))}
                      </SectionBox>
                    </Column>
                  </Columns>
                </Tabs.Content.Item>
              )}
            </Tabs.Content>
          </Tabs>
          {games.length === 0 && (
            <EmptyState
              title="No games yet"
              description="The schedule is on its way."
            />
          )}
        </Container>
      </Section>
    </>
  );
}
