// A game's head: the two teams with large marks round a big score, a line
// under each name and a "Won" tag on the winner, then a tinted row of facts
// (its date, its venue, its board or sheet), then the line score in a table
// whose last column is the total. A game that isn't played shows "vs" and
// its status where the score will be.
import type { ComponentProps, ReactNode } from 'react';
import {
  Block,
  Box,
  Divider,
  Flex,
  Icon,
  Span,
  Table,
  Tag,
  Tbody,
  Td,
  Th,
  Thead,
  Title,
  Tr,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { TeamMark, TeamName, useLeague, type LeagueTeam } from '../league-kit';
import './scoreboard.css';

export interface ScoreboardFact {
  /** A Font Awesome name: "calendar", "location-dot". */
  icon: string;
  text: ReactNode;
}

export interface ScoreboardLine {
  team: LeagueTeam;
  /** A figure for each of `lineHeads`, the total last. */
  cells: ReactNode[];
  /** Draws the team's name semibold. */
  won?: boolean;
}

export interface ScoreboardProps extends Omit<
  ComponentProps<typeof Box>,
  'title' | 'children'
> {
  home: LeagueTeam;
  away: LeagueTeam;
  /** The score. A game with both shows it, and one without shows `versus`. */
  homeScore?: number;
  awayScore?: number;
  /** A line under each name: a record, the bags it throws, "Visitors". */
  homeNote?: ReactNode;
  awayNote?: ReactNode;
  /** A small word under the score, saying what it counts: "Games". */
  scoreLabel?: ReactNode;
  /** Under that, where the game stands: a Tag saying "Final" or "Live". */
  status?: ReactNode;
  /** A game still on: it shows its score, and nobody has won yet. */
  isLive?: boolean;
  /** What the winner's tag says. */
  wonLabel?: string;
  /** What stands between the teams before the game. */
  versus?: ReactNode;
  /** The game's facts, each after its icon. */
  facts?: ScoreboardFact[];
  /** The line score's headings, the total last: "1st", "2nd", "3rd", "T". */
  lineHeads?: string[];
  /** A row for each team. Left out, there is no table. */
  lineRows?: ScoreboardLine[];
  /** The heading over the teams in the line score. */
  teamLabel?: string;
  /** What the line score is called to a screen reader. */
  label?: string;
  /** A heading only a screen reader gets, for a page the scoreboard heads. */
  title?: ReactNode;
  /** That heading's level. */
  level?: 'h1' | 'h2' | 'h3';
}

function Side({
  team,
  side,
  note,
  won,
  wonLabel,
}: {
  team: LeagueTeam;
  side: 'home' | 'away';
  note?: ReactNode;
  won: boolean;
  wonLabel: string;
}) {
  const { renderTeam } = useLeague();
  return (
    <Flex
      className={`league-scoreboard-side is-${side}`}
      alignItems="center"
      columnGap="2"
      rowGap="1"
    >
      <Span flexShrink="0" display="inline-flex">
        <TeamMark team={team} size="large" />
      </Span>
      <Block className="league-scoreboard-words" mb="0">
        {/* A Title, so a template's title font reaches the name. */}
        <Title as="p" textSize="4" textSizeMobile="6" mb="0">
          {renderTeam(team, team.name)}
        </Title>
        {(note || won) && (
          <Flex
            className="league-scoreboard-note"
            alignItems="center"
            flexWrap="wrap"
            gap="0.5"
            mt="1"
          >
            {note && (
              <Span textSize="7" textColor="grey">
                {note}
              </Span>
            )}
            {won && (
              <Tag backgroundColor="success" backgroundColorShade="soft">
                <Span
                  display="inline-flex"
                  alignItems="center"
                  gap="0.5"
                  textColor="success"
                  colorShade="on-scheme"
                >
                  <Icon name="trophy" size="small" />
                  <Span>{wonLabel}</Span>
                </Span>
              </Tag>
            )}
          </Flex>
        )}
      </Block>
    </Flex>
  );
}

export function Scoreboard({
  home,
  away,
  homeScore,
  awayScore,
  homeNote,
  awayNote,
  scoreLabel,
  status,
  isLive = false,
  wonLabel = 'Won',
  versus = 'vs',
  facts = [],
  lineHeads = [],
  lineRows = [],
  teamLabel = 'Team',
  label = 'Line score',
  title,
  level = 'h2',
  className,
  ...box
}: ScoreboardProps) {
  const played = homeScore !== undefined && awayScore !== undefined;
  const over = played && !isLive;
  const total = lineHeads.length - 1;
  return (
    <Box
      className={['league-scoreboard', className].filter(Boolean).join(' ')}
      p="0"
      mb="0"
      overflow="clip"
      {...box}
    >
      {title && (
        <Title as={level} visibility="sr-only">
          {title}
        </Title>
      )}
      <Block
        className="league-scoreboard-head"
        display="grid"
        columnGap="1"
        py="5"
        mb="0"
      >
        <Side
          team={home}
          side="home"
          note={homeNote}
          won={over && homeScore > awayScore}
          wonLabel={wonLabel}
        />
        <Flex flexDirection="column" alignItems="center" gap="1">
          {played ? (
            // A Title too, for the template's title font.
            <Title
              as="p"
              className="league-scoreboard-score"
              textSize="1"
              textSizeMobile="3"
              mb="0"
            >
              <Span aria-hidden>
                {homeScore}
                <Span textColor="grey" mx="2">
                  –
                </Span>
                {awayScore}
              </Span>
              <Span visibility="sr-only">
                {home.name} {homeScore}, {away.name} {awayScore}
              </Span>
            </Title>
          ) : (
            <Span textSize="4" textWeight="medium" textColor="grey">
              {versus}
            </Span>
          )}
          {scoreLabel && (
            <Span
              textSize="7"
              textWeight="medium"
              textTransform="uppercase"
              textColor="grey"
            >
              {scoreLabel}
            </Span>
          )}
          {status}
        </Flex>
        <Side
          team={away}
          side="away"
          note={awayNote}
          won={over && awayScore > homeScore}
          wonLabel={wonLabel}
        />
      </Block>
      {facts.length > 0 && (
        <>
          <Divider my="0" />
          <Box
            bgColor="scheme-main-bis"
            shadow="shadowless"
            radius="radiusless"
            px="5"
            py="3"
            mb="0"
          >
            <Flex
              as="ul"
              role="list"
              justifyContent="center"
              flexWrap="wrap"
              columnGap="3"
              rowGap="0.5"
            >
              {facts.map((fact, k) => (
                <li key={k}>
                  <Span display="inline-flex" alignItems="center" gap="0.5">
                    <Icon name={fact.icon} textSize="7" textColor="grey" />
                    <Span>{fact.text}</Span>
                  </Span>
                </li>
              ))}
            </Flex>
          </Box>
        </>
      )}
      {lineRows.length > 0 && (
        <>
          <Divider my="0" />
          <Table
            className="league-scoreboard-lines"
            isFullwidth
            isResponsive
            aria-label={label}
            mb="0"
          >
            <Thead>
              <Tr>
                <Th pl="5" textSizeMobile="7">
                  {teamLabel}
                </Th>
                {lineHeads.map((head, c) => (
                  <Th
                    key={c}
                    isAligned="centered"
                    textSizeMobile="7"
                    className={
                      c === total ? 'league-scoreboard-total' : undefined
                    }
                  >
                    {head}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {lineRows.map(row => (
                <Tr key={row.team.id}>
                  <Th scope="row" isVcentered pl="5" textWeight="normal">
                    {/* A phone has room for the mark alone. */}
                    <Span displayTablet="none">
                      <TeamMark team={row.team} size="small" />
                      <Span visibility="sr-only">{row.team.name}</Span>
                    </Span>
                    <Span displayMobile="none">
                      <TeamName team={row.team} isStrong={row.won ?? false} />
                    </Span>
                  </Th>
                  {row.cells.map((cell, c) => (
                    <Td
                      key={c}
                      isVcentered
                      isAligned="centered"
                      className={
                        c === total ? 'league-scoreboard-total' : undefined
                      }
                    >
                      {c === total ? (
                        <Span textWeight="bold">{cell}</Span>
                      ) : (
                        cell
                      )}
                    </Td>
                  ))}
                </Tr>
              ))}
            </Tbody>
          </Table>
        </>
      )}
    </Box>
  );
}
