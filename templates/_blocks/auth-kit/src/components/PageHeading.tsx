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
  const glyph = <Icon name={icon} textColor={tone ?? 'grey'} />;
  // A heading, so screen readers can move between a page's sections.
  const heading = (
    <Title as="h2" textSize="6" mb="0" textColor={tone}>
      {children}
    </Title>
  );
  if (!action)
    return (
      <Group gap="2" alignItems="center">
        {glyph}
        {heading}
      </Group>
    );
  // The icon keeps a column of its own, so an action too wide for the
  // heading's line wraps under the heading, lined up with it, rather than
  // under the icon. The icon sits on the heading's line either way.
  return (
    <Flex alignItems="baseline" gap="2" flexGrow="1">
      {glyph}
      <Flex
        justifyContent="space-between"
        alignItems="center"
        columnGap="3"
        rowGap="2"
        flexGrow="1"
        flexWrap="wrap"
      >
        {heading}
        {action}
      </Flex>
    </Flex>
  );
}
