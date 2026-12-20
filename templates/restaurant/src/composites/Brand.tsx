import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { PLACE } from '../content';

/**
 * The flame on a round primary tile, the name in the display face, and the
 * line under it. `compact` is the navbar's: on a phone the line hides and the
 * name steps down a size, so the brand fits beside the Book button and the
 * burger.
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
        name="fire-flame-curved"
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
          textWeight="semibold"
          display="block"
          mb="0"
          textColor={inverted ? 'white' : undefined}
        >
          {PLACE.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor={inverted ? 'primary' : 'grey'}
          colorShade={inverted ? '80' : undefined}
        >
          {PLACE.line}
        </Span>
      </span>
    </Flex>
  );
}
