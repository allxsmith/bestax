import type { ReactNode } from 'react';
import { Box, Icon, Strong } from '@allxsmith/bestax-bulma';

/** A note on the app's soft green, with an icon and an optional bold line. */
export function Callout({
  icon,
  title,
  children,
}: {
  icon: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <Box
      shadow="shadowless"
      bgColor="primary"
      backgroundColorShade="soft"
      display="flex"
      gap="2"
      p="4"
      mb="0"
      className="rain-tinted"
    >
      <Icon name={icon} textColor="primary" colorShade="on-scheme" />
      <div className="rain-grow">
        {title && <Strong display="block">{title}</Strong>}
        {children}
      </div>
    </Box>
  );
}
