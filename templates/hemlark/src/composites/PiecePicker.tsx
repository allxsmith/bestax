import { useState } from 'react';
import { Block } from '@allxsmith/bestax-bulma';
import {
  SizePicker,
  SwatchPicker,
  focusPicker,
} from '../blocks/variant-picker';
import { isOneSize, type Piece } from '../data/products';
import { useStock } from '../stores';

export const SIZE_ERROR = 'Pick a size to add this to your bag.';

/** A piece's color and size as they are picked, and the check before it goes in the bag. */
export function usePick(
  piece: Piece,
  pickerId: string,
  color: string = piece.colors[0].name
) {
  const stock = useStock();
  const [picked, setPicked] = useState<string>();
  const [error, setError] = useState<string>();
  const only = isOneSize(piece) ? piece.sizes[0] : undefined;
  const wanted = only ?? picked;
  // A size that is gone in this color is no longer picked.
  const size =
    wanted !== undefined && stock(piece, color, wanted) > 0
      ? wanted
      : undefined;
  const soldOut = piece.sizes.every(each => stock(piece, color, each) === 0);
  return {
    size,
    soldOut,
    error: size === undefined ? error : undefined,
    pick: (next: string) => {
      setPicked(next);
      setError(undefined);
    },
    /** The size to add, or nothing, with the sizes ringed and focused. */
    check: () => {
      if (size !== undefined) return size;
      setError(SIZE_ERROR);
      focusPicker(pickerId);
      return undefined;
    },
  };
}

/** The colors and the sizes of a piece, with what is low and what is gone. */
export function PiecePicker({
  piece,
  pickerId,
  color,
  onColorChange,
  pick,
  onSizeGuide,
}: {
  piece: Piece;
  /** The size group's id, which the check moves focus to. */
  pickerId: string;
  color: string;
  onColorChange: (color: string) => void;
  pick: ReturnType<typeof usePick>;
  onSizeGuide?: () => void;
}) {
  const stock = useStock();
  return (
    <>
      <Block mb="5">
        <SwatchPicker
          options={piece.colors.map(each => ({
            value: each.name,
            label: each.name,
            color: each.color,
          }))}
          value={color}
          onChange={onColorChange}
        />
      </Block>
      <Block mb="5">
        <SizePicker
          id={pickerId}
          options={piece.sizes.map(size => ({
            value: size,
            label: size,
            stock: stock(piece, color, size),
          }))}
          value={pick.size}
          onChange={pick.pick}
          onSizeGuide={onSizeGuide}
          error={pick.error}
        />
      </Block>
    </>
  );
}
