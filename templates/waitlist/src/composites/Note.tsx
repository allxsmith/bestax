import type { ReactNode } from 'react';
import { Box, Icon, Strong } from '@allxsmith/bestax-bulma';

/** Something to know, on a color's soft shade, with an icon and a bold line. */
export function Note({
  icon,
  color,
  title,
  children,
  action,
}: {
  icon: string;
  color: 'success' | 'warning';
  title: string;
  children: ReactNode;
  /** At the end of the row, and under the words on a phone. */
  action?: ReactNode;
}) {
  return (
    <Box
      shadow="shadowless"
      bgColor={color}
      backgroundColorShade="soft"
      display="flex"
      flexWrap="wrap"
      gap="2"
      p="4"
      mb="0"
      className="tape-tinted"
    >
      <Icon name={icon} textColor={color} colorShade="on-scheme" />
      <div className="tape-grow">
        <Strong display="block">{title}</Strong>
        {children}
      </div>
      {action}
    </Box>
  );
}
