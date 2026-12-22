import { Flex, Icon, Strong } from '@allxsmith/bestax-bulma';
import { SITE } from '../data/jobs';

/** Rolestead's mark, a signpost on a primary tile, and its name. */
export function Brand({ inverted }: { inverted?: boolean }) {
  return (
    <Flex alignItems="center" gap="1">
      <Icon
        name="signs-post"
        size="medium"
        textSize="5"
        radius="normal"
        bgColor={inverted ? 'white' : 'primary'}
        textColor={inverted ? 'primary' : 'white'}
      />
      <Strong
        textSize="5"
        textWeight="bold"
        textColor={inverted ? 'white' : undefined}
      >
        {SITE.name}
      </Strong>
    </Flex>
  );
}
