import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { LEAGUE } from '../data/league.ts';

/**
 * The league's mark and name: a puck on a round primary tile, the valley's
 * name in the scoreboard face and the league under it. `compact` is the
 * navbar's: on a phone the line under the name hides, so the brand fits
 * beside the burger.
 */
export function Brand({
  inverted,
  compact,
}: {
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="3">
      <Icon
        name="hockey-puck"
        size="large"
        textSize="5"
        radius="rounded"
        bgColor="primary"
        textColor="white"
      />
      <span>
        <Title
          as="p"
          textSize="4"
          textSizeMobile={compact ? '5' : undefined}
          display="block"
          mb="0"
          textColor={inverted ? 'white' : undefined}
        >
          {LEAGUE.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor={inverted ? 'primary' : 'grey'}
          colorShade={inverted ? '90' : undefined}
        >
          {LEAGUE.sub}
        </Span>
      </span>
    </Flex>
  );
}
