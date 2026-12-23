// A Comettrail card, drawn by the card-art scene: the label says which card
// it is in words.
import { CardArt } from '../scenes/card-art';

export function CardFace({
  holder = 'TEODOR ACHTERBERG',
  frozen,
}: {
  holder?: string;
  frozen?: boolean;
}) {
  return (
    <CardArt
      issuer="Comettrail"
      design="aurora"
      product="Comettrail card"
      holder={holder.toUpperCase()}
      lastFour="0001"
      frozen={frozen}
      label={`Comettrail card, ending 0001${frozen ? ', frozen' : ''}`}
    />
  );
}
