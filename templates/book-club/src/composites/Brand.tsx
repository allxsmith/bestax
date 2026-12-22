import { Flex, Icon, Span, Title } from '@allxsmith/bestax-bulma';
import { CLUB } from '../content';

/**
 * An open book on a round primary tile, the club's name in the display face
 * and its line under it. `compact` is the navbar's: on a phone the line
 * hides and the name steps down, so the brand fits beside the scheme toggle
 * and the burger.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Flex alignItems="center" gap="3">
      <Icon
        name="book-open"
        size="large"
        textSize="5"
        radius="rounded"
        bgColor="primary"
        textColor="white"
      />
      <span>
        <Title
          as="p"
          textSize="5"
          textSizeMobile={compact ? '6' : undefined}
          textWeight="semibold"
          display="block"
          mb="0"
        >
          {CLUB.full}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor="grey"
        >
          {CLUB.line}
        </Span>
      </span>
    </Flex>
  );
}
