import { PIECES, type Piece } from './data/products';

/** The words of a piece a search reads. */
const pieceWords = (piece: Piece) =>
  [
    piece.name,
    piece.category,
    piece.material,
    piece.fit,
    ...piece.who,
    ...piece.colors.map(each => each.name),
  ].join(' ');

const split = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);

/** The pieces with a word starting with each word typed, so "men" isn't found in "women". */
export function matching(from: readonly Piece[], query: string): Piece[] {
  const typed = split(query);
  return from.filter(piece => {
    const words = split(pieceWords(piece));
    return typed.every(start => words.some(word => word.startsWith(start)));
  });
}

/** The pieces a search finds. With nothing typed, the bestsellers. */
export const searchPieces = (query: string) =>
  query.trim()
    ? matching(PIECES, query)
    : PIECES.filter(piece => piece.isBestseller);
