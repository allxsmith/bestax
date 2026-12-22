// A Oakfurrow card, drawn by the card-art scene: the label says which card
// it is in words.
import { CardArt } from '../scenes/card-art';

export function CardFace({
  holder = 'PRIYA VENKATARAMAN',
  frozen,
}: {
  holder?: string;
  frozen?: boolean;
}) {
  return (
    <CardArt
      issuer="Oakfurrow"
      design="grove"
      product="Oakfurrow card"
      holder={holder.toUpperCase()}
      lastFour="0001"
      frozen={frozen}
      label={`Oakfurrow card, ending 0001${frozen ? ', frozen' : ''}`}
    />
  );
}
