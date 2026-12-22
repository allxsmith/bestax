// A Thistlebrook card, drawn by the card-art scene: the issuer's name is
// always the bank's, and the label says which card it is in words.
import {
  CARD_DESIGN_NAMES,
  CardArt,
  type CardArtProps,
} from '../scenes/card-art';
import type { CardDesign } from '../scenes/card-art';

export function CardFace({
  design = 'night',
  product = 'Everyday card',
  holder = 'IMANI CASTELLANOS',
  lastFour = '0001',
  frozen,
  virtual,
  number,
  ...scene
}: Omit<CardArtProps, 'design' | 'issuer'> & { design?: CardDesign }) {
  const what = virtual ? 'virtual card' : product;
  return (
    <CardArt
      issuer="Thistlebrook"
      design={design}
      product={product}
      holder={holder.toUpperCase()}
      lastFour={lastFour}
      frozen={frozen}
      virtual={virtual}
      number={number}
      label={`Thistlebrook ${what}, ${CARD_DESIGN_NAMES[design]} design, ${
        number ? `number ${number}` : `ending ${lastFour}`
      }${frozen ? ', frozen' : ''}`}
      {...scene}
    />
  );
}
