import type { ReactNode } from 'react';
import {
  Flex,
  Group,
  Icon,
  Media,
  Paragraph,
  Title,
} from '@allxsmith/bestax-bulma';
import { IconTile } from './AuthLayout.tsx';

// A signed-in page's heading: an icon on a tile, the title, a line under it.
// The kit's account pages use it, and so can the app's own.
export function PageHeading({
  icon,
  title,
  children,
  ...rest
}: {
  icon: string;
  title: ReactNode;
  children?: ReactNode;
  'data-testid'?: string;
}) {
  return (
    <Media mb="5">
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
