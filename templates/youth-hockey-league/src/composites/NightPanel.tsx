import type { ComponentProps } from 'react';
import { Box } from '@allxsmith/bestax-bulma';
import { NightSky } from '../blocks/auth-kit';

/**
 * A panel in the night sky's colors, the same in both color schemes: the
 * head of the Holiday Cup's card, of an article's medal, of the fee summary. The
 * auth kit's NightSky sets the colors, and a primary Box paints them, lighter
 * toward the ice. `fullHeight` fills the column it stands in.
 */
export function NightPanel({
  children,
  fullHeight,
  ...box
}: ComponentProps<typeof Box>) {
  return (
    <NightSky display="flex" fullHeight={fullHeight}>
      <Box
        bgColor="primary"
        textColor="white"
        shadow="shadowless"
        radius="radiusless"
        flexGrow="1"
        mb="0"
        style={{
          backgroundImage:
            'linear-gradient(170deg, var(--bulma-primary-05), var(--bulma-primary-20))',
        }}
        {...box}
      >
        {children}
      </Box>
    </NightSky>
  );
}
