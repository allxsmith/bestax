// The small pieces every page repeats: a topic's tile, an outcome's tile, a
// Yes or a No, a move in points, a chance as a ring, the two prices, and the
// bookmark.
import type { ComponentProps, ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  Avatar,
  Block,
  Box,
  Button,
  Flex,
  Icon,
  IconButton,
  Paragraph,
  RingProgress,
  Span,
  Strong,
} from '@allxsmith/bestax-bulma';
import { marketApi } from '../api.ts';
import { useAccount, useSignIn } from '../account.ts';
import { StatusTag, useSavedChoice } from '../blocks/fintech-kit';
import { costs, type Side } from '../data/engine.ts';
import { TOPICS, type Market } from '../data/markets.ts';
import { PEOPLE } from '../data/people.ts';
import { price, sideName } from './format.ts';

/** The colors a market's outcomes take, in order, on its charts and its rows. */
export const OUTCOME_COLORS = ['primary', 'warning', 'danger', 'info'] as const;

/** A market's icon on its topic's soft color. */
export function TopicTile({
  market,
  size,
}: {
  market: Pick<Market, 'topic' | 'icon'>;
  size?: 'medium' | 'large';
}) {
  const { color } = TOPICS[market.topic];
  return (
    <Box
      hasShadow={false}
      bgColor={color}
      backgroundColorShade="soft"
      p={size ? '3' : '2'}
      mb="0"
      flexShrink="0"
      radius="normal"
      display="inline-flex"
    >
      <Icon
        name={market.icon}
        size={size}
        textColor={color}
        colorShade="bold"
      />
    </Box>
  );
}

/** An outcome's initials, on the color its line has in the chart. */
export const OutcomeTile = ({ short, at }: { short: string; at: number }) => (
  <Avatar
    initials={short}
    color={OUTCOME_COLORS[at]}
    shape="square"
    size="32x32"
    aria-hidden
  />
);

/** One of the demo's traders, by initials. */
export const PersonMark = ({ who }: { who: number }) => (
  <Avatar
    name={PEOPLE[who].name}
    color={PEOPLE[who].color}
    size="32x32"
    aria-hidden
  />
);

const SIDE_COLOR = { yes: 'success', no: 'danger' } as const;

export const SideTag = ({ side }: { side: Side }) => (
  <StatusTag color={SIDE_COLOR[side]}>{sideName(side)}</StatusTag>
);

/** Words in Yes's green or No's red. */
export const InSide = ({
  side,
  children,
}: {
  side: Side;
  children: ReactNode;
}) => (
  <Strong textColor={SIDE_COLOR[side]} colorShade="on-scheme">
    {children}
  </Strong>
);

/** Green for a gain and red for a loss, with its sign in the words. */
export function Gain({
  value,
  children,
}: {
  value: number;
  children: ReactNode;
}) {
  const color = value > 0 ? 'success' : value < 0 ? 'danger' : undefined;
  return (
    <Span
      textColor={color}
      colorShade={color && 'on-scheme'}
      textWeight="semibold"
    >
      {children}
    </Span>
  );
}

/** How far a chance has moved since yesterday, in points. */
export function Points({ value, suffix }: { value: number; suffix?: string }) {
  if (!value) {
    return (
      <Span textColor="grey" textWeight="semibold">
        No change{suffix && ` ${suffix}`}
      </Span>
    );
  }
  return (
    <Gain value={value}>
      <Icon name={value > 0 ? 'caret-up' : 'caret-down'} size="small" />
      <Span visibility="sr-only">{value > 0 ? 'Up' : 'Down'} </Span>
      {Math.abs(value)}
      {suffix && ` ${suffix}`}
    </Gain>
  );
}

/** A chance as a ring, green from even odds up. */
export function ChanceRing({ value }: { value: number }) {
  return (
    <RingProgress
      value={value}
      isMeter
      label="Chance of Yes"
      color={value >= 50 ? 'success' : 'danger'}
      size="small"
      isRounded
      flexShrink="0"
    >
      <Strong textSize="7">{value}%</Strong>
    </RingProgress>
  );
}

/** The address that opens a market with a side, and maybe a sale, picked. */
export function marketPath(
  market: Market,
  pick: { side?: Side; outcome?: string; action?: 'sell' } = {}
) {
  const query = new URLSearchParams(
    Object.entries(pick).filter(([, value]) => value) as [string, string][]
  );
  return `/markets/${market.id}${query.size ? `?${query}` : ''}`;
}

type ButtonSize = ComponentProps<typeof Button>['size'];

/**
 * What Yes and No cost, as two buttons. They pick a side with `onPick`, or
 * open the market on that side with `to`.
 */
export function YesNo({
  chance,
  about,
  picked,
  onPick,
  to,
  size,
  bare = false,
}: {
  chance: number;
  /** What it is a Yes or a No to, for a screen reader. */
  about: string;
  picked?: Side;
  onPick?: (side: Side) => void;
  to?: (side: Side) => string;
  size?: ButtonSize;
  /** Leaves the prices out. */
  bare?: boolean;
}) {
  return (
    <Flex gap="1" flexGrow="1">
      {(['yes', 'no'] as const).map(side => {
        const cost = price(costs(chance, side));
        const shared = {
          color: SIDE_COLOR[side],
          // Bulma's soft tint, which turns dark with the page. Button has no
          // prop for it, and its `isLight` stays pale.
          className: picked === side ? undefined : 'is-soft',
          size,
          flexGrow: '1',
          px: '2',
          // Two halves of one row, whatever each one says.
          style: { flexBasis: 0 },
          'aria-label': `${sideName(side)} at ${cost}, ${about}`,
          children: (
            <>
              <Span textWeight="semibold">{sideName(side)}</Span>
              {!bare && <Span ml="1">{cost}</Span>}
            </>
          ),
        } as const;
        return to ? (
          <Button key={side} as={Link} to={to(side)} {...shared} />
        ) : (
          <Button
            key={side}
            // Inside the ticket's form, where any other button sends it.
            type="button"
            aria-pressed={picked === side}
            onClick={() => onPick?.(side)}
            {...shared}
          />
        );
      })}
    </Flex>
  );
}

/** The bookmark. A visitor who isn't signed in is asked to first. */
export function WatchButton({
  market,
  size,
}: {
  market: Market;
  size?: ButtonSize;
}) {
  const account = useAccount();
  const navigate = useNavigate();
  const signIn = useSignIn();
  const { value, choose, error } = useSavedChoice(
    account?.watched.includes(market.id) ?? false,
    on => marketApi.watch(market.id, on)
  );
  return (
    <>
      <IconButton
        icon={value ? 'fas fa-bookmark' : 'far fa-bookmark'}
        aria-label={`Watch: ${market.title}`}
        aria-pressed={value}
        color={size === 'small' ? 'text' : undefined}
        size={size}
        onClick={() => (account ? void choose(!value) : void navigate(signIn))}
      />
      {error && (
        <Span
          role="alert"
          textSize="7"
          textColor="danger"
          colorShade="on-scheme"
        >
          {error}
        </Span>
      )}
    </>
  );
}

/** A figure under its label, in a row of them. */
export const Fact = ({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) => (
  <Block mb="0">
    <Paragraph textSize="7" textColor="grey">
      {label}
    </Paragraph>
    <Paragraph textWeight="semibold">{children}</Paragraph>
  </Block>
);
