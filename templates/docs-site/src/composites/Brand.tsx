import { Flex, Icon, Strong, Tag } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** A ferry on a primary tile, the name, and what this site is. */
export function Brand() {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="ferry"
        size="medium"
        radius="normal"
        bgColor="primary"
        textColor="white"
      />
      <Strong textSize="5">{SITE.name}</Strong>
      <Tag>Docs</Tag>
    </Flex>
  );
}
