import { Flex, Icon, Title } from '@allxsmith/bestax-bulma';
import { SITE } from '../content';

/** A feather on a primary tile and the magazine's name in its serif. */
export function Wordmark({ small }: { small?: boolean }) {
  return (
    <Flex alignItems="center" gap="2">
      <Icon
        name="feather-pointed"
        size={small ? 'medium' : 'large'}
        radius="normal"
        bgColor="primary"
        textColor="white"
      />
      <Title
        as="p"
        textSize={small ? '4' : '3'}
        textWeight="bold"
        fontFamily="secondary"
        mb="0"
      >
        {SITE.name}
      </Title>
    </Flex>
  );
}
