import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Box, Button, Icon } from '@allxsmith/bestax-bulma';
import { SchemeToggle } from '../blocks/color-scheme';
import { BackdropHero } from '../blocks/hero';
import { SiteNavbar } from '../blocks/site-navbar';
import { TrainingFloor } from '../scenes/training-floor';
import { NAV } from '../content';
import { Brand } from './Brand';

/**
 * Every page's dark band: the navbar over the training floor, which fills
 * the band from a tablet up. On a phone the home page shows the whole
 * picture under its words, and the other pages leave it out.
 */
export function ShedBand({
  children,
  size,
  phoneArt,
}: {
  children: ReactNode;
  size?: 'medium';
  phoneArt?: boolean;
}) {
  return (
    <BackdropHero
      size={size}
      navbar={
        <SiteNavbar
          transparent
          contained
          className="yard-nav"
          brand={<Brand inverted compact />}
          links={NAV}
          touchActions={
            <Button as={Link} to="/join" color="primary" size="small">
              Join
            </Button>
          }
          actions={
            <>
              <SchemeToggle isInverted />
              <Button as={Link} to="/timetable?first=1" color="primary">
                <Icon name="ticket" />
                <span>Free first class</span>
              </Button>
            </>
          }
        />
      }
      backdrop={
        <div className="yard-scene">
          <TrainingFloor fit="cover" still />
        </div>
      }
      phoneArt={
        phoneArt ? (
          <Box p="0" mb="0" overflow="clipped">
            <TrainingFloor still />
          </Box>
        ) : undefined
      }
    >
      {children}
    </BackdropHero>
  );
}
