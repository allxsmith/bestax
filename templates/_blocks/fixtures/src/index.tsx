// One day's games in a box: a tinted head with the day's title, a tag and a
// note, then each fixture with its time, the two teams round the score or a
// status, and where it is played. Once a game is played its winner is
// semibold and its loser grey. In a list too narrow for one row, a phone's, a
// tablet's or a column's, each fixture stacks, and so does a stacked list at
// any width.
import { useId, type ComponentProps, type ReactNode } from 'react';
import {
  Block,
  Box,
  Divider,
  Flex,
  Icon,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { TeamMark, useLeague, type LeagueTeam } from '../league-kit';
import './fixtures.css';

export interface Fixture {
  id: string;
  /** When it starts, as it's shown: "7:00 PM". */
  time: string;
  /** What the game is, beside its time: "Semifinal 1", "Board 3". */
  label?: ReactNode;
  home: LeagueTeam;
  away: LeagueTeam;
  /** The score, once it's played. A game with both is played. */
  homeScore?: number;
  awayScore?: number;
  /**
   * Under the score once it's played ("Final", "OT"). Before that it stands
   * where the score will, in place of `versus`: a Tag saying "Postponed".
   */
  status?: ReactNode;
  /** Where it is played. */
  venue: string;
  /** A line under the venue: "Boards 1 & 2", "Sheet A". */
  venueDetail?: ReactNode;
  /** A line of warning under that, such as a snow delay. */
  warning?: ReactNode;
}

export interface FixturesProps extends Omit<
  ComponentProps<typeof Box>,
  'title' | 'children'
> {
  /** The day, or the round: a heading at `level`. */
  title: ReactNode;
  /** Something after the title, such as a Tag saying "Tomorrow". */
  tag?: ReactNode;
  /** A line at the head's other end, such as the venue and the first start. */
  note?: ReactNode;
  /** The heading's level, under the page's own `h1`. */
  level?: 'h2' | 'h3' | 'h4';
  /** The day's games, in order. */
  fixtures: Fixture[];
  /** What stands between two teams that haven't played. */
  versus?: ReactNode;
  /** The score as it's shown, to make it a link to its game with a router's `Link`. */
  renderScore?: (fixture: Fixture, score: ReactNode) => ReactNode;
  /** The venue's name as it's shown, to make it a link. */
  renderVenue?: (fixture: Fixture, name: ReactNode) => ReactNode;
  /** Stacks each fixture at every width. A narrow list stacks on its own. */
  stacked?: boolean;
  /** What shows under the head with no fixtures, such as an `EmptyState`. */
  empty?: ReactNode;
}

function Side({
  team,
  side,
  played,
  won,
  lost,
}: {
  team: LeagueTeam;
  side: 'home' | 'away';
  played: boolean;
  won: boolean;
  lost: boolean;
}) {
  const { renderTeam } = useLeague();
  const name = renderTeam(team, team.name);
  // Before a game both names are semibold. After it only the winner's is,
  // and a tie leaves both plain.
  const strong = won || !played;
  return (
    <Flex
      className={`league-fixture-team is-${side}`}
      alignItems="center"
      gap="1"
    >
      <Span flexShrink="0" display="inline-flex">
        <TeamMark team={team} size="small" />
      </Span>
      {strong ? (
        <Strong className="league-fixture-name">{name}</Strong>
      ) : (
        <Span
          className="league-fixture-name"
          textColor={lost ? 'grey' : undefined}
        >
          {name}
        </Span>
      )}
      {won && <Span visibility="sr-only">, won</Span>}
    </Flex>
  );
}

export function Fixtures({
  title,
  tag,
  note,
  level = 'h2',
  fixtures,
  versus = 'vs',
  renderScore = (_fixture, score) => score,
  renderVenue = (_fixture, name) => name,
  stacked = false,
  empty,
  className,
  ...box
}: FixturesProps) {
  const headingId = useId();
  return (
    <Box
      className={['league-fixtures', stacked && 'is-stacked', className]
        .filter(Boolean)
        .join(' ')}
      p="0"
      mb="0"
      overflow="clip"
      {...box}
    >
      <Box
        bgColor="scheme-main-bis"
        shadow="shadowless"
        radius="radiusless"
        display="flex"
        justifyContent="space-between"
        alignItems="center"
        flexWrap="wrap"
        columnGap="2"
        rowGap="0.5"
        px="5"
        py="3"
        mb="0"
      >
        <Flex alignItems="center" flexWrap="wrap" gap="1">
          {/* A Title's size sets its heading level, so the size comes from
              the text-size helper and the level from `level`. */}
          <Title as={level} id={headingId} textSize="6" mb="0">
            {title}
          </Title>
          {tag}
        </Flex>
        {note && (
          <Paragraph textSize="7" textColor="grey">
            {note}
          </Paragraph>
        )}
      </Box>
      {fixtures.length === 0 && empty && (
        <>
          <Divider my="0" />
          {empty}
        </>
      )}
      {fixtures.length > 0 && (
        <Flex
          as="ul"
          role="list"
          flexDirection="column"
          aria-labelledby={headingId}
        >
          {fixtures.map(fixture => {
            const { home, away, homeScore, awayScore } = fixture;
            const played = homeScore !== undefined && awayScore !== undefined;
            const homeWon = played && homeScore > awayScore;
            const awayWon = played && awayScore > homeScore;
            return (
              <li key={fixture.id}>
                <Divider my="0" />
                <Block
                  className="league-fixture"
                  display="grid"
                  columnGap="2"
                  rowGap="1"
                  px="5"
                  py="3"
                  mb="0"
                >
                  <Flex
                    className="league-fixture-when"
                    alignItems="baseline"
                    columnGap="1"
                  >
                    <Strong>{fixture.time}</Strong>
                    {fixture.label && (
                      <Span textSize="7" textColor="grey">
                        {fixture.label}
                      </Span>
                    )}
                  </Flex>
                  <Side
                    team={home}
                    side="home"
                    played={played}
                    won={homeWon}
                    lost={awayWon}
                  />
                  <Flex
                    className="league-fixture-score"
                    justifyContent="center"
                    alignItems="center"
                  >
                    {played ? (
                      <Box
                        bgColor="scheme-main-ter"
                        shadow="shadowless"
                        radius="normal"
                        display="flex"
                        flexDirection="column"
                        alignItems="center"
                        px="3"
                        py="1"
                        mb="0"
                      >
                        <Strong>
                          {renderScore(
                            fixture,
                            <>
                              <Span aria-hidden>
                                {homeScore} – {awayScore}
                              </Span>
                              <Span visibility="sr-only">
                                {home.name} {homeScore}, {away.name} {awayScore}
                              </Span>
                            </>
                          )}
                        </Strong>
                        {fixture.status && (
                          <Span
                            textSize="7"
                            textWeight="semibold"
                            textTransform="uppercase"
                            textColor="grey"
                          >
                            {fixture.status}
                          </Span>
                        )}
                      </Box>
                    ) : (
                      (fixture.status ?? (
                        <Span textSize="7" textWeight="medium" textColor="grey">
                          {versus}
                        </Span>
                      ))
                    )}
                  </Flex>
                  <Side
                    team={away}
                    side="away"
                    played={played}
                    won={awayWon}
                    lost={homeWon}
                  />
                  <Flex
                    className="league-fixture-venue"
                    alignItems="flex-start"
                    gap="0.5"
                  >
                    <Icon name="location-dot" textSize="7" textColor="grey" />
                    <Block mb="0">
                      <Span visibility="sr-only">At </Span>
                      {renderVenue(fixture, fixture.venue)}
                      {fixture.venueDetail && (
                        <Span display="block" textSize="7" textColor="grey">
                          {fixture.venueDetail}
                        </Span>
                      )}
                      {fixture.warning && (
                        <Span
                          display="block"
                          textSize="7"
                          textWeight="medium"
                          textColor="warning"
                          colorShade="on-scheme"
                        >
                          {fixture.warning}
                        </Span>
                      )}
                    </Block>
                  </Flex>
                </Block>
              </li>
            );
          })}
        </Flex>
      )}
    </Box>
  );
}
