// A Oakfurrow card, drawn by the card-art scene: the label says which card
// it is in words.
import { CardArt } from '../scenes/card-art';
import { CARD } from '../data/seed';

export function CardFace({
  holder = 'PRIYA VENKATARAMAN',
  last4 = CARD.last4,
  frozen,
  number,
}: {
  holder?: string;
  last4?: string;
  frozen?: boolean;
  /** The virtual card's whole number, for the one that's drawn with it. */
  number?: string;
}) {
  return (
    <CardArt
      issuer="Oakfurrow"
      design="grove"
      product="Oakfurrow card"
      // What fits on one line of it.
      holder={holder.slice(0, 24).trim().toUpperCase()}
      lastFour={last4}
      frozen={frozen}
      virtual={Boolean(number)}
      number={number}
      label={
        number
          ? `Oakfurrow card, virtual, number ${number}`
          : `Oakfurrow card, ending ${last4}${frozen ? ', frozen' : ''}`
      }
    />
  );
}
