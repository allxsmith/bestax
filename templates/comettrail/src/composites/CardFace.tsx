// A Comettrail card, drawn by the card-art scene: the label says which card
// it is in words.
import { CardArt } from '../scenes/card-art';
import { CARDS, type CardKind } from '../data/cards';

export function CardFace({
  card = CARDS[0],
  holder = 'TEODOR ACHTERBERG',
  lastFour = '0001',
  frozen,
}: {
  card?: CardKind;
  holder?: string;
  lastFour?: string;
  frozen?: boolean;
}) {
  return (
    <CardArt
      issuer="Comettrail"
      design={card.design}
      product={card.name}
      holder={holder.toUpperCase()}
      lastFour={lastFour}
      frozen={frozen}
      label={`${card.name}, ending ${lastFour}${frozen ? ', frozen' : ''}`}
    />
  );
}
