import type { ReactNode } from 'react';
import { Card, Image } from '@allxsmith/bestax-bulma';
import { HomeFront, type HomeFrontKind } from './scenes/home-front';

/** The home a card draws in place of a photo: which kind, and which seed. */
export interface Home {
  kind: HomeFrontKind;
  seed: number;
}

const HOUSES: HomeFrontKind[] = ['house', 'cottage', 'townhouse', 'modern'];
const EVERY_KIND: HomeFrontKind[] = [
  'house',
  'condo',
  'townhouse',
  'cottage',
  'modern',
];

/**
 * The home the `n`th card of a section draws, from 0: a block of flats for
 * apartments, the next kind of house for houses, and the next of every kind
 * otherwise. Its seed is `n` past the section's own `from`, so no two cards
 * on the page draw the same picture.
 */
export const homeFor = (
  n: number,
  of?: 'houses' | 'apartments',
  from = 0
): Home => ({
  kind:
    of === 'apartments'
      ? 'condo'
      : of === 'houses'
        ? HOUSES[n % HOUSES.length]
        : EVERY_KIND[n % EVERY_KIND.length],
  seed: from + n + 1,
});

interface ListingCardProps {
  /** The photo's alt text. */
  alt: string;
  /** The home drawn where the listing's photo goes. */
  home: Home;
  /** The card's body: its title, and a blurb for some. */
  children: ReactNode;
}

/**
 * A card with a 16:9 photo on top, the original's `rb-card`. Every listing
 * photo in the original is the same 640x360 placeholder, a hot-link to a
 * placeholder service; each card here draws a home from the scene library
 * instead, held still as a photo is. Put each listing's own photo in its
 * place: `<Image size="16by9" src={photo} alt={alt} />`.
 */
function ListingCard({ alt, home, children }: ListingCardProps) {
  return (
    // The card clips the drawing to its rounded corners, as the original's
    // image took them.
    <Card className="rent-card" overflow="hidden">
      <Card.Image>
        <Image size="16by9">
          <HomeFront
            className="has-ratio"
            fit="cover"
            kind={home.kind}
            seed={home.seed}
            label={alt}
            still
          />
        </Image>
      </Card.Image>
      <Card.Content>{children}</Card.Content>
    </Card>
  );
}

export default ListingCard;
