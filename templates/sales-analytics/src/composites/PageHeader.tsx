// A page's heading where no period or territory applies: its title, a line
// on what it shows, and its actions at the end, which drop under the title
// on a phone.
import type { ReactNode } from 'react';
import { Block, Flex, Paragraph, Title } from '@allxsmith/bestax-bulma';

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <Flex
      as="header"
      justifyContent="space-between"
      alignItems="flex-end"
      flexWrap="wrap"
      gap="4"
      mb="5"
    >
      <Block mb="0">
        <Title as="h1" textSize="4" mb="1">
          {title}
        </Title>
        {description && <Paragraph textColor="grey">{description}</Paragraph>}
      </Block>
      {actions && (
        <Flex alignItems="center" flexWrap="wrap" gap="2">
          {actions}
        </Flex>
      )}
    </Flex>
  );
}
