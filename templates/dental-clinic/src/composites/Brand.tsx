import { Flex, Icon, Span, Strong } from '@allxsmith/bestax-bulma';
import { PRACTICE } from '../content';

/**
 * The practice's mark: a tooth on a primary circle, the name and a line.
 * `compact` is the navbar's: on a phone the line hides and the name steps
 * down a size, so the brand fits beside the call button and the burger.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Flex alignItems="center" gap="3">
      <Icon
        name="tooth"
        size="medium"
        textSize="5"
        bgColor="primary"
        textColor="white"
        radius="rounded"
      />
      <span>
        <Strong
          display="block"
          textSize="5"
          textSizeMobile={compact ? '6' : undefined}
          textWeight="bold"
        >
          {PRACTICE.name}
        </Strong>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor="grey"
        >
          {PRACTICE.tagline}
        </Span>
      </span>
    </Flex>
  );
}
