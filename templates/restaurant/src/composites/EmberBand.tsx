import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Box, Button, Icon } from '@allxsmith/bestax-bulma';
import { BackdropHero } from '../blocks/hero';
import { SiteNavbar } from '../blocks/site-navbar';
import { HearthDining } from '../scenes/hearth-dining';
import { NAV, PLACE } from '../content';
import { Brand } from './Brand';

/**
 * Every page's dark band: the navbar over the hearth-dining scene, which
 * fills the band from a tablet up. On a phone the home page shows the whole
 * scene under its words, and the other pages leave it out.
 */
export function EmberBand({
  children,
  size,
  phoneArt,
}: {
  children: ReactNode;
  size?: 'medium';
  /** Show the scene under the words on a phone. */
  phoneArt?: boolean;
}) {
  return (
    <BackdropHero
      size={size}
      navbar={
        <SiteNavbar
          transparent
          brand={<Brand inverted compact />}
          links={NAV}
          touchActions={
            <Button as={Link} to="/reserve" color="primary" size="small">
              Book
            </Button>
          }
          actions={
            <>
              <Button as="a" href={PLACE.phoneHref} color="white" isOutlined>
                <Icon name="phone" />
                <span>{PLACE.phone}</span>
              </Button>
              <Button as={Link} to="/reserve" color="primary">
                <Icon name="calendar-check" />
                <span>Book a table</span>
              </Button>
            </>
          }
        />
      }
      backdrop={<HearthDining fit="cover" palette="ember" still />}
      phoneArt={
        phoneArt ? (
          <Box p="0" mb="0" overflow="clipped">
            <HearthDining palette="ember" still />
          </Box>
        ) : undefined
      }
    >
      {children}
    </BackdropHero>
  );
}
