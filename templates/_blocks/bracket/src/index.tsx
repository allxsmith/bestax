// A single-elimination bracket: each round a column of matches, joined by
// lines to the match its winners meet in, with the champion's place in a
// last column. A match is a small card of two rows, each a seed, the team's
// mark and name and its score, the winner marked. On a phone the rounds are
// tabs and show one at a time, with the champion under them.
import { useId, type CSSProperties, type ReactNode } from 'react';
import {
  Block,
  Box,
  Divider,
  Flex,
  Icon,
  ListItem,
  Paragraph,
  ScrollArea,
  Span,
  Tabs,
  Title,
  UnorderedList,
} from '@allxsmith/bestax-bulma';
import '@fortawesome/fontawesome-free/css/all.min.css';
import { TeamMark, useLeague, type LeagueTeam } from '../league-kit';
import './bracket.css';

/** One side of a match. */
export interface BracketSlot {
  /** The team in it. Left out, the slot waits for one and shows `placeholder`. */
  team?: LeagueTeam;
  /** Its seed, short: "M1". */
  seed?: string;
  /** What it scored, once the match is played or under way. */
  score?: ReactNode;
  /** `true` for the side that won and `false` for the one that lost. Left out, the match isn't decided. */
  won?: boolean;
  /** What an empty slot says, such as "Winner of semifinal 1". */
  placeholder?: string;
}

export interface BracketMatch {
  id: string;
  top: BracketSlot;
  bottom: BracketSlot;
  /** A line over the card, such as when and where it's played. */
  note?: ReactNode;
  /** Marks a match being played, with a dot before its note. */
  live?: boolean;
}

export interface BracketRound {
  id: string;
  /** What the round is called: "Semifinals". */
  name: string;
  /** When it's played, under its name. */
  when?: ReactNode;
  /** Its matches, top to bottom. Each pair feeds one match of the next round. */
  matches: BracketMatch[];
}

export interface BracketProps {
  /** What the bracket is called to a screen reader, such as "Fall playoffs bracket". */
  label: string;
  /** The rounds, first to last, each with half the matches of the one before. */
  rounds: BracketRound[];
  /** What sits after the last round, such as a box with a trophy and the winner's name. */
  champion?: ReactNode;
  /** The heading over `champion`. */
  championLabel?: string;
  /** The round a phone opens on, by its `id`. Left out, the first. */
  defaultRound?: string;
  /** The heading level of each round's name. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** What a screen reader hears for the winner's caret. */
  winnerLabel?: string;
  /** What a screen reader hears for a live match's dot. */
  liveLabel?: string;
  /** A score as it's shown, to make it a link to its game with a router's `Link`. */
  renderScore?: (
    match: BracketMatch,
    slot: BracketSlot,
    score: ReactNode
  ) => ReactNode;
}

type Shared = Pick<BracketProps, 'renderScore'> & {
  winnerLabel: string;
  liveLabel: string;
};

/** One side of a match: its seed, the team or what it waits for, its score, and the winner's caret. */
function SlotRow({
  match,
  slot,
  renderScore,
  winnerLabel,
}: Shared & { match: BracketMatch; slot: BracketSlot }) {
  const { renderTeam } = useLeague();
  const won = slot.won === true;
  const lost = slot.won === false;
  return (
    <Flex
      className="league-bracket-slot"
      alignItems="center"
      gap="1"
      px="3"
      bgColor={won ? 'success' : undefined}
      backgroundColorShade={won ? 'soft' : undefined}
    >
      <Span
        className="league-bracket-seed"
        textSize="7"
        textWeight="semibold"
        textColor="grey"
        flexShrink="0"
      >
        {slot.seed}
      </Span>
      {slot.team ? (
        <>
          <TeamMark team={slot.team} size="small" isFaded={lost} />
          <Span
            className="league-bracket-name"
            textWeight={won ? 'bold' : lost ? undefined : 'semibold'}
            textColor={lost ? 'grey' : undefined}
          >
            {renderTeam(slot.team, slot.team.name)}
          </Span>
        </>
      ) : (
        <Span
          className="league-bracket-name"
          textColor="grey"
          textTransform="italic"
        >
          {slot.placeholder}
        </Span>
      )}
      {slot.score !== undefined && (
        <Span
          textWeight={won ? 'bold' : undefined}
          textColor={won ? undefined : 'grey'}
          flexShrink="0"
        >
          {renderScore ? renderScore(match, slot, slot.score) : slot.score}
        </Span>
      )}
      {won && (
        <>
          <Icon
            name="caret-left"
            size="small"
            textColor="success"
            colorShade="on-scheme"
            aria-hidden
          />
          <Span visibility="sr-only">{winnerLabel}</Span>
        </>
      )}
    </Flex>
  );
}

