// Each piece's own size chart, measured on the garment, in centimeters.
import type { Piece } from './products';

export interface SizeChart {
  /** What the chart measures, such as "This shirt". */
  tab: string;
  columns: string[];
  rows: { size: string; cm: number[] }[];
  /** What to do between two sizes. */
  tip: string;
  measure: { title: string; text: string }[];
}

const rows = (sizes: string[], start: number[], step: number[]) =>
  sizes.map((size, at) => ({
    size,
    cm: start.map((first, column) => first + step[column] * at),
  }));

const CHEST = {
  title: 'Chest',
  text: 'Around the fullest part, under your arms, with the tape level.',
};
const LENGTH = {
  title: 'Shoulder to hem',
  text: 'From the top of the shoulder, by the neck, straight down.',
};
const WAIST = {
  title: 'Waist',
  text: 'Around the narrowest part, with one finger under the tape.',
};

/** The chart for a piece, or nothing for one that comes in one size. */
export function sizeChart(piece: Piece): SizeChart | undefined {
  switch (piece.kind) {
    case 'tote':
    case 'beanie':
      return undefined;
    case 'sneakers':
      return {
        tab: 'These shoes',
        columns: ['Foot length', 'Sole width'],
        rows: rows(piece.sizes, [24, 9], [0.8, 0.2]),
        tip: 'Between sizes? Take the larger one. The cork insole gives a little.',
        measure: [
          {
            title: 'Foot length',
            text: 'Stand on paper in the socks you wear, mark heel and toe, and measure between them.',
          },
        ],
      };
    case 'trousers':
      return {
        tab: 'These trousers',
        columns: ['Waist', 'Hip', 'Inside leg'],
        rows: rows(piece.sizes, [66, 94, 76], [5, 5, 1]),
        tip: 'They sit at the waist, not the hip. There is an inch in the hem to let down.',
        measure: [
          WAIST,
          {
            title: 'Inside leg',
            text: 'From the top of the inside leg to where you like a hem to fall.',
          },
        ],
      };
    case 'skirt':
      return {
        tab: 'This skirt',
        columns: ['Waist', 'Hip', 'Length'],
        rows: rows(piece.sizes, [64, 92, 76], [5, 5, 1]),
        tip: 'The pleats are stitched to the hip, so go by your hip if you are between sizes.',
        measure: [WAIST],
      };
    case 'dress':
      return {
        tab: 'This dress',
        columns: ['Chest', 'Waist', 'Shoulder to hem'],
        rows: rows(piece.sizes, [92, 84, 112], [5, 5, 1]),
        tip: 'The belt takes in the waist, so fit the chest first.',
        measure: [CHEST, LENGTH],
      };
    default:
      return {
        tab:
          piece.kind === 'coat'
            ? 'This coat'
            : piece.kind === 'chore-jacket'
              ? 'This jacket'
              : piece.kind === 'knit'
                ? 'This knit'
                : 'This shirt',
        columns: ['Chest', 'Shoulder to hem', 'Sleeve'],
        rows: rows(
          piece.sizes,
          piece.kind === 'coat'
            ? [106, 108, 60]
            : piece.kind === 'tee' || piece.kind === 'shirt'
              ? [100, 66, 22]
              : [102, 66, 60],
          [6, 1, 1]
        ),
        tip:
          piece.kind === 'knit'
            ? 'Snug across the shoulders at first. Size up if you want it loose.'
            : 'Cut roomy to layer over a knit. Between sizes, or want it closer? Size down.',
        measure: [CHEST, LENGTH],
      };
  }
}
