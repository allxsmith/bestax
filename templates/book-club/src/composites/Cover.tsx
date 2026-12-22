import type { Palette } from '../scenes/scene-kit';
import { BookCover } from '../scenes/book-cover';
import type { Book } from '../content';

/** The color halfway between two, each written `#rrggbb`. */
function between(a: string, b: string) {
  const channel = (hex: string, at: number) =>
    parseInt(hex.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map(at =>
      Math.round((channel(a, at) + channel(b, at)) / 2)
        .toString(16)
        .padStart(2, '0')
    )
    .join('')}`;
}

/** Whether a color is a dark one, by the weight the eye gives each channel. */
function isDark(hex: string) {
  const value = parseInt(hex.slice(1), 16);
  const red = (value >> 16) & 255;
  const green = (value >> 8) & 255;
  const blue = value & 255;
  return (0.3 * red + 0.59 * green + 0.11 * blue) / 255 < 0.5;
}

/** A book's four colors as the palette its cover is painted with. */
function paletteOf([top, bottom, ink, accent]: Book['colors']): Palette {
  const dark = isDark(top);
  return {
    field: [top, between(top, bottom), bottom],
    glow: accent,
    warm: accent,
    pale: dark ? ink : '#ffffff',
    body: [accent, accent, accent],
    ink: dark ? bottom : ink,
    dark,
  };
}

/**
 * A book's cover, drawn by the book-cover scene in the book's own colors,
 * with its title and author set in the drawing. It takes its box's width, or
 * the `width` it's given.
 * A cover beside the book's title in text is `decorative`, so a screen
 * reader isn't told the title twice.
 */
export function Cover({
  book,
  decorative,
  width,
}: {
  book: Book;
  decorative?: boolean;
  /** A width of its own, such as `5rem`, for a cover in a row of text. */
  width?: string;
}) {
  return (
    <span
      className="book-cover"
      aria-hidden={decorative || undefined}
      style={width ? { width, flexShrink: 0 } : undefined}
    >
      <BookCover
        kind={book.kind}
        title={book.lines}
        author={book.author}
        titleFont="'Literata Variable', Georgia, serif"
        palette={paletteOf(book.colors)}
        still
      />
    </span>
  );
}
