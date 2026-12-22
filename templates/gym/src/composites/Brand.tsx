import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { CLUB } from '../content';

/**
 * A dumbbell on a primary tile, the name and the line under it. `compact` is
 * the navbar's: on a phone the line hides and the name steps down, so the
 * brand fits beside the button and the burger.
 */
export function Brand({
  inverted,
  compact,
}: {
  inverted?: boolean;
  compact?: boolean;
}) {
  return (
    <Flex alignItems="center" gap="1.5">
      <Icon
        name="dumbbell"
        size="large"
        textSize="5"
        radius="normal"
        bgColor="primary"
        textColor="white"
        visibilityMobile={compact ? 'hidden' : undefined}
      />
      <span>
        <Title
          as="p"
          textSize="4"
          textSizeMobile={compact ? '5' : undefined}
          textWeight="bold"
          mb="0"
          textColor={inverted ? 'white' : undefined}
        >
          {CLUB.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textWeight="semibold"
          textTransform="uppercase"
          textColor={inverted ? 'primary' : undefined}
          colorShade={inverted ? '80' : undefined}
        >
          {CLUB.kind}
        </Span>
      </span>
    </Flex>
  );
}
