import { Flex, Span, Title } from '@allxsmith/bestax-bulma';
import { PTA } from '../content';
import { Mark } from './Mark';

/**
 * The PTA's name beside the school's mark, with its line under it.
 * `compact` is the navbar's: on a phone the line hides and the name steps
 * down, so the brand fits beside the Join button and the burger.
 */
export function Brand({ compact }: { compact?: boolean }) {
  return (
    <Flex alignItems="center" gap="2">
      <Mark size={compact ? 36 : 42} />
      <span>
        <Title
          as="p"
          textSize="5"
          textSizeMobile={compact ? '6' : undefined}
          textWeight="bold"
          mb="0"
        >
          {PTA.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor="grey"
        >
          {PTA.line}
        </Span>
      </span>
    </Flex>
  );
}
