import type { ReactNode } from 'react';
import { Column, Columns } from '@allxsmith/bestax-bulma';
import type { Piece } from '../data/products';
import { PieceCard } from './PieceCard';

/** Pieces two across on a phone, and three or four from a desktop. */
export function PieceGrid({
  pieces,
  across = 4,
  colorOf,
  headingAs,
  under,
}: {
  pieces: readonly Piece[];
  across?: 3 | 4;
  colorOf?: (piece: Piece) => string | undefined;
  headingAs?: 'h2' | 'h3';
  /** Under each card, such as the saved page's size and add button. */
  under?: (piece: Piece) => ReactNode;
}) {
  return (
    <Columns isMobile isMultiline gap="4" gapMobile="2" role="list">
      {pieces.map(piece => (
        <Column
          key={piece.id}
          role="listitem"
          tabIndex={-1}
          sizeMobile="half"
          sizeTablet="one-third"
          sizeDesktop={across === 4 ? 'one-quarter' : 'one-third'}
        >
          <PieceCard
            piece={piece}
            color={colorOf?.(piece)}
            headingAs={headingAs}
          />
          {under?.(piece)}
        </Column>
      ))}
    </Columns>
  );
}
