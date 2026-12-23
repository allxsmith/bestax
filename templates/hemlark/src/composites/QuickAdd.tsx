import { useState } from 'react';
import {
  Button,
  Column,
  Columns,
  Icon,
  Modal,
  Paragraph,
} from '@allxsmith/bestax-bulma';
import { Price } from '../blocks/store-kit';
import type { Piece } from '../data/products';
import { useShopping } from '../shopping';
import { PiecePicker, usePick } from './PiecePicker';
import { PiecePicture } from './Pictures';

const PICKER = 'quick-add-size';

/** Asks for a color and a size, for a piece added from a grid. */
export function QuickAdd({
  piece,
  color: opened = piece.colors[0].name,
  onClose,
}: {
  piece: Piece;
  color?: string;
  onClose: () => void;
}) {
  const { add } = useShopping();
  const [color, setColor] = useState(opened);
  const pick = usePick(piece, PICKER, color);
  return (
    <Modal
      type="card"
      active
      onClose={onClose}
      modalCardTitle={piece.name}
      modalCardFoot={
        <Button
          color="primary"
          isFullwidth
          disabled={pick.soldOut}
          onClick={() => {
            const size = pick.check();
            if (size !== undefined) add(piece, color, size);
          }}
        >
          <Icon name="bag-shopping" />
          <span>{pick.soldOut ? `Sold out in ${color}` : 'Add to bag'}</span>
        </Button>
      }
    >
      <Columns isMobile>
        <Column size="one-third">
          <PiecePicture piece={piece} color={color} />
        </Column>
        <Column>
          <Price amount={piece.price} was={piece.was} />
          <Paragraph textSize="7" textColor="grey" mb="4">
            {piece.fit}
          </Paragraph>
          <PiecePicker
            piece={piece}
            pickerId={PICKER}
            color={color}
            onColorChange={setColor}
            pick={pick}
          />
        </Column>
      </Columns>
    </Modal>
  );
}
