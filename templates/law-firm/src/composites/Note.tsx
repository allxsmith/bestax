import type { ReactNode } from 'react';
import { Box, Icon, Media, Paragraph } from '@allxsmith/bestax-bulma';

/**
 * A line the visitor should read, in gold on its soft shade. A light
 * Notification stays light in dark mode, and these shades follow the scheme.
 */
export function Note({
  icon = 'circle-info',
  isSmall,
  mb = '5',
  children,
}: {
  icon?: string;
  isSmall?: boolean;
  mb?: '0' | '5';
  children: ReactNode;
}) {
  return (
    <Box
      hasShadow={false}
      bgColor="warning"
      backgroundColorShade="soft"
      p="4"
      mb={mb}
    >
      <Media>
        <Media.Left mr="3">
          <Icon name={icon} textColor="warning" colorShade="bold" />
        </Media.Left>
        <Media.Content>
          <Paragraph
            textColor="warning"
            colorShade="bold"
            textSize={isSmall ? '7' : '6'}
          >
            {children}
          </Paragraph>
        </Media.Content>
      </Media>
    </Box>
  );
}
