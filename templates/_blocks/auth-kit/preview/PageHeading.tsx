import type { ReactNode } from 'react';
import { Avatar, Icon, Media, Paragraph, Title } from '@allxsmith/bestax-bulma';

// A signed-in page's heading: an icon on a tile, the title, a line under it.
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
        <Avatar
          icon={<Icon name={icon} />}
          shape="rounded"
          size="48x48"
          color="primary"
          aria-hidden
        />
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
