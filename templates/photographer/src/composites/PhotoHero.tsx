import type { ReactNode } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import { BackdropHero } from '../blocks/hero';
import type { Drawing } from '../content';
import type { PaletteName } from '../scenes/scene-kit';
import { PhotoArt, PhotoBox } from './PhotoArt';

/** Pictures in these are light all the way down, so the words need more behind them. */
const PALE: PaletteName[] = ['sunlit', 'day'];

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
  const isPale = PALE.includes(drawing.palette);
  return (
    <BackdropHero
      size="medium"
      navbar={navbar}
      backdrop={
        <>
          <PhotoArt drawing={drawing} label={label} />
          <Block
            className={`scrim is-hero${isPale ? ' is-pale' : ''}`}
            overlay
            mb="0"
          />
        </>
      }
      phoneArt={<PhotoBox drawing={drawing} label={label} shape="landscape" />}
    >
      {children}
    </BackdropHero>
  );
}
