import type { ReactNode } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { BackdropHero } from '../blocks/hero';
import type { Drawing } from '../content';
import { PhotoArt, PhotoBox } from './PhotoArt';

/**
 * A photograph across the page with words on it, darkened at its foot and
 * behind the navbar so they can be read. On a phone the photograph sits whole under the words.
 */
export function PhotoHero({
  drawing,
  label,
  navbar,
  children,
}: {
  drawing: Drawing;
  label: string;
  navbar?: ReactNode;
  children: ReactNode;
}) {
  return (
    <BackdropHero
      size="medium"
      navbar={navbar}
      backdrop={
        <>
          <PhotoArt drawing={drawing} label={label} />
          <Block className="scrim is-hero" overlay mb="0" />
        </>
      }
      phoneArt={<PhotoBox drawing={drawing} label={label} shape="landscape" />}
    >
      {children}
    </BackdropHero>
  );
}
