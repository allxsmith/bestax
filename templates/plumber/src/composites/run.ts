import type { Length } from '../prices.ts';

/**
 * Where each length of the pipe goes. A dollar is the same length all along a
 * pipe, so a longer pipe is a higher price. The pipe starts at the left, and
 * turns back when it reaches a side.
 */

export const WIDE = 840;
/** How far along the pipe's middle can get before it has to turn. */
const LEFT = 95;
const RIGHT = WIDE - 100;
export const START = 60;
/** A dollar, in the drawing's units: as long as it can be, and never under. */
const DOLLAR = { most: 6.3, least: 4.4 };
/** What a pipe can come to before its dollars get shorter. */
const ROOM = 3 * (RIGHT - LEFT);

export interface Piece {
  length: Length;
  row: number;
  from: number;
  to: number;
  /** A length that turns a corner is drawn in two, and named on the longer. */
  isNamed: boolean;
  /** Where the length ends, and so has a collar. */
  isEnd: boolean;
}

export interface Turn {
  row: number;
  x: number;
  way: 1 | -1;
}

export function layRun(lengths: Length[]) {
  const total = lengths.reduce((sum, { price }) => sum + price, 0);
  const dollar = Math.max(DOLLAR.least, Math.min(DOLLAR.most, ROOM / total));
  const pieces: Piece[] = [];
  const turns: Turn[] = [];
  let row = 0;
  let x = START;
  let way: 1 | -1 = 1;
  const ahead = () => (way > 0 ? RIGHT - x : x - LEFT);
  const behind = () => (way > 0 ? x - LEFT : RIGHT - x);
  const turn = () => {
    turns.push({ row, x, way });
    row += 1;
    way = way > 0 ? -1 : 1;
  };

  for (const length of lengths) {
    let left = length.price * dollar;
    // Turning at a joint looks best, so it does where the next row has room.
    if (left > ahead() && left <= behind()) turn();
    const mine: Piece[] = [];
    while (left > 0) {
      if (ahead() < 1) turn();
      const step = Math.min(left, ahead());
      mine.push({
        length,
        row,
        from: x,
        to: x + way * step,
        isNamed: false,
        isEnd: step === left,
      });
      x += way * step;
      left -= step;
    }
    const size = ({ from, to }: Piece) => Math.abs(to - from);
    mine.reduce((a, b) => (size(b) > size(a) ? b : a)).isNamed = true;
    pieces.push(...mine);
  }
  return { pieces, turns, end: { row, x, way } };
}

/** How long a dollar is on a pipe that runs down the page. */
export const downDollar = (total: number) =>
  Math.max(2.4, Math.min(3, 700 / total));
