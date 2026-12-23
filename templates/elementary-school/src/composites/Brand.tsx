import { Flex, Span, Title } from '@allxsmith/bestax-bulma';
import { SCHOOL } from '../content';
import { Mark } from './Mark';

/**
 * The school's mark and name, with the town and the grades under it.
 * `compact` is the navbar's: on a phone the line hides and the name steps
 * down, so the brand fits beside the phone button and the burger.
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
          textWeight="semibold"
          mb="0"
        >
          {SCHOOL.name}
        </Title>
        <Span
          display="block"
          visibilityMobile={compact ? 'hidden' : undefined}
          textSize="7"
          textColor="grey"
        >
          {SCHOOL.line}
        </Span>
      </span>
    </Flex>
  );
}
