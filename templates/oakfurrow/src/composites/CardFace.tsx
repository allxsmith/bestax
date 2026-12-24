// A Oakfurrow card, drawn by the card-art scene: the label says which card
// it is in words.
import { CardArt } from '../scenes/card-art';
import { CARD } from '../data/seed';

export function CardFace({
  holder = 'PRIYA VENKATARAMAN',
  last4 = CARD.last4,
  frozen,
}: {
  holder?: string;
  last4?: string;
  frozen?: boolean;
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
      label={`Oakfurrow card, ending ${last4}${frozen ? ', frozen' : ''}`}
    />
  );
}
