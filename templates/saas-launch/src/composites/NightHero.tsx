import type { ReactNode } from 'react';
import { Box, Span } from '@allxsmith/bestax-bulma';
import { BackdropHero } from '../blocks/hero';
import { SiteNavbar } from '../blocks/site-navbar';
import { SchemeToggle } from '../blocks/color-scheme';
import { Stargazer } from '../scenes/stargazer';
import { NAV } from '../content';
import { TrialButton } from './Trial';
import { Brand } from './Brand';

/**
 * Every page's dark band: the navbar over the stargazer scene, which fills
 * the band from a tablet up and sits whole under the words on a phone.
 */
export function NightHero({
  children,
  size,
}: {
  children: ReactNode;
  size?: 'medium';
}) {
  return (
    <BackdropHero
      size={size}
      navbar={
        <SiteNavbar
          transparent
          brand={<Brand inverted />}
          links={NAV}
          touchActions={<SchemeToggle isInverted />}
          actions={
            <>
              {/* Beside the burger on a phone and tablet, so only here from the desktop up. */}
              <Span visibilityTouch="hidden">
                <SchemeToggle isInverted />
              </Span>
              <TrialButton color="white" />
            </>
          }
        />
      }
      backdrop={
        <Stargazer
          fit="cover"
          still
          style={{ width: '100%', height: '100%' }}
        />
      }
      phoneArt={
        <Box p="0" mb="0" overflow="clipped">
          <Stargazer still />
        </Box>
      }
    >
      {children}
    </BackdropHero>
  );
}
