import { useHref } from 'react-router';
import { Tag } from '@allxsmith/bestax-bulma';
import { PaleTag } from '../blocks/pale-tones';
import { ProductCard, salePercent } from '../blocks/product-card';
import { useSaved } from '../blocks/saved-items';
import { ratings, type Piece } from '../data/products';
import { useShopping } from '../shopping';
import { savedPieces, useInStock, useRunningLow } from '../stores';
import { PiecePicture } from './Pictures';

function PieceBadge({
  piece,
  soldOut,
  low,
}: {
  piece: Piece;
  soldOut: boolean;
  low: boolean;
}) {
  if (soldOut) return <Tag isRounded>Sold out</Tag>;
  if (piece.was !== undefined)
    return (
      <PaleTag color="danger" isRounded>
        Sale −{salePercent(piece.price, piece.was)}%
      </PaleTag>
    );
  if (low)
    return (
      <PaleTag color="warning" isRounded>
        Low stock
      </PaleTag>
    );
  if (piece.isNew)
    return (
      <PaleTag color="success" isRounded>
        New
      </PaleTag>
    );
  if (piece.isBestseller)
    return (
      <PaleTag color="primary" isRounded>
        Bestseller
      </PaleTag>
    );
  return null;
}

export const pieceHref = (piece: Piece, color?: string) =>
  `/products/${piece.id}${color ? `?color=${encodeURIComponent(color)}` : ''}`;

/** A piece in a grid, with its save toggle and quick add. */
export function PieceCard({
  piece,
  color = piece.colors[0].name,
  headingAs,
}: {
  piece: Piece;
  /** The color the picture shows, such as the one a filter picked. */
  color?: string;
  headingAs?: 'h2' | 'h3';
}) {
  const saved = useSaved(savedPieces);
  const inStock = useInStock();
  const runningLow = useRunningLow();
  const { quickAdd } = useShopping();
  const href = useHref(pieceHref(piece, color));
  const available = inStock(piece);
  return (
    <ProductCard
      headingAs={headingAs}
      product={{
        id: piece.id,
        name: piece.name,
        href,
        price: piece.price,
        was: piece.was,
        colors: piece.colors,
        rating: piece.rating,
        reviews: ratings(piece),
      }}
      color={color}
      picture={<PiecePicture piece={piece} color={color} />}
      badge={
        <PieceBadge
          piece={piece}
          soldOut={!available}
          low={runningLow(piece)}
        />
      }
      saved={saved.has(piece.id)}
      onSavedChange={() => saved.toggle(piece.id)}
      onQuickAdd={available ? () => quickAdd(piece, color) : undefined}
    />
  );
}
