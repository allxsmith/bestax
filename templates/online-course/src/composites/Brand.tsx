import { Flex, Icon, Title } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** The sun on a tile, and the course's name. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="1.5">
      <Icon
        name="sun"
        size="medium"
        textSize="5"
        radius="large"
        bgColor="primary"
        textColor="white"
        flexShrink="0"
      />
      <Title as="p" textSize="5" textWeight="bold" mb="0">
        {SITE.name}
      </Title>
    </Flex>
  );
}
