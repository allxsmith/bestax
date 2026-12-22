import { Flex, Span, Title } from '@allxsmith/bestax-bulma';
import { SEASON } from '../data/dates';
import { LEAGUE } from '../data/league';

/**
 * The league's mark: a board with its hole, tipped a little, and a red bag
 * in the air. Drawn here because no icon set has a cornhole board; its
 * colors are Bulma's variables, so it follows the theme and the scheme.
 */
export function BoardMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      viewBox="0 0 64 64"
      width={size}
      height={size}
      aria-hidden="true"
      focusable="false"
    >
      <rect width="64" height="64" rx="14" fill="var(--bulma-primary-soft)" />
      <g transform="rotate(-12 32 32)">
        <rect
          x="19"
          y="11"
          width="26"
          height="42"
          rx="5"
          fill="var(--bulma-primary-bold)"
        />
        <circle cx="32" cy="22" r="5.5" fill="var(--bulma-primary-soft)" />
      </g>
      <rect
        x="40"
        y="8"
        width="13"
        height="13"
        rx="3"
        fill="var(--bulma-danger)"
      />
    </svg>
  );
}

/**
 * The mark, the league's name in the display face and the season under it.
 * `compact` is the navbar's: on a phone the line hides and the name steps
 * down, so the brand fits beside the sign-up button and the burger.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Flex alignItems="center" gap="3">
      <BoardMark size={compact ? 36 : 40} />
      <span>
        <Title
          as="p"
          textSize="5"
          textWeight="semibold"
          display="block"
          mb="0"
        >
          {LEAGUE.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor="grey"
        >
          County league · {SEASON}
        </Span>
      </span>
    </Flex>
  );
}
