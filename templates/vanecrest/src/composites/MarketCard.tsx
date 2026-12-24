// A market in a list: a card for the grid, a row for the list view, and a
// short line for a panel.
import type { ReactNode } from 'react';
import { Link as RouterLink } from 'react-router';
import {
  Badge,
  Block,
  Box,
  Flex,
  Icon,
  Link,
  Paragraph,
  Span,
  Strong,
  Title,
} from '@allxsmith/bestax-bulma';
import { useAccount, useChances, useMoved } from '../account.ts';
import { StatusTag } from '../blocks/fintech-kit';
import { shortDate } from '../data/dates.ts';
import {
  isGroup,
  outcomeName,
  volumeOf,
  type Market,
} from '../data/markets.ts';
import { titleOf, volume } from './format.ts';
import {
  ChanceRing,
  Points,
  SideTag,
  TopicTile,
  WatchButton,
  YesNo,
  marketPath,
} from './marks.tsx';

export const MarketLink = ({ market }: { market: Market }) => (
  <Link as={RouterLink} to={marketPath(market)} textColor="inherit">
    {titleOf(market)}
  </Link>
);

/** How many people have said something, the visitor included. */
export function useComments(market: Market) {
  const own = useAccount()?.comments.filter(c => c.market === market.id);
  return market.comments.length + (own?.length ?? 0);
}

/** When it closes, what it has traded and how much is said about it. */
function Meta({ market }: { market: Market }) {
  const comments = useComments(market);
  const { live, result, closes } = market;
  return (
    <Flex
      alignItems="center"
      gap="1.5"
      flexGrow="1"
      flexWrap="wrap"
      textSize="7"
      textColor="grey"
    >
      {live ? (
        <StatusTag color="danger">
          <Badge dot color="danger" mr="1" /> Live
        </StatusTag>
      ) : (
        <Span>
          <Icon name={result ? 'flag-checkered' : 'clock'} size="small" />{' '}
          {shortDate(closes)}
        </Span>
      )}
      <Span>{volume(volumeOf(market))} vol</Span>
      <Span>
        <Icon name="comment" variant="regular" size="small" /> {comments}
        <Span visibility="sr-only"> comments</Span>
      </Span>
    </Flex>
  );
}

/** How a market that is over came out: Yes, No, or the answer that won. */
export function ResultTag({ market }: { market: Market }) {
  const { result } = market;
  if (!result) return null;
  const name = result.yes ? outcomeName(market, result.yes) : undefined;
  return name ? (
    <StatusTag color="success">{name}</StatusTag>
  ) : (
    <SideTag side={result.yes ? 'yes' : 'no'} />
  );
}

/** A market's answers, the likeliest first, with a Yes and a No for each. */
function Answers({ market, chances }: { market: Market; chances: number[] }) {
  const rows = market.outcomes
    .map((outcome, at) => ({ ...outcome, chance: chances[at] }))
    .sort((a, b) => b.chance - a.chance);
  const SHOWN = 2;
  return (
    <Flex as="ul" role="list" flexDirection="column" gap="1">
      {rows.slice(0, SHOWN).map(({ id, name, chance }) => (
        <li key={id}>
          <Flex alignItems="center" gap="1">
            <Span flexGrow="1" textSize="7">
              {name}
            </Span>
            <Strong textSize="7">{chance}%</Strong>
            <Block mb="0">
              <YesNo
                bare
                chance={chance}
                about={name}
                size="small"
                to={side => marketPath(market, { side, outcome: id })}
              />
            </Block>
          </Flex>
        </li>
      ))}
      <li>
        <Block mb="0" textSize="7">
          <Link as={RouterLink} to={marketPath(market)}>
            {rows.length - SHOWN} more
          </Link>
        </Block>
      </li>
    </Flex>
  );
}

export function MarketCard({ market }: { market: Market }) {
  const chances = useChances(market);
  const group = isGroup(market);
  return (
    <Box
      role="article"
      p="0"
      mb="0"
      display="flex"
      flexDirection="column"
      style={{ height: '100%' }}
    >
      <Flex gap="1.5" alignItems="flex-start" px="4" pt="4" pb="3">
        <TopicTile market={market} />
        <Title as="h3" textSize="6" mb="0" flexGrow="1">
          <MarketLink market={market} />
        </Title>
        {!group && !market.result && <ChanceRing value={chances[0]} />}
      </Flex>
      {/* The prices sit at the foot, level across a row of cards. */}
      <Block px="4" pb="4" mt="auto" mb="0">
        {market.result ? (
          <Paragraph>
            Resolved <ResultTag market={market} />
          </Paragraph>
        ) : group ? (
          <Answers market={market} chances={chances} />
        ) : (
          <YesNo
            chance={chances[0]}
            about={market.title}
            to={side => marketPath(market, { side })}
          />
        )}
      </Block>
      <Flex
        alignItems="center"
        px="4"
        py="2"
        style={{
          background: 'var(--bulma-scheme-main-bis)',
          borderRadius: '0 0 var(--bulma-box-radius) var(--bulma-box-radius)',
        }}
      >
        <Meta market={market} />
        <WatchButton market={market} size="small" />
      </Flex>
    </Box>
  );
}

/** The same market as a row, for the list view. */
export function MarketRow({ market }: { market: Market }) {
  const chances = useChances(market);
  const moves = useMoved(market);
  const top = chances.indexOf(Math.max(...chances));
  const name = outcomeName(market, market.outcomes[top].id);
  return (
    <li>
      <Flex alignItems="center" gap="1.5" flexWrap="wrap" px="4" py="3">
        <TopicTile market={market} />
        <Block mb="0" flexGrow="1" style={{ flexBasis: '14rem' }}>
          <Title as="h3" textSize="6" mb="1">
            <MarketLink market={market} />
          </Title>
          <Meta market={market} />
        </Block>
        {market.result ? (
          <ResultTag market={market} />
        ) : (
          <>
            <Block mb="0" textAlign="right">
              <Strong display="block">{chances[top]}%</Strong>
              <Span textSize="7">
                {name ?? <Points value={moves[top]} suffix="today" />}
              </Span>
            </Block>
            <Block mb="0" style={{ width: '11rem' }}>
              <YesNo
                chance={chances[top]}
                about={name ?? market.title}
                size="small"
                to={side =>
                  marketPath(market, { side, outcome: market.outcomes[top].id })
                }
              />
            </Block>
          </>
        )}
        <WatchButton market={market} size="small" />
      </Flex>
    </li>
  );
}

/** A market in a panel's short list, with one thing about it at the end. */
export const MarketLine = ({
  market,
  children,
}: {
  market: Market;
  children: ReactNode;
}) => (
  <li>
    <Flex alignItems="center" gap="1.5" py="2">
      <TopicTile market={market} />
      <Block mb="0" flexGrow="1" textWeight="medium">
        <MarketLink market={market} />
      </Block>
      <Block mb="0" textAlign="right" flexShrink="0">
        {children}
      </Block>
    </Flex>
  </li>
);

/** The chance of Yes, or of a market's likeliest answer. */
export function LineChance({
  market,
  withMove = false,
}: {
  market: Market;
  withMove?: boolean;
}) {
  const chances = useChances(market);
  const moves = useMoved(market);
  const top = chances.indexOf(Math.max(...chances));
  return (
    <>
      <Strong display="block">{chances[top]}%</Strong>
      {withMove && (
        <Span textSize="7">
          <Points value={moves[top]} />
        </Span>
      )}
    </>
  );
}
