import { useColorMode } from '../blocks/color-scheme';
import type { CartLine } from '../blocks/store-kit';
import { findPiece, type Piece } from '../data/products';
import { IconTile } from '../blocks/marketing-kit';
import { isGiftCard } from '../gifts';
import { Garment, garmentPalette } from '../scenes/garment';

/**
 * A piece's picture in one of its colors, on the backdrop the page's scheme
 * wants. `view` looks closer: at a detail, or at the cloth.
 */
export function PiecePicture({
  piece,
  color,
  view,
  fit,
}: {
  piece: Piece;
  /** The color's name. The piece's first, left out. */
  color?: string;
  view?: 'detail' | 'cloth';
  fit?: 'contain' | 'cover';
}) {
  const { scheme } = useColorMode();
  const tone =
    piece.colors.find(each => each.name === color) ?? piece.colors[0];
  const words = { detail: ', up close', cloth: ', its cloth up close' };
  return (
    <Garment
      kind={view ? `${piece.kind}-${view}` : piece.kind}
      palette={garmentPalette(tone.color, scheme === 'dark')}
      fit={fit}
      label={`${piece.name} in ${tone.name}${view ? words[view] : ''}`}
    />
  );
}

/** What a bag line or an order's line is of, as the cart block draws it. */
export function linePicture(line: CartLine) {
  if (isGiftCard(line)) return <IconTile name="gift" />;
  const piece = findPiece(line.productId);
  return piece && <PiecePicture piece={piece} color={line.data?.color} />;
}

/** Beside the auth kit's forms: the overshirt's pocket and buttons. */
export function SignInArt() {
  return (
    <Garment
      kind="overshirt-detail"
      palette={garmentPalette('#b5654a', true)}
      fit="cover"
    />
  );
}
