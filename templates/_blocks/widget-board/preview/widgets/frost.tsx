import { Flex, Icon, Paragraph, Title } from '@allxsmith/bestax-bulma';
import { defineWidget } from '../blocks/widget-board';

/** Fills its tile, the way a picture or a camera does. */
export const frost = defineWidget({
  id: 'frost',
  name: 'Frost tonight',
  about: 'Whether to cover the seedlings.',
  icon: 'snowflake',
  sizes: ['large', 'wide'],
  isFull: true,
  component: () => (
    <Flex
      flexDirection="column"
      justifyContent="flex-end"
      bgColor="link"
      textColor="white"
      p="5"
      style={{ height: '100%' }}
    >
      <Icon name="snowflake" size="large" textSize="2" mb="auto" />
      <Title as="p" textSize="3" textColor="inherit" mb="1">
        Cover the seedlings
      </Title>
      <Paragraph textColor="inherit">30° by 4 AM</Paragraph>
    </Flex>
  ),
});
