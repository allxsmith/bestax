import type { ReactNode } from 'react';
import {
  Column,
  Columns,
  Flex,
  Group,
  Icon,
  Media,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from './AuthLayout.tsx';

// A signed-in page's heading: an icon on a tile, the title, a line under
// it, and the page's main action at its end, if it has one.
// The kit's account pages use it, and so can the app's own.
export function PageHeading({
  icon,
  title,
  action,
  children,
  ...rest
}: {
  icon: string;
  title: ReactNode;
  // The page's main action, a button at the heading's end.
  action?: ReactNode;
  children?: ReactNode;
  'data-testid'?: string;
}) {
  const heading = (
    <Media mb={action ? '0' : '5'}>
      <Media.Left>
        <IconTile icon={icon} />
      </Media.Left>
      <Media.Content>
        <Title as="h1" textSize="4" mb="1" {...rest}>
          {title}
        </Title>
        {children && <Paragraph textColor="grey">{children}</Paragraph>}
      </Media.Content>
    </Media>
  );
  if (!action) return heading;
  // The action sits at the heading's end, and under it on a phone.
  return (
    <Columns mb="3">
      <Column>{heading}</Column>
      <Column isNarrow>{action}</Column>
    </Columns>
  );
}

// A card's title on the account pages: its icon, the title as a heading, and
// an action on the right, outside the heading, if it has one. Pass it as a
// Card's `header`.
export function CardTitle({
  icon,
  tone,
  action,
  children,
}: {
  icon: string;
  // A section that ends something for good, such as deleting the account.
  tone?: 'danger';
  action?: ReactNode;
  children: ReactNode;
}) {
  // A heading, so screen readers can move between a page's sections.
  const title = (
    <Group gap="2" alignItems="center">
      <Icon name={icon} textColor={tone ?? 'grey'} />
      <Title as="h2" textSize="6" mb="0" textColor={tone}>
        {children}
      </Title>
    </Group>
  );
  if (!action) return title;
  return (
    <Flex
      justifyContent="space-between"
      alignItems="center"
      gap="3"
      flexGrow="1"
      flexWrap="wrap"
    >
      {title}
      {action}
    </Flex>
  );
}
