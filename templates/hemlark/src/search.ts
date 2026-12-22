import { PIECES, type Piece } from './data/products';

/** The words of a piece a search reads. */
export const pieceWords = (piece: Piece) =>
  [
    piece.name,
    piece.category,
    piece.material,
    piece.fit,
    ...piece.who,
    ...piece.colors.map(each => each.name),
  ].join(' ');

/** The pieces holding every word typed. With nothing typed, the bestsellers. */
export function searchPieces(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return PIECES.filter(piece => piece.isBestseller);
  return PIECES.filter(piece => {
    const text = pieceWords(piece).toLowerCase();
    return words.every(word => text.includes(word));
  });
}