/** A match: its note over a bordered card of its two sides. */
function MatchCard({ match, ...shared }: Shared & { match: BracketMatch }) {
  return (
    <Block className="league-bracket-match" mb="0">
      {(match.note || match.live) && (
        <Paragraph
          className="league-bracket-note"
          textSize="7"
          textWeight="medium"
          textColor="grey"
        >
          {match.live && (
            <>
              <Span
                className="league-bracket-live"
                display="inline-block"
                bgColor="danger"
                radius="rounded"
                mr="1"
                aria-hidden
              />
              <Span visibility="sr-only">{shared.liveLabel} </Span>
            </>
          )}
          {match.note}
        </Paragraph>
      )}
      <Box
        className="league-bracket-card"
        p="0"
        mb="0"
        overflow="hidden"
        hasShadow={false}
      >
        <SlotRow match={match} slot={match.top} {...shared} />
        <Divider my="0" />
        <SlotRow match={match} slot={match.bottom} {...shared} />
      </Box>
    </Block>
  );
}

export function Bracket({
  label,
  rounds,
  champion,
  championLabel = 'Champion',
  defaultRound,
  level = 3,
  winnerLabel = 'Winner',
  liveLabel = 'Live',
  renderScore,
}: BracketProps) {
  const shared = { renderScore, winnerLabel, liveLabel };
  const heading = `h${level}` as const;
  // Two brackets on a page may name a round alike, so each heading's id
  // starts with the bracket's own.
  const baseId = useId();
  const first = Math.max(
    0,
    rounds.findIndex(round => round.id === defaultRound)
  );
  return (
    <>
      {/* From a tablet up: the rounds side by side, in a box that scrolls
          sideways when they don't fit. */}
      <ScrollArea
        className="league-bracket"
        orientation="horizontal"
        aria-label={label}
        displayMobile="none"
      >
        <Block
          className="league-bracket-rounds"
          display="grid"
          pb="2"
          mb="0"
          style={{ '--league-bracket-count': rounds.length } as CSSProperties}
        >
          {rounds.map(round => (
            <Block
              key={round.id}
              as="section"
              className="league-bracket-round"
              display="grid"
              mb="0"
              aria-labelledby={`${baseId}-${round.id}`}
            >
              <Block mb="3">
                <Title
                  as={heading}
                  id={`${baseId}-${round.id}`}
                  textSize="6"
                  mb="0"
                >
                  {round.name}
                </Title>
                {round.when && (
                  <Paragraph textSize="7" textColor="grey">
                    {round.when}
                  </Paragraph>
                )}
              </Block>
              <UnorderedList className="league-bracket-matches">
                {round.matches.map(match => (
                  <ListItem
                    key={match.id}
                    className="league-bracket-tie"
                    py="5"
                  >
                    <MatchCard match={match} {...shared} />
                  </ListItem>
                ))}
              </UnorderedList>
            </Block>
          ))}
          {champion && (
            <Block className="league-bracket-champion" display="grid" mb="0">
              <Title as={heading} textSize="6" mb="3">
                {championLabel}
              </Title>
              <Flex alignItems="center">{champion}</Flex>
            </Block>
          )}
        </Block>
      </ScrollArea>
      {/* On a phone: a tab per round, one round at a time. */}
      <Block className="league-bracket-phone" displayTablet="none" mb="0">
        <Tabs defaultValue={first}>
          <Tabs.List aria-label={label}>
            {rounds.map((round, r) => (
              <Tabs.Tab key={round.id} index={r}>
                {round.name}
              </Tabs.Tab>
            ))}
          </Tabs.List>
          <Tabs.Content className="league-bracket-panels">
            {rounds.map((round, r) => (
              <Tabs.Content.Item key={round.id} index={r}>
                {round.when && (
                  <Paragraph textSize="7" textColor="grey" mb="4">
                    {round.when}
                  </Paragraph>
                )}
                <UnorderedList>
                  {round.matches.map(match => (
                    <ListItem key={match.id} mb="4">
                      <MatchCard match={match} {...shared} />
                    </ListItem>
                  ))}
                </UnorderedList>
              </Tabs.Content.Item>
            ))}
          </Tabs.Content>
        </Tabs>
        {champion && (
          <>
            <Title as={heading} textSize="6" mb="3">
              {championLabel}
            </Title>
            {champion}
          </>
        )}
      </Block>
    </>
  );
}
