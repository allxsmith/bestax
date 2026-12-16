import type { ReactNode } from 'react';
import {
  Block,
  Column,
  Columns,
  Container,
  Hero,
} from '@allxsmith/bestax-bulma';
import { NightSky } from '../blocks/auth-kit';
import { KeyShield } from '../scenes/key-shield';
import { SceneButton } from '../scenes/scene-kit';
import { KeyfoldNavbar } from './KeyfoldNavbar';

/** The kit's mascot, a button that plays its trick, as on its own pages. */
function Mascot({ seed }: { seed?: number }) {
  return (
    <SceneButton label="Turn the key" says="The shield turns its key">
      <KeyShield seed={seed} />
    </SceneButton>
  );
}

/**
 * The night band at the top of the landing page, the night the auth kit's
 * own pages sit on: the navbar, the words, and the key shield beside them,
 * or above them on a phone, as the kit's art band does. NightSky paints the
 * night as its primary color, so it fills a layer behind the hero rather
 * than wrapping it, and primary stays the page's own for the words. The
 * hero is Bulma's dark one, which gives the words and the navbar their
 * light colors.
 */
export function NightHero({ children }: { children: ReactNode }) {
  return (
    <Hero color="dark" relative overflow="clipped">
      <Block overlay mb="0">
        <NightSky fullHeight>
          <Block bgColor="primary" fullHeight mb="0" />
        </NightSky>
      </Block>
      <Hero.Head relative>
        <KeyfoldNavbar />
      </Hero.Head>
      <Hero.Body relative px="5">
        <Container>
          <Columns isCentered isMobile visibilityTablet="hidden" mb="2">
            <Column size="5">
              <Mascot />
            </Column>
          </Columns>
          <Columns isVCentered gapDesktop="0">
            <Column sizeDesktop="6">{children}</Column>
            <Column sizeDesktop="5" offsetDesktop="1" visibilityMobile="hidden">
              <Mascot />
            </Column>
          </Columns>
        </Container>
      </Hero.Body>
    </Hero>
  );
}

/** The mascot again, small, for the call to action. */
export function SmallMascot() {
  return <Mascot seed={7} />;
}
