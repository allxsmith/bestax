import type { ReactNode } from 'react';
import { Media, Paragraph, Title } from '@allxsmith/bestax-bulma';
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
