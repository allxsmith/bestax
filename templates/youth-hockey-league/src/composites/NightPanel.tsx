import type { ComponentProps } from 'react';
import { Box } from '@allxsmith/bestax-bulma';
import { NightSky } from '../blocks/auth-kit';

/**
 * A panel in the night sky's colors, the same in both color schemes: the
 * head of the Holiday Cup's card, of a news card, of the fee summary. The
 * auth kit's NightSky sets the colors, and a primary Box paints them.
 */
export function NightPanel({ children, ...box }: ComponentProps<typeof Box>) {
  return (
    <NightSky display="flex" fullHeight>
      <Box
        bgColor="primary"
        textColor="white"
        shadow="shadowless"
        radius="radiusless"
        flexGrow="1"
        mb="0"
        {...box}
      >
        {children}
      </Box>
    </NightSky>
  );
}
